"""Read local files: text, markdown, docx, csv."""

from __future__ import annotations

from pathlib import Path


async def extract_file(file_path: str | Path) -> dict:
    """Read content from a local file based on extension.

    Returns:
        dict with keys: content, metadata
    """
    path = Path(file_path)
    ext = path.suffix.lower()

    if ext in ('.txt', '.md', '.markdown', '.rst', '.log'):
        content = path.read_text(encoding='utf-8', errors='replace')
        return {
            "content": content,
            "metadata": {"filename": path.name, "type": ext.lstrip('.')},
        }

    if ext == '.csv':
        content = path.read_text(encoding='utf-8', errors='replace')
        return {
            "content": content,
            "metadata": {"filename": path.name, "type": "csv"},
        }

    if ext == '.docx':
        return await _extract_docx(path)

    if ext in ('.py', '.js', '.ts', '.jsx', '.tsx', '.java', '.go', '.rs', '.c', '.cpp', '.h', '.html', '.css', '.json', '.yaml', '.yml', '.toml', '.xml', '.sql', '.sh', '.bash'):
        content = path.read_text(encoding='utf-8', errors='replace')
        return {
            "content": content,
            "metadata": {"filename": path.name, "type": "code", "language": ext.lstrip('.')},
        }

    # Fallback: try reading as text
    try:
        content = path.read_text(encoding='utf-8', errors='replace')
        return {
            "content": content,
            "metadata": {"filename": path.name, "type": "text"},
        }
    except Exception:
        raise ValueError(f"Unsupported file type: {ext}")


async def _extract_docx(path: Path) -> dict:
    """Extract text from DOCX files."""
    from docx import Document

    doc = Document(str(path))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    content = "\n\n".join(paragraphs)

    return {
        "content": content,
        "metadata": {
            "filename": path.name,
            "type": "docx",
            "paragraphs": len(paragraphs),
        },
    }
