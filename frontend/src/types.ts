export interface Course {
  id?: string;
  slug: string;
  title: string;
  subtitle: string;
  total_steps: number;
}

export interface BowlerVisualRow {
  name: string;
  role: string;
  matches: number;
  overs: number;
  oversDisplay: string;
  wickets: number;
  economy: number;
  ppWickets: number;
  midWickets: number;
  deathWickets: number;
  phaseNote: string;
  labelDx?: number;
  labelDy?: number;
}

export interface LessonBlock {
  type: "heading" | "paragraph" | "quote" | "table" | "chart" | "bowling-matrix";
  text: string;
  speaker?: string;
  headers?: string[];
  rows?: string[][];
  caption?: string;
  bars?: {
    label: string;
    value: number;
    secondaryValue?: number;
    display: string;
    secondaryDisplay?: string;
  }[];
  bowlers?: BowlerVisualRow[];
  legend?: [string, string];
  start_sec?: number;
  end_sec?: number;
  startSec?: number;
  endSec?: number;
}

export interface Lesson {
  id: number;
  order_index?: number;
  code: string;
  module_group: string;
  tag: string;
  title: string;
  subtitle: string;
  duration_label: string;
  summary_duration: number;
  full_duration: number;
  inner_steps: string[];
  takeaway: string;
  blocks: LessonBlock[];
}

export interface ProgressRecord {
  user_id: string;
  lesson_id: number;
  completed: boolean;
  last_position_sec: number;
  audio_mode: "summary" | "full";
}

export interface UserProgressResponse {
  user_id: string;
  completed_ids: number[];
  records: Record<number, ProgressRecord>;
}

export interface UserPreferences {
  user_id: string;
  full_name: string;
  initials: string;
  plan_name: string;
  font_scale: number;
  highlight_sync: boolean;
  playback_rate: number;
}
