"""Orchestrates the full ingestion pipeline: extract → chunk → store."""

from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

from ...database import get_db
from .chunker import chunk_text
from .file_reader import extract_file
from .pdf_extractor import extract_pdf
from .web_scraper import extract_web
from .youtube_extractor import extract_youtube


async def ingest_source(
    source_id: str,
    source_type: str,
    uri: str,
    file_path: str | None = None,
) -> dict:
    """Run the full ingestion pipeline for a source.

    Steps:
    1. Extract raw content based on source_type
    2. Chunk the content
    3. Store chunks in database
    4. Update source status

    Returns summary dict.
    """
    db = await get_db()

    try:
        # Update status to processing
        await db.execute(
            "UPDATE sources SET ingestion_status = 'processing', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (source_id,),
        )
        await db.commit()

        # 1. Extract content
        result = await _extract(source_type, uri, file_path)
        content = result["content"]
        metadata = result.get("metadata", {})

        if not content or not content.strip():
            raise ValueError("No content could be extracted from this source")

        # Compute hash for deduplication
        file_hash = hashlib.sha256(content.encode()).hexdigest()

        # 2. Chunk the content
        chunks = chunk_text(content, chunk_size=500, chunk_overlap=50)

        # 3. Store everything
        await db.execute(
            """UPDATE sources
               SET raw_content = ?, processed_content = ?,
                   metadata = ?, file_hash = ?,
                   ingestion_status = 'completed',
                   updated_at = CURRENT_TIMESTAMP
               WHERE id = ?""",
            (content, content, json.dumps(metadata), file_hash, source_id),
        )

        # Insert chunks
        for chunk in chunks:
            await db.execute(
                """INSERT INTO source_chunks (id, source_id, chunk_index, content, token_count, metadata)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (
                    uuid.uuid4().hex,
                    source_id,
                    chunk["chunk_index"],
                    chunk["content"],
                    chunk["token_count"],
                    "{}",
                ),
            )

        await db.commit()

        return {
            "source_id": source_id,
            "status": "completed",
            "content_length": len(content),
            "chunks": len(chunks),
            "metadata": metadata,
        }

    except Exception as e:
        # Mark as failed
        await db.execute(
            """UPDATE sources
               SET ingestion_status = 'failed', error_message = ?,
                   updated_at = CURRENT_TIMESTAMP
               WHERE id = ?""",
            (str(e), source_id),
        )
        await db.commit()
        raise


async def _extract(source_type: str, uri: str, file_path: str | None) -> dict:
    """Route to the appropriate extractor."""
    if source_type == "pdf":
        path = file_path or uri
        return await extract_pdf(path)

    if source_type == "web":
        return await extract_web(uri)

    if source_type == "youtube":
        return await extract_youtube(uri)

    if source_type == "local_file":
        path = file_path or uri
        return await extract_file(path)

    if source_type == "text":
        # Raw text passed directly
        return {"content": uri, "metadata": {"type": "text"}}

    raise ValueError(f"Unsupported source type: {source_type}")
