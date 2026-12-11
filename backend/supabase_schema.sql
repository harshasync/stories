  -- ============================================================================
  -- Business Design — Editorial Learning Platform (Supabase PostgreSQL Schema)
  -- ============================================================================

  create extension if not exists "uuid-ossp";

  -- 1. Courses table
  create table if not exists public.courses (
    id uuid primary key default uuid_generate_v4(),
    slug text unique not null,
    title text not null,
    subtitle text not null,
    total_steps integer not null default 10,
    created_at timestamptz not null default now()
  );

  -- 2. Lessons table (dynamic curriculum content)
  create table if not exists public.lessons (
    id integer primary key,
    course_id uuid references public.courses(id) on delete cascade,
    order_index integer not null,
    code text not null,
    module_group text not null,
    tag text not null,
    title text not null,
    subtitle text not null,
    duration_label text not null,
    summary_duration integer not null default 90,
    full_duration integer not null default 180,
    inner_steps jsonb not null default '[]'::jsonb,
    takeaway text not null,
    blocks jsonb not null default '[]'::jsonb,
    audio_summary_url text,
    audio_full_url text,
    created_at timestamptz not null default now()
  );

  create index if not exists idx_lessons_course_order on public.lessons(course_id, order_index);

  -- 3. User Progress table
  create table if not exists public.user_progress (
    id uuid primary key default uuid_generate_v4(),
    user_id text not null,
    lesson_id integer references public.lessons(id) on delete cascade,
    completed boolean not null default false,
    last_position_sec double precision not null default 0,
    audio_mode text not null default 'summary',
    updated_at timestamptz not null default now(),
    unique(user_id, lesson_id)
  );

  -- 4. User Preferences & Profile table
  create table if not exists public.user_preferences (
    user_id text primary key,
    full_name text not null default 'Harsha Royal',
    initials text not null default 'HR',
    plan_name text not null default 'Pro Member',
    font_scale integer not null default 1,
    highlight_sync boolean not null default true,
    playback_rate double precision not null default 1.0,
    updated_at timestamptz not null default now()
  );

  -- Enable Row Level Security (RLS) - adjust policies for your auth setup
  alter table public.courses enable row level security;
  alter table public.lessons enable row level security;
  alter table public.user_progress enable row level security;
  alter table public.user_preferences enable row level security;

  -- Public read access for courses & lessons
  create policy "Public read courses" on public.courses for select using (true);
  create policy "Public read lessons" on public.lessons for select using (true);

  -- Service role / authenticated policies for progress & preferences
  create policy "Allow all for service role on progress" on public.user_progress for all using (true) with check (true);
  create policy "Allow all for service role on preferences" on public.user_preferences for all using (true) with check (true);
