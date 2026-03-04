"""Project CRUD endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..database import get_db
from ..models.schemas import ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[ProjectOut])
async def list_projects():
    db = await get_db()
    rows = await db.execute_fetchall(
        "SELECT id, name, description, created_at, updated_at FROM projects ORDER BY updated_at DESC"
    )
    return [
        ProjectOut(id=r[0], name=r[1], description=r[2], created_at=r[3], updated_at=r[4])
        for r in rows
    ]


@router.post("", response_model=ProjectOut, status_code=201)
async def create_project(body: ProjectCreate):
    db = await get_db()
    row_id = None
    cursor = await db.execute(
        """INSERT INTO projects (id, name, description)
           VALUES (lower(hex(randomblob(16))), ?, ?)
           RETURNING id, name, description, created_at, updated_at""",
        (body.name, body.description),
    )
    row = await cursor.fetchone()
    await db.commit()
    return ProjectOut(id=row[0], name=row[1], description=row[2], created_at=row[3], updated_at=row[4])


@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(project_id: str):
    db = await get_db()
    cursor = await db.execute(
        "SELECT id, name, description, created_at, updated_at FROM projects WHERE id = ?",
        (project_id,),
    )
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectOut(id=row[0], name=row[1], description=row[2], created_at=row[3], updated_at=row[4])


@router.put("/{project_id}", response_model=ProjectOut)
async def update_project(project_id: str, body: ProjectUpdate):
    db = await get_db()
    # Build dynamic update
    fields = []
    values = []
    if body.name is not None:
        fields.append("name = ?")
        values.append(body.name)
    if body.description is not None:
        fields.append("description = ?")
        values.append(body.description)

    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")

    fields.append("updated_at = CURRENT_TIMESTAMP")
    values.append(project_id)

    await db.execute(
        f"UPDATE projects SET {', '.join(fields)} WHERE id = ?",
        values,
    )
    await db.commit()
    return await get_project(project_id)


@router.delete("/{project_id}")
async def delete_project(project_id: str):
    db = await get_db()
    cursor = await db.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    await db.commit()
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"ok": True}
