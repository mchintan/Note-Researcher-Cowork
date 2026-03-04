"""Source management endpoints: add URLs, upload files, manage sources."""

from __future__ import annotations

import asyncio
import json
import shutil
import uuid
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from ..config import settings
from ..database import get_db
from ..services.ingestion.pipeline import ingest_source

router = APIRouter(prefix="/sources", tags=["sources"])


@router.post("", status_code=201)
async def add_source(
    notebook_id: str = Form(...),
    source_type: str = Form(...),
    title: str = Form(""),
    uri: str = Form(""),
    file: UploadFile | None = File(None),
):
    """Add a source to a notebook. Supports URL-based and file-upload sources.

    source_type: 'web', 'youtube', 'pdf', 'local_file', 'text'
    """
    db = await get_db()

    # Validate notebook exists
    cursor = await db.execute("SELECT id FROM notebooks WHERE id = ?", (notebook_id,))
    if not await cursor.fetchone():
        raise HTTPException(status_code=404, detail="Notebook not found")

    source_id = uuid.uuid4().hex
    file_path = None

    # Handle file upload
    if file and file.filename:
        sources_dir = settings.resolved_data_dir / "sources" / source_id
        sources_dir.mkdir(parents=True, exist_ok=True)
        file_path = str(sources_dir / file.filename)
        with open(file_path, "wb") as f:
            shutil.copyfileobj(file.file, f)

        if not title:
            title = file.filename
        if not uri:
            uri = file_path

        # Auto-detect source type from file extension if not specified
        if source_type == "local_file":
            ext = Path(file.filename).suffix.lower()
            if ext == ".pdf":
                source_type = "pdf"

    if not title:
        title = uri or "Untitled Source"

    # Create source record
    await db.execute(
        """INSERT INTO sources (id, notebook_id, source_type, title, uri, ingestion_status)
           VALUES (?, ?, ?, ?, ?, 'pending')""",
        (source_id, notebook_id, source_type, title, uri),
    )
    await db.commit()

    # Start ingestion in background
    asyncio.create_task(_run_ingestion(source_id, source_type, uri, file_path))

    return {
        "id": source_id,
        "notebook_id": notebook_id,
        "source_type": source_type,
        "title": title,
        "uri": uri,
        "ingestion_status": "pending",
    }


async def _run_ingestion(source_id: str, source_type: str, uri: str, file_path: str | None):
    """Run ingestion in the background."""
    try:
        await ingest_source(source_id, source_type, uri, file_path)
    except Exception as e:
        print(f"[ingestion] Error processing source {source_id}: {e}")


@router.get("/by-notebook/{notebook_id}")
async def list_sources(notebook_id: str):
    """List all sources in a notebook."""
    db = await get_db()
    rows = await db.execute_fetchall(
        """SELECT id, notebook_id, source_type, title, uri,
                  ingestion_status, error_message, metadata, created_at
           FROM sources WHERE notebook_id = ?
           ORDER BY created_at DESC""",
        (notebook_id,),
    )
    return [
        {
            "id": r[0],
            "notebook_id": r[1],
            "source_type": r[2],
            "title": r[3],
            "uri": r[4],
            "ingestion_status": r[5],
            "error_message": r[6],
            "metadata": json.loads(r[7]) if r[7] else {},
            "created_at": r[8],
        }
        for r in rows
    ]


@router.get("/{source_id}")
async def get_source(source_id: str):
    """Get source details including content preview."""
    db = await get_db()
    cursor = await db.execute(
        """SELECT id, notebook_id, source_type, title, uri,
                  ingestion_status, error_message, metadata,
                  raw_content, created_at
           FROM sources WHERE id = ?""",
        (source_id,),
    )
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Source not found")

    # Count chunks
    chunk_cursor = await db.execute(
        "SELECT COUNT(*), SUM(token_count) FROM source_chunks WHERE source_id = ?",
        (source_id,),
    )
    chunk_row = await chunk_cursor.fetchone()

    content = row[8] or ""
    return {
        "id": row[0],
        "notebook_id": row[1],
        "source_type": row[2],
        "title": row[3],
        "uri": row[4],
        "ingestion_status": row[5],
        "error_message": row[6],
        "metadata": json.loads(row[7]) if row[7] else {},
        "content_preview": content[:500] if content else "",
        "content_length": len(content),
        "chunk_count": chunk_row[0] if chunk_row else 0,
        "total_tokens": chunk_row[1] if chunk_row else 0,
        "created_at": row[9],
    }


@router.delete("/{source_id}")
async def delete_source(source_id: str):
    """Delete a source and its chunks."""
    db = await get_db()

    # Delete file if stored locally
    cursor = await db.execute("SELECT uri, source_type FROM sources WHERE id = ?", (source_id,))
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Source not found")

    # Clean up local files
    source_dir = settings.resolved_data_dir / "sources" / source_id
    if source_dir.exists():
        shutil.rmtree(source_dir)

    # Delete from DB (cascade deletes chunks)
    await db.execute("DELETE FROM sources WHERE id = ?", (source_id,))
    await db.commit()
    return {"ok": True}


@router.post("/{source_id}/reprocess")
async def reprocess_source(source_id: str):
    """Re-run ingestion for a source."""
    db = await get_db()
    cursor = await db.execute(
        "SELECT id, source_type, uri FROM sources WHERE id = ?",
        (source_id,),
    )
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Source not found")

    # Clear existing chunks
    await db.execute("DELETE FROM source_chunks WHERE source_id = ?", (source_id,))
    await db.execute(
        "UPDATE sources SET ingestion_status = 'pending', error_message = NULL WHERE id = ?",
        (source_id,),
    )
    await db.commit()

    # Check for local file
    source_dir = settings.resolved_data_dir / "sources" / source_id
    file_path = None
    if source_dir.exists():
        files = list(source_dir.iterdir())
        if files:
            file_path = str(files[0])

    asyncio.create_task(_run_ingestion(source_id, row[1], row[2], file_path))
    return {"ok": True, "status": "pending"}
