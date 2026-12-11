import type {
  Course,
  Lesson,
  UserPreferences,
  UserProgressResponse,
} from "./types";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://127.0.0.1:5000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export function fetchCourse(): Promise<Course> {
  return request<Course>("/api/course");
}

export async function fetchLessons(q?: string): Promise<Lesson[]> {
  const query = q ? `?q=${encodeURIComponent(q)}` : "";
  const data = await request<{ lessons: Lesson[]; count: number }>(
    `/api/lessons${query}`
  );
  return data.lessons;
}

export function fetchProgress(userId: string): Promise<UserProgressResponse> {
  return request<UserProgressResponse>(`/api/progress/${encodeURIComponent(userId)}`);
}

export function updateProgress(
  userId: string,
  lessonId: number,
  payload: {
    completed?: boolean;
    last_position_sec?: number;
    audio_mode?: "summary" | "full";
  }
) {
  return request(`/api/progress/${encodeURIComponent(userId)}/${lessonId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function fetchPreferences(userId: string): Promise<UserPreferences> {
  return request<UserPreferences>(`/api/preferences/${encodeURIComponent(userId)}`);
}

export function updatePreferences(
  userId: string,
  payload: Partial<Omit<UserPreferences, "user_id">>
): Promise<UserPreferences> {
  return request<UserPreferences>(`/api/preferences/${encodeURIComponent(userId)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function unlockCategories(
  password: string
): Promise<{ unlocked: boolean }> {
  return request<{ unlocked: boolean }>("/api/unlock", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}
