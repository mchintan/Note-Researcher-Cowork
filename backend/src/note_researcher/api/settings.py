"""API key management endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..database import get_db
from ..models.schemas import ApiKeyCreate, ApiKeyOut
from ..services.crypto_service import encrypt_key

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("/keys", response_model=list[ApiKeyOut])
async def list_api_keys():
    db = await get_db()
    rows = await db.execute_fetchall(
        "SELECT provider, is_valid, last_verified_at FROM api_keys ORDER BY provider"
    )
    return [
        ApiKeyOut(provider=r[0], is_valid=bool(r[1]), last_verified_at=r[2])
        for r in rows
    ]


@router.post("/keys", response_model=ApiKeyOut)
async def save_api_key(body: ApiKeyCreate):
    db = await get_db()
    encrypted = encrypt_key(body.key)

    # Upsert
    await db.execute(
        """INSERT INTO api_keys (id, provider, encrypted_key, is_valid)
           VALUES (lower(hex(randomblob(16))), ?, ?, 1)
           ON CONFLICT(provider)
           DO UPDATE SET encrypted_key = excluded.encrypted_key, is_valid = 1""",
        (body.provider, encrypted),
    )
    await db.commit()
    return ApiKeyOut(provider=body.provider, is_valid=True, last_verified_at=None)


@router.delete("/keys/{provider}")
async def delete_api_key(provider: str):
    db = await get_db()
    cursor = await db.execute("DELETE FROM api_keys WHERE provider = ?", (provider,))
    await db.commit()
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="API key not found")
    return {"ok": True}
