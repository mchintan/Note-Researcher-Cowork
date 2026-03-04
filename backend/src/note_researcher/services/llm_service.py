"""Unified LLM service using LiteLLM for multi-model support."""

from __future__ import annotations

import os
from typing import AsyncIterator

import litellm
from litellm import ModelResponse

from ..database import get_db
from .crypto_service import decrypt_key

# Suppress litellm telemetry and noisy logs
litellm.telemetry = False
litellm.suppress_debug_info = True

# Default models by provider
DEFAULT_MODELS: list[dict] = [
    {"provider": "anthropic", "model_id": "claude-sonnet-4-20250514", "display_name": "Claude Sonnet 4", "env_key": "ANTHROPIC_API_KEY"},
    {"provider": "anthropic", "model_id": "claude-haiku-4-20250414", "display_name": "Claude Haiku 4", "env_key": "ANTHROPIC_API_KEY"},
    {"provider": "openai", "model_id": "gpt-4o", "display_name": "GPT-4o", "env_key": "OPENAI_API_KEY"},
    {"provider": "openai", "model_id": "gpt-4o-mini", "display_name": "GPT-4o Mini", "env_key": "OPENAI_API_KEY"},
    {"provider": "google", "model_id": "gemini/gemini-2.0-flash", "display_name": "Gemini 2.0 Flash", "env_key": "GEMINI_API_KEY"},
    {"provider": "google", "model_id": "gemini/gemini-2.5-pro-preview-06-05", "display_name": "Gemini 2.5 Pro", "env_key": "GEMINI_API_KEY"},
    {"provider": "mistral", "model_id": "mistral/mistral-large-latest", "display_name": "Mistral Large", "env_key": "MISTRAL_API_KEY"},
    {"provider": "deepseek", "model_id": "deepseek/deepseek-chat", "display_name": "DeepSeek Chat", "env_key": "DEEPSEEK_API_KEY"},
    {"provider": "groq", "model_id": "groq/llama-3.3-70b-versatile", "display_name": "Llama 3.3 70B (Groq)", "env_key": "GROQ_API_KEY"},
    {"provider": "xai", "model_id": "xai/grok-3-mini", "display_name": "Grok 3 Mini", "env_key": "XAI_API_KEY"},
]


async def _load_api_keys_to_env() -> None:
    """Load encrypted API keys from DB into environment variables for LiteLLM."""
    db = await get_db()
    rows = await db.execute_fetchall("SELECT provider, encrypted_key FROM api_keys")
    provider_env_map = {
        "anthropic": "ANTHROPIC_API_KEY",
        "openai": "OPENAI_API_KEY",
        "google": "GEMINI_API_KEY",
        "mistral": "MISTRAL_API_KEY",
        "deepseek": "DEEPSEEK_API_KEY",
        "groq": "GROQ_API_KEY",
        "xai": "XAI_API_KEY",
    }
    for row in rows:
        env_var = provider_env_map.get(row[0])
        if env_var:
            os.environ[env_var] = decrypt_key(row[1])


async def complete(
    model: str,
    messages: list[dict],
    stream: bool = False,
    **kwargs,
) -> ModelResponse | AsyncIterator:
    """Send a completion request via LiteLLM."""
    await _load_api_keys_to_env()

    response = await litellm.acompletion(
        model=model,
        messages=messages,
        stream=stream,
        **kwargs,
    )
    return response


async def list_available_models() -> list[dict]:
    """Return models that have valid API keys configured."""
    await _load_api_keys_to_env()

    available = []
    for m in DEFAULT_MODELS:
        env_key = m["env_key"]
        if os.environ.get(env_key):
            available.append({
                "provider": m["provider"],
                "model_id": m["model_id"],
                "display_name": m["display_name"],
            })
    return available


async def test_model(model_id: str) -> dict:
    """Test if a model is reachable with a trivial request."""
    await _load_api_keys_to_env()
    try:
        response = await litellm.acompletion(
            model=model_id,
            messages=[{"role": "user", "content": "Say hi"}],
            max_tokens=5,
        )
        return {"success": True, "model": model_id}
    except Exception as e:
        return {"success": False, "model": model_id, "error": str(e)}
