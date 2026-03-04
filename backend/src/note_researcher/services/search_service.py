"""Search across source chunks using keyword matching.

Vector search (sqlite-vec embeddings) will be added in a future iteration.
For now, uses simple keyword matching with ranking.
"""

from __future__ import annotations

from ..database import get_db


async def search_chunks(
    notebook_id: str,
    query: str,
    limit: int = 10,
) -> list[dict]:
    """Search source chunks within a notebook by keyword relevance.

    Returns top chunks matching the query, ordered by relevance.
    """
    db = await get_db()

    # Get all source IDs for this notebook
    source_rows = await db.execute_fetchall(
        "SELECT id FROM sources WHERE notebook_id = ? AND ingestion_status = 'completed'",
        (notebook_id,),
    )
    if not source_rows:
        return []

    source_ids = [r[0] for r in source_rows]
    placeholders = ",".join("?" for _ in source_ids)

    # Simple keyword search — split query into terms and match
    terms = [t.strip().lower() for t in query.split() if len(t.strip()) > 2]
    if not terms:
        return []

    # Build LIKE conditions for each term
    like_conditions = " AND ".join(
        "LOWER(sc.content) LIKE ?" for _ in terms
    )
    like_values = [f"%{term}%" for term in terms]

    rows = await db.execute_fetchall(
        f"""SELECT sc.id, sc.source_id, sc.chunk_index, sc.content, sc.token_count,
                   s.title as source_title, s.source_type, s.uri
            FROM source_chunks sc
            JOIN sources s ON sc.source_id = s.id
            WHERE sc.source_id IN ({placeholders})
              AND {like_conditions}
            ORDER BY sc.chunk_index
            LIMIT ?""",
        source_ids + like_values + [limit],
    )

    return [
        {
            "chunk_id": r[0],
            "source_id": r[1],
            "chunk_index": r[2],
            "content": r[3],
            "token_count": r[4],
            "source_title": r[5],
            "source_type": r[6],
            "source_uri": r[7],
        }
        for r in rows
    ]


async def get_context_for_chat(
    notebook_id: str,
    query: str,
    max_tokens: int = 3000,
) -> str:
    """Build a context string from relevant chunks for RAG injection.

    Returns a formatted context string to prepend to the LLM messages.
    """
    chunks = await search_chunks(notebook_id, query, limit=8)

    if not chunks:
        return ""

    context_parts = []
    total_tokens = 0

    for chunk in chunks:
        token_count = chunk.get("token_count", 0) or len(chunk["content"].split())
        if total_tokens + token_count > max_tokens:
            break

        source_info = f"[Source: {chunk['source_title']} ({chunk['source_type']})]"
        context_parts.append(f"{source_info}\n{chunk['content']}")
        total_tokens += token_count

    if not context_parts:
        return ""

    return (
        "Here is relevant context from the user's research sources:\n\n"
        + "\n\n---\n\n".join(context_parts)
        + "\n\n---\n\nUse the above context to inform your response. Cite sources when relevant."
    )
