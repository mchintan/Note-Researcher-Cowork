"""Extract article content from web URLs using trafilatura."""

from __future__ import annotations

import httpx
import trafilatura


async def extract_web(url: str) -> dict:
    """Fetch and extract main content from a web page.

    Returns:
        dict with keys: content, metadata (title, author, date, etc.)
    """
    async with httpx.AsyncClient(follow_redirects=True, timeout=30) as client:
        response = await client.get(url, headers={
            "User-Agent": "Mozilla/5.0 (compatible; NoteResearcher/1.0)"
        })
        response.raise_for_status()
        html = response.text

    # Extract main content
    content = trafilatura.extract(
        html,
        include_comments=False,
        include_tables=True,
        favor_recall=True,
    )

    # Extract metadata
    meta = trafilatura.extract(
        html,
        output_format="json",
        include_comments=False,
    )

    metadata = {}
    if meta:
        import json
        try:
            meta_dict = json.loads(meta) if isinstance(meta, str) else meta
            metadata = {
                "title": meta_dict.get("title", ""),
                "author": meta_dict.get("author", ""),
                "date": meta_dict.get("date", ""),
                "sitename": meta_dict.get("sitename", ""),
            }
        except (json.JSONDecodeError, TypeError):
            pass

    return {
        "content": content or "",
        "metadata": metadata,
    }
