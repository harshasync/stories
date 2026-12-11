import json
import os
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "").strip()

if not SUPABASE_URL or not SUPABASE_KEY or "your-project" in SUPABASE_URL:
    raise SystemExit("Please set SUPABASE_URL and SUPABASE_KEY in backend/.env first.")

client = create_client(SUPABASE_URL, SUPABASE_KEY)

course_res = (
    client.table("courses")
    .upsert(
        {
            "slug": "business-design",
            "title": "Gitanjali — Tagore",
            "subtitle": "Complete 10-Chapter Edition",
            "total_steps": 10,
        },
        on_conflict="slug",
    )
    .execute()
)
course_id = course_res.data[0]["id"]

seed_file = Path(__file__).parent / "lessons_seed.json"
lessons = json.loads(seed_file.read_text(encoding="utf-8"))

for lesson in lessons:
    lesson["course_id"] = course_id
    client.table("lessons").upsert(lesson, on_conflict="id").execute()

print(f"Successfully seeded {len(lessons)} lessons into Supabase for course {course_id}.")
