"""Streaming chat completion endpoint using SSE."""

from __future__ import annotations

import json
import uuid

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from ..database import get_db
from ..models.schemas import ChatStreamRequest
from ..services import llm_service
from ..services.search_service import get_context_for_chat

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/stream")
async def chat_stream(body: ChatStreamRequest):
    """Stream a chat completion via Server-Sent Events."""

    messages = [{"role": m.role, "content": m.content} for m in body.messages]

    # RAG: inject relevant source context if notebook has sources
    if body.notebook_id:
        user_query = body.messages[-1].content if body.messages else ""
        context = await get_context_for_chat(body.notebook_id, user_query)
        if context:
            messages.insert(0, {"role": "system", "content": context})

    async def generate():
        full_content = ""
        try:
            response = await llm_service.complete(
                model=body.model,
                messages=messages,
                stream=True,
                temperature=body.temperature,
                max_tokens=body.max_tokens,
            )
            async for chunk in response:
                delta = chunk.choices[0].delta.content or ""
                if delta:
                    full_content += delta
                    yield f"data: {json.dumps({'content': delta})}\n\n"

            # Send done signal with usage info
            usage = {}
            if hasattr(chunk, "usage") and chunk.usage:
                usage = {
                    "prompt_tokens": chunk.usage.prompt_tokens,
                    "completion_tokens": chunk.usage.completion_tokens,
                }

            yield f"data: {json.dumps({'done': True, 'usage': usage})}\n\n"

            # Persist message to DB if notebook_id provided
            if body.notebook_id:
                await _save_messages(body, full_content, usage)

        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


async def _save_messages(body: ChatStreamRequest, assistant_content: str, usage: dict):
    """Save user + assistant messages to a conversation."""
    db = await get_db()

    # Get or create conversation for this notebook
    cursor = await db.execute(
        "SELECT id FROM conversations WHERE notebook_id = ? ORDER BY updated_at DESC LIMIT 1",
        (body.notebook_id,),
    )
    row = await cursor.fetchone()

    if row:
        conv_id = row[0]
    else:
        conv_id = uuid.uuid4().hex
        await db.execute(
            "INSERT INTO conversations (id, notebook_id) VALUES (?, ?)",
            (conv_id, body.notebook_id),
        )

    # Save user message (last one)
    user_msg = body.messages[-1]
    await db.execute(
        "INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)",
        (uuid.uuid4().hex, conv_id, user_msg.role, user_msg.content),
    )

    # Save assistant message
    await db.execute(
        "INSERT INTO messages (id, conversation_id, role, content, model, token_usage) VALUES (?, ?, ?, ?, ?, ?)",
        (uuid.uuid4().hex, conv_id, "assistant", assistant_content, body.model, json.dumps(usage)),
    )

    await db.execute(
        "UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        (conv_id,),
    )
    await db.commit()
