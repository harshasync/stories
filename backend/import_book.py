import json
import re
from pathlib import Path
import httpx

URL = "https://www.gutenberg.org/cache/epub/7164/pg7164.txt"
OUT_PATH = Path(__file__).parent / "lessons_seed.json"

text = httpx.get(URL, follow_redirects=True, timeout=20).text

# Strip Project Gutenberg header and footer
start_marker = "*** START OF THE PROJECT GUTENBERG EBOOK GITANJALI ***"
end_marker = "*** END OF THE PROJECT GUTENBERG EBOOK GITANJALI ***"
if start_marker in text:
    text = text.split(start_marker, 1)[1]
if end_marker in text:
    text = text.split(end_marker, 1)[0]

# Split into numbered poems (1., 2., ... 103.)
parts = re.split(r"\r?\n\s*(\d+)\.\s*\r?\n", text)
poems = []
for i in range(1, len(parts) - 1, 2):
    num = int(parts[i])
    body = re.sub(r"\r?\n", " ", parts[i + 1]).strip()
    body = re.sub(r"\s{2,}", " ", body)
    if body:
        poems.append((num, body))

# Group into 10 chapters (~10 poems each)
CHAPTER_META = [
    ("PART I · SONGS OF DEVOTION", "The Endless Vessel", "Opening invocations on humility, music, and the infinite."),
    ("PART I · SONGS OF DEVOTION", "Leave This Chanting", "Finding the divine in everyday labor and the dusty soil."),
    ("PART I · SONGS OF DEVOTION", "The Hour of Waiting", "Patience, stillness, and watching through the quiet night."),
    ("PART II · THE JOURNEY", "The King of the Dark", "Meeting trials, storms, and the call to step outside."),
    ("PART II · THE JOURNEY", "Light, My Light", "Joy, awakening, and the dance of life across the world."),
    ("PART II · THE JOURNEY", "The Lotus of the Heart", "Inner stillness, memory, and unspoken gratitude."),
    ("PART III · SURRENDER & GRACE", "The Burden & The Gift", "Letting go of pride to receive what is freely given."),
    ("PART III · SURRENDER & GRACE", "The Crossing", "Stepping into the unknown with quiet courage."),
    ("PART III · SURRENDER & GRACE", "Death & Renewal", "Seeing endings as doorways into a wider dawn."),
    ("PART III · SURRENDER & GRACE", "In One Salutation", "The final offering of song, silence, and peace."),
]

chunk_size = max(1, len(poems) // 10)
lessons = []

for idx in range(10):
    start_i = idx * chunk_size
    end_i = len(poems) if idx == 9 else (idx + 1) * chunk_size
    chunk = poems[start_i:end_i]
    module_group, title, subtitle = CHAPTER_META[idx]

    blocks = [
        {
            "type": "heading",
            "text": f"Verses {chunk[0][0]}–{chunk[-1][0]}: {title}",
            "startSec": 0,
            "endSec": 12,
        }
    ]
    t = 12
    for p_idx, (num, body) in enumerate(chunk):
        dur = max(18, min(60, len(body.split()) // 2))
        if p_idx == len(chunk) // 2:
            blocks.append(
                {
                    "type": "quote",
                    "text": f"“{body}”",
                    "speaker": f"Rabindranath Tagore · Gitanjali, Verse {num}",
                    "startSec": t,
                    "endSec": t + dur,
                }
            )
        else:
            blocks.append(
                {
                    "type": "paragraph",
                    "text": f"[{num}] {body}",
                    "startSec": t,
                    "endSec": t + dur,
                }
            )
        t += dur

    word_count = sum(len(b["text"].split()) for b in blocks)
    read_mins = max(2, round(word_count / 180))

    lessons.append(
        {
            "id": idx,
            "order_index": idx,
            "code": f"{idx:02d}",
            "module_group": module_group,
            "tag": f"Chapter {idx + 1} · {read_mins} min read",
            "title": title,
            "subtitle": subtitle,
            "duration_label": f"{read_mins} min read",
            "summary_duration": t,
            "full_duration": int(t * 1.4),
            "inner_steps": [
                f"Verses {chunk[0][0]}–{chunk[len(chunk)//3][0]}",
                f"Featured Verse {chunk[len(chunk)//2][0]}",
                f"Closing Verses to {chunk[-1][0]}",
            ],
            "takeaway": f"Gitanjali Chapter {idx + 1} ({title}): {subtitle}",
            "blocks": blocks,
        }
    )

OUT_PATH.write_text(json.dumps(lessons, indent=2, ensure_ascii=False), encoding="utf-8")
print(f"Imported {len(poems)} verses into {len(lessons)} chapters -> {OUT_PATH}")
