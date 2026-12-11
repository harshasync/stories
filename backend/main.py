import hashlib
import hmac
import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "").strip()
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origin.strip()
]

supabase_client = None
if SUPABASE_URL and SUPABASE_KEY and "your-project" not in SUPABASE_URL:
    try:
        from supabase import create_client

        supabase_client = create_client(SUPABASE_URL, SUPABASE_KEY)
    except Exception as exc:
        print(f"[WARN] Failed to initialize Supabase client: {exc}")

SEED_PATH = Path(__file__).parent / "lessons_seed.json"


def load_seed_lessons() -> List[Dict[str, Any]]:
    if SEED_PATH.exists():
        with SEED_PATH.open("r", encoding="utf-8") as f:
            return json.load(f)
    return []


# In-memory fallback store when Supabase is not configured
_MEM_LESSONS: List[Dict[str, Any]] = load_seed_lessons()
_MEM_PROGRESS: Dict[str, Dict[int, Dict[str, Any]]] = {}
_MEM_PREFERENCES: Dict[str, Dict[str, Any]] = {}


class ProgressUpdate(BaseModel):
    completed: Optional[bool] = None
    last_position_sec: Optional[float] = None
    audio_mode: Optional[str] = None


class PreferencesUpdate(BaseModel):
    full_name: Optional[str] = None
    initials: Optional[str] = None
    plan_name: Optional[str] = None
    font_scale: Optional[int] = None
    highlight_sync: Optional[bool] = None
    playback_rate: Optional[float] = None


app = FastAPI(
    title="Business Design Editorial Learning Platform API",
    version="1.0.0",
    description="FastAPI + Supabase backend serving dynamic 10-step curriculum, progress, and preferences.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS or ["*"],
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "backend": "supabase" if supabase_client else "in-memory-fallback",
    }


@app.get("/api/course")
def get_course():
    if supabase_client:
        res = supabase_client.table("courses").select("*").eq("slug", "business-design").limit(1).execute()
        if res.data:
            return res.data[0]
    return {
        "slug": "business-design",
        "title": "Business Design",
        "subtitle": "10-Step Curriculum",
        "total_steps": 10,
    }


@app.get("/api/lessons")
def get_lessons(q: Optional[str] = None):
    if supabase_client:
        res = supabase_client.table("lessons").select("*").order("order_index").execute()
        lessons = res.data or []
    else:
        lessons = _MEM_LESSONS

    if q:
        query = q.strip().lower()
        lessons = [
            lesson
            for lesson in lessons
            if query in lesson.get("title", "").lower()
            or query in lesson.get("subtitle", "").lower()
            or query in lesson.get("module_group", "").lower()
            or any(query in s.lower() for s in lesson.get("inner_steps", []))
        ]

    return {"lessons": lessons, "count": len(lessons)}


@app.get("/api/lessons/{lesson_id}")
def get_lesson(lesson_id: int):
    if supabase_client:
        res = supabase_client.table("lessons").select("*").eq("id", lesson_id).limit(1).execute()
        if res.data:
            return res.data[0]
    else:
        for lesson in _MEM_LESSONS:
            if lesson["id"] == lesson_id:
                return lesson
    raise HTTPException(status_code=404, detail="Lesson not found")


@app.get("/api/progress/{user_id}")
def get_user_progress(user_id: str):
    if supabase_client:
        res = supabase_client.table("user_progress").select("*").eq("user_id", user_id).execute()
        rows = res.data or []
        return {
            "user_id": user_id,
            "completed_ids": [r["lesson_id"] for r in rows if r.get("completed")],
            "records": {r["lesson_id"]: r for r in rows},
        }

    user_map = _MEM_PROGRESS.get(user_id, {})
    return {
        "user_id": user_id,
        "completed_ids": [lid for lid, rec in user_map.items() if rec.get("completed")],
        "records": user_map,
    }


@app.put("/api/progress/{user_id}/{lesson_id}")
def upsert_user_progress(user_id: str, lesson_id: int, payload: ProgressUpdate):
    update_data = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields provided")

    if supabase_client:
        record = {"user_id": user_id, "lesson_id": lesson_id, **update_data}
        res = (
            supabase_client.table("user_progress")
            .upsert(record, on_conflict="user_id,lesson_id")
            .execute()
        )
        return res.data[0] if res.data else record

    user_map = _MEM_PROGRESS.setdefault(user_id, {})
    existing = user_map.get(lesson_id, {"user_id": user_id, "lesson_id": lesson_id, "completed": False, "last_position_sec": 0, "audio_mode": "summary"})
    existing.update(update_data)
    user_map[lesson_id] = existing
    return existing


@app.get("/api/preferences/{user_id}")
def get_preferences(user_id: str):
    if supabase_client:
        res = supabase_client.table("user_preferences").select("*").eq("user_id", user_id).limit(1).execute()
        if res.data:
            return res.data[0]
    return _MEM_PREFERENCES.get(
        user_id,
        {
            "user_id": user_id,
            "full_name": "Harsha Royal",
            "initials": "HR",
            "plan_name": "Pro Member",
            "font_scale": 1,
            "highlight_sync": True,
            "playback_rate": 1.0,
        },
    )


@app.put("/api/preferences/{user_id}")
def upsert_preferences(user_id: str, payload: PreferencesUpdate):
    update_data = {k: v for k, v in payload.model_dump().items() if v is not None}
    if supabase_client:
        record = {"user_id": user_id, **update_data}
        res = (
            supabase_client.table("user_preferences")
            .upsert(record, on_conflict="user_id")
            .execute()
        )
        return res.data[0] if res.data else record

    existing = get_preferences(user_id)
    existing.update(update_data)
    _MEM_PREFERENCES[user_id] = existing
    return existing


class UnlockRequest(BaseModel):
    password: str


_UNLOCK_HASH = os.getenv(
    "CATEGORY_PASSWORD_HASH",
    hashlib.sha256("Harsha@0137495".encode("utf-8")).hexdigest(),
)


@app.post("/api/unlock")
def unlock_categories(payload: UnlockRequest):
    candidate = hashlib.sha256(payload.password.encode("utf-8")).hexdigest()
    if not hmac.compare_digest(candidate, _UNLOCK_HASH):
        raise HTTPException(status_code=401, detail="Invalid password")
    return {"unlocked": True}


@app.get("/api/tts")
async def text_to_speech(
    text: str = Query(..., min_length=1, max_length=4000),
    voice: str = Query("en-IN-PrabhatNeural"),
    rate: float = Query(1.0, ge=0.5, le=2.0),
):
    import edge_tts

    pct = int(round((rate - 1.0) * 100))
    rate_str = f"{pct:+d}%"
    communicate = edge_tts.Communicate(text, voice=voice, rate=rate_str)

    async def audio_stream():
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                yield chunk["data"]

    return StreamingResponse(audio_stream(), media_type="audio/mpeg")
