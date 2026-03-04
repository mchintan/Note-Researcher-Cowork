"""Split text into overlapping chunks for RAG."""

from __future__ import annotations

import tiktoken


def chunk_text(
    text: str,
    chunk_size: int = 500,
    chunk_overlap: int = 50,
    encoding_name: str = "cl100k_base",
) -> list[dict]:
    """Split text into token-bounded chunks with overlap.

    Respects paragraph boundaries where possible.

    Returns:
        List of dicts: [{content, token_count, chunk_index}]
    """
    if not text.strip():
        return []

    enc = tiktoken.get_encoding(encoding_name)

    # Split into paragraphs first
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    if not paragraphs:
        paragraphs = [p.strip() for p in text.split("\n") if p.strip()]

    chunks = []
    current_chunk: list[str] = []
    current_tokens = 0

    for para in paragraphs:
        para_tokens = len(enc.encode(para))

        # If single paragraph exceeds chunk_size, split it by sentences
        if para_tokens > chunk_size:
            # Flush current chunk first
            if current_chunk:
                chunk_text_str = "\n\n".join(current_chunk)
                chunks.append({
                    "content": chunk_text_str,
                    "token_count": len(enc.encode(chunk_text_str)),
                    "chunk_index": len(chunks),
                })
                current_chunk = []
                current_tokens = 0

            # Split long paragraph by sentences
            sentences = _split_sentences(para)
            for sentence in sentences:
                sent_tokens = len(enc.encode(sentence))
                if current_tokens + sent_tokens > chunk_size and current_chunk:
                    chunk_text_str = " ".join(current_chunk)
                    chunks.append({
                        "content": chunk_text_str,
                        "token_count": len(enc.encode(chunk_text_str)),
                        "chunk_index": len(chunks),
                    })
                    # Keep overlap
                    overlap_text = " ".join(current_chunk[-2:]) if len(current_chunk) >= 2 else ""
                    current_chunk = [overlap_text] if overlap_text else []
                    current_tokens = len(enc.encode(overlap_text)) if overlap_text else 0

                current_chunk.append(sentence)
                current_tokens += sent_tokens
            continue

        # Check if adding this paragraph exceeds limit
        if current_tokens + para_tokens > chunk_size and current_chunk:
            chunk_text_str = "\n\n".join(current_chunk)
            chunks.append({
                "content": chunk_text_str,
                "token_count": len(enc.encode(chunk_text_str)),
                "chunk_index": len(chunks),
            })
            # Keep last paragraph for overlap
            overlap = current_chunk[-1] if current_chunk else ""
            overlap_tokens = len(enc.encode(overlap)) if overlap else 0
            if overlap_tokens <= chunk_overlap:
                current_chunk = [overlap] if overlap else []
                current_tokens = overlap_tokens
            else:
                current_chunk = []
                current_tokens = 0

        current_chunk.append(para)
        current_tokens += para_tokens

    # Flush remaining
    if current_chunk:
        chunk_text_str = "\n\n".join(current_chunk)
        chunks.append({
            "content": chunk_text_str,
            "token_count": len(enc.encode(chunk_text_str)),
            "chunk_index": len(chunks),
        })

    return chunks


def _split_sentences(text: str) -> list[str]:
    """Simple sentence splitter."""
    import re
    sentences = re.split(r'(?<=[.!?])\s+', text)
    return [s.strip() for s in sentences if s.strip()]
