"""Extract text from PDF files using PyMuPDF."""

from __future__ import annotations

from pathlib import Path

import pymupdf


async def extract_pdf(file_path: str | Path) -> dict:
    """Extract text and metadata from a PDF file.

    Returns:
        dict with keys: content, metadata (title, author, pages, etc.)
    """
    doc = pymupdf.open(str(file_path))

    pages_text = []
    for page_num, page in enumerate(doc):
        text = page.get_text("text")
        if text.strip():
            pages_text.append({
                "page": page_num + 1,
                "content": text.strip(),
            })

    metadata = doc.metadata or {}
    full_text = "\n\n".join(p["content"] for p in pages_text)

    doc.close()

    return {
        "content": full_text,
        "metadata": {
            "title": metadata.get("title", ""),
            "author": metadata.get("author", ""),
            "pages": len(pages_text),
            "total_pages": doc.page_count if hasattr(doc, "page_count") else len(pages_text),
        },
        "pages": pages_text,
    }
