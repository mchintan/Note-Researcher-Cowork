"""Extract transcripts from YouTube videos."""

from __future__ import annotations

import re

from youtube_transcript_api import YouTubeTranscriptApi


def _extract_video_id(url: str) -> str:
    """Extract video ID from various YouTube URL formats."""
    patterns = [
        r'(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([a-zA-Z0-9_-]{11})',
        r'(?:youtube\.com/shorts/)([a-zA-Z0-9_-]{11})',
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    raise ValueError(f"Could not extract video ID from URL: {url}")


async def extract_youtube(url: str) -> dict:
    """Fetch transcript from a YouTube video.

    Returns:
        dict with keys: content, metadata (video_id, duration, segments)
    """
    video_id = _extract_video_id(url)

    ytt_api = YouTubeTranscriptApi()
    transcript = ytt_api.fetch(video_id)

    segments = []
    full_text_parts = []

    for snippet in transcript:
        start = snippet.start
        text = snippet.text
        segments.append({
            "start": start,
            "text": text,
        })
        # Format as timestamped text
        minutes = int(start // 60)
        seconds = int(start % 60)
        full_text_parts.append(f"[{minutes:02d}:{seconds:02d}] {text}")

    full_text = "\n".join(full_text_parts)
    duration = segments[-1]["start"] if segments else 0

    return {
        "content": full_text,
        "metadata": {
            "video_id": video_id,
            "url": f"https://www.youtube.com/watch?v={video_id}",
            "duration_seconds": duration,
            "segment_count": len(segments),
        },
    }
