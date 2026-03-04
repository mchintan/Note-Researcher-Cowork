"""Pydantic schemas for API request/response validation."""

from __future__ import annotations

from pydantic import BaseModel


# --- Projects ---
class ProjectCreate(BaseModel):
    name: str
    description: str = ""

class ProjectUpdate(BaseModel):
    name: str | None = None
    description: str | None = None

class ProjectOut(BaseModel):
    id: str
    name: str
    description: str
    created_at: str
    updated_at: str


# --- Notebooks ---
class NotebookCreate(BaseModel):
    project_id: str
    name: str
    description: str = ""
    system_prompt: str = ""

class NotebookUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    system_prompt: str | None = None

class NotebookOut(BaseModel):
    id: str
    project_id: str
    name: str
    description: str
    system_prompt: str
    created_at: str
    updated_at: str


# --- Chat ---
class ChatMessage(BaseModel):
    role: str
    content: str

class ChatStreamRequest(BaseModel):
    model: str
    messages: list[ChatMessage]
    notebook_id: str | None = None
    temperature: float = 0.7
    max_tokens: int = 4096


# --- API Keys ---
class ApiKeyCreate(BaseModel):
    provider: str
    key: str

class ApiKeyOut(BaseModel):
    provider: str
    is_valid: bool
    last_verified_at: str | None

class ApiKeyTestRequest(BaseModel):
    provider: str


# --- Models ---
class ModelOut(BaseModel):
    provider: str
    model_id: str
    display_name: str
