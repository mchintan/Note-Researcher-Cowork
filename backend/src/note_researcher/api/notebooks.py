"""Notebook CRUD endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..database import get_db
from ..models.schemas import NotebookCreate, NotebookOut, NotebookUpdate

router = APIRouter(prefix="/notebooks", tags=["notebooks"])

NOTEBOOK_COLS = "id, project_id, name, description, system_prompt, created_at, updated_at"


def _row_to_notebook(row) -> NotebookOut:
    return NotebookOut(
        id=row[0], project_id=row[1], name=row[2], description=row[3],
        system_prompt=row[4], created_at=row[5], updated_at=row[6],
    )


@router.get("/by-project/{project_id}", response_model=list[NotebookOut])
async def list_notebooks(project_id: str):
    db = await get_db()
    rows = await db.execute_fetchall(
        f"SELECT {NOTEBOOK_COLS} FROM notebooks WHERE project_id = ? ORDER BY updated_at DESC",
        (project_id,),
    )
    return [_row_to_notebook(r) for r in rows]


@router.post("", response_model=NotebookOut, status_code=201)
async def create_notebook(body: NotebookCreate):
    db = await get_db()
    cursor = await db.execute(
        f"""INSERT INTO notebooks (id, project_id, name, description, system_prompt)
            VALUES (lower(hex(randomblob(16))), ?, ?, ?, ?)
            RETURNING {NOTEBOOK_COLS}""",
        (body.project_id, body.name, body.description, body.system_prompt),
    )
    row = await cursor.fetchone()
    await db.commit()
    return _row_to_notebook(row)


@router.get("/{notebook_id}", response_model=NotebookOut)
async def get_notebook(notebook_id: str):
    db = await get_db()
    cursor = await db.execute(
        f"SELECT {NOTEBOOK_COLS} FROM notebooks WHERE id = ?",
        (notebook_id,),
    )
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Notebook not found")
    return _row_to_notebook(row)


@router.put("/{notebook_id}", response_model=NotebookOut)
async def update_notebook(notebook_id: str, body: NotebookUpdate):
    db = await get_db()
    fields = []
    values = []
    if body.name is not None:
        fields.append("name = ?")
        values.append(body.name)
    if body.description is not None:
        fields.append("description = ?")
        values.append(body.description)
    if body.system_prompt is not None:
        fields.append("system_prompt = ?")
        values.append(body.system_prompt)

    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")

    fields.append("updated_at = CURRENT_TIMESTAMP")
    values.append(notebook_id)

    await db.execute(
        f"UPDATE notebooks SET {', '.join(fields)} WHERE id = ?",
        values,
    )
    await db.commit()
    return await get_notebook(notebook_id)


@router.delete("/{notebook_id}")
async def delete_notebook(notebook_id: str):
    db = await get_db()
    cursor = await db.execute("DELETE FROM notebooks WHERE id = ?", (notebook_id,))
    await db.commit()
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Notebook not found")
    return {"ok": True}
