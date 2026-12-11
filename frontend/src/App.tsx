import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchCourse,
  fetchLessons,
  fetchPreferences,
  fetchProgress,
  updatePreferences,
  updateProgress,
} from "./api";
import type { Course, Lesson, LessonBlock, UserPreferences } from "./types";

const USER_ID = "harsha-royal";

const FONT_SCALES = [
  { label: "S", className: "text-[16.5px] leading-[1.64] space-y-4" },
  { label: "M", className: "text-[18px] leading-[1.68] space-y-5" },
  { label: "L", className: "text-[19.5px] leading-[1.74] space-y-6" },
];

const PLAYBACK_RATES = [1, 1.25, 1.5];

function formatClock(sec: number): string {
  const s = Math.floor(sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? "0" : ""}${rem}`;
}

function formatDurationBadge(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}m ${rem}s`;
}

function getBlockTiming(block: LessonBlock): { start: number; end: number } {
  return {
    start: block.start_sec ?? block.startSec ?? 0,
    end: block.end_sec ?? block.endSec ?? 0,
  };
}

export default function App() {
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentLessonIdx, setCurrentLessonIdx] = useState(0);
  const [activeInnerStepIdx, setActiveInnerStepIdx] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<Set<number>>(new Set());

  const [searchQuery, setSearchQuery] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioMode, setAudioMode] = useState<"summary" | "full">("summary");
  const [currentTime, setCurrentTime] = useState(0);

  const [preferences, setPreferences] = useState<UserPreferences>({
    user_id: USER_ID,
    full_name: "Harsha Royal",
    initials: "HR",
    plan_name: "Pro Member",
    font_scale: 1,
    highlight_sync: true,
    playback_rate: 1,
  });

  const [focusMode, setFocusMode] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const readingCanvasRef = useRef<HTMLElement | null>(null);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const gearBtnRef = useRef<HTMLButtonElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const speechSessionRef = useRef(0);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2400);
  }, []);

  // Initial load from FastAPI + Supabase
  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      try {
        setLoading(true);
        setError(null);
        const [courseData, lessonsData, progressData, prefsData] =
          await Promise.all([
            fetchCourse(),
            fetchLessons(),
            fetchProgress(USER_ID),
            fetchPreferences(USER_ID),
          ]);
        if (cancelled) return;
        setCourse(courseData);
        setLessons(lessonsData);
        setCompletedLessons(new Set(progressData.completed_ids));
        setPreferences(prefsData);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load course data"
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadAll();
    return () => {
      cancelled = true;
    };
  }, []);

  // Close audio settings popover on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        settingsOpen &&
        settingsRef.current &&
        !settingsRef.current.contains(e.target as Node) &&
        gearBtnRef.current &&
        !gearBtnRef.current.contains(e.target as Node)
      ) {
        setSettingsOpen(false);
      }
    }
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [settingsOpen]);

  const currentLesson = lessons[currentLessonIdx] ?? null;

  const activeDuration = useMemo(() => {
    if (!currentLesson) return 88;
    return audioMode === "summary"
      ? currentLesson.summary_duration
      : currentLesson.full_duration;
  }, [currentLesson, audioMode]);

  const stopSpeech = useCallback(() => {
    speechSessionRef.current += 1;
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = "";
      audioElRef.current = null;
    }
  }, []);

  const speakText = useCallback(
    (text: string, onEnd?: () => void) => {
      const session = ++speechSessionRef.current;
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.src = "";
      }
      const apiBase =
        (import.meta.env.VITE_API_URL as string | undefined)?.replace(
          /\/$/,
          ""
        ) || "http://127.0.0.1:5000";
      const url = `${apiBase}/api/tts?text=${encodeURIComponent(
        text.slice(0, 3900)
      )}&voice=en-IN-NeerjaNeural&rate=${preferences.playback_rate}`;
      const audio = new Audio(url);
      audioElRef.current = audio;
      audio.onended = () => {
        if (speechSessionRef.current !== session) return;
        if (onEnd) onEnd();
        else setIsPlaying(false);
      };
      audio.onerror = () => {
        if (speechSessionRef.current !== session) return;
        setIsPlaying(false);
        showToast("Failed to load Indian English audio");
      };
      audio.play().catch(() => {
        if (speechSessionRef.current !== session) return;
        setIsPlaying(false);
      });
    },
    [preferences.playback_rate, showToast]
  );

  const speakFromBlock = useCallback(
    (startBlockIdx: number) => {
      if (!currentLesson) return;
      const session = ++speechSessionRef.current;
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.src = "";
      }

      const blocks = currentLesson.blocks;
      if (startBlockIdx >= blocks.length) {
        setIsPlaying(false);
        return;
      }

      const scaleFactor =
        activeDuration / (currentLesson.summary_duration || 1);
      const apiBase =
        (import.meta.env.VITE_API_URL as string | undefined)?.replace(
          /\/$/,
          ""
        ) || "http://127.0.0.1:5000";

      const speakNext = (idx: number) => {
        if (speechSessionRef.current !== session) return;
        if (idx >= blocks.length) {
          setIsPlaying(false);
          setCurrentTime(activeDuration);
          return;
        }
        const block = blocks[idx];
        const { start } = getBlockTiming(block);
        setCurrentTime(Math.min(activeDuration, start * scaleFactor));

        const url = `${apiBase}/api/tts?text=${encodeURIComponent(
          block.text.slice(0, 3900)
        )}&voice=en-IN-NeerjaNeural&rate=${preferences.playback_rate}`;
        const audio = new Audio(url);
        audioElRef.current = audio;
        audio.onended = () => {
          if (speechSessionRef.current !== session) return;
          speakNext(idx + 1);
        };
        audio.onerror = () => {
          if (speechSessionRef.current !== session) return;
          setIsPlaying(false);
        };
        audio.play().catch(() => {
          if (speechSessionRef.current !== session) return;
          setIsPlaying(false);
        });
      };

      setIsPlaying(true);
      speakNext(startBlockIdx);
    },
    [currentLesson, activeDuration, preferences.playback_rate]
  );

  // Cancel speech on unmount
  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  // Audio playback interval (smoothly advances scrubber while speaking)
  useEffect(() => {
    if (!isPlaying || !currentLesson) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * preferences.playback_rate;
        if (next >= activeDuration) {
          return activeDuration;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isPlaying, activeDuration, preferences.playback_rate, currentLesson]);

  // Keep vertical stepper dot synchronized with playback progress
  useEffect(() => {
    if (!currentLesson || (!isPlaying && currentTime === 0)) return;
    const stepsCount = currentLesson.inner_steps.length;
    if (stepsCount === 0) return;
    const mapped = Math.min(
      stepsCount - 1,
      Math.floor((currentTime / activeDuration) * stepsCount)
    );
    setActiveInnerStepIdx(mapped);
  }, [currentTime, activeDuration, isPlaying, currentLesson]);

  // Filtered lessons
  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return lessons;
    return lessons.filter(
      (lesson) =>
        lesson.title.toLowerCase().includes(q) ||
        lesson.subtitle.toLowerCase().includes(q) ||
        lesson.module_group.toLowerCase().includes(q) ||
        lesson.code.toLowerCase().includes(q) ||
        lesson.inner_steps.some((s) => s.toLowerCase().includes(q))
    );
  }, [lessons, searchQuery]);

  // Group filtered lessons by module_group
  const groupedLessons = useMemo(() => {
    const groups: { name: string; items: { lesson: Lesson; idx: number }[] }[] =
      [];
    filteredLessons.forEach((lesson) => {
      const idx = lessons.findIndex((l) => l.id === lesson.id);
      let g = groups.find((item) => item.name === lesson.module_group);
      if (!g) {
        g = { name: lesson.module_group, items: [] };
        groups.push(g);
      }
      g.items.push({ lesson, idx });
    });
    return groups;
  }, [filteredLessons, lessons]);

  const selectLesson = useCallback(
    (idx: number, initialStepIdx = 0) => {
      stopSpeech();
      setCurrentLessonIdx(idx);
      setActiveInnerStepIdx(initialStepIdx);
      setIsPlaying(false);
      setCurrentTime(0);
      setMobileSidebarOpen(false);
      if (readingCanvasRef.current) {
        readingCanvasRef.current.scrollTop = 0;
        setScrollProgress(0);
      }
    },
    [stopSpeech]
  );

  const jumpToInnerStep = (lessonIdx: number, stepIdx: number) => {
    setActiveInnerStepIdx(stepIdx);
    if (currentLessonIdx !== lessonIdx) {
      selectLesson(lessonIdx, stepIdx);
      return;
    }
    window.setTimeout(() => {
      const blocks = document.querySelectorAll(".sync-block");
      const target = blocks[Math.min(stepIdx, blocks.length - 1)];
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.classList.add("sync-active");
        window.setTimeout(() => {
          if (!isPlaying) target.classList.remove("sync-active");
        }, 1400);
      }
    }, 40);
  };

  const seekToBlock = (startSec: number, blockIdx?: number) => {
    if (!currentLesson) return;
    if (typeof blockIdx === "number") {
      speakFromBlock(blockIdx);
      return;
    }
    const scale = activeDuration / (currentLesson.summary_duration || 1);
    setCurrentTime(Math.min(activeDuration, startSec * scale));
    if (!isPlaying) setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopSpeech();
      setIsPlaying(false);
      return;
    }

    const selectedText = window.getSelection()?.toString().trim();
    if (selectedText) {
      setIsPlaying(true);
      speakText(selectedText);
      return;
    }

    if (!currentLesson) return;
    const scaleFactor = activeDuration / (currentLesson.summary_duration || 1);
    const startIdx = Math.max(
      0,
      currentLesson.blocks.findIndex((b) => {
        const { end } = getBlockTiming(b);
        return currentTime < end * scaleFactor;
      })
    );
    speakFromBlock(startIdx === -1 ? 0 : startIdx);
  };

  const handleSetAudioMode = (mode: "summary" | "full") => {
    if (audioMode === mode) return;
    stopSpeech();
    setAudioMode(mode);
    setIsPlaying(false);
    setCurrentTime(0);
    if (currentLesson) {
      updateProgress(USER_ID, currentLesson.id, {
        audio_mode: mode,
        last_position_sec: 0,
      }).catch(() => {});
    }
  };

  const handleToggleComplete = async () => {
    if (!currentLesson) return;
    const nextCompleted = !completedLessons.has(currentLesson.id);
    setCompletedLessons((prev) => {
      const next = new Set(prev);
      if (nextCompleted) next.add(currentLesson.id);
      else next.delete(currentLesson.id);
      return next;
    });
    showToast(nextCompleted ? "Lesson marked complete" : "Marked as unread");
    try {
      await updateProgress(USER_ID, currentLesson.id, {
        completed: nextCompleted,
      });
    } catch {
      showToast("Saved locally (offline)");
    }
  };

  const handleNextLesson = async () => {
    if (!currentLesson || lessons.length === 0) return;
    if (!completedLessons.has(currentLesson.id)) {
      setCompletedLessons((prev) => new Set(prev).add(currentLesson.id));
      updateProgress(USER_ID, currentLesson.id, { completed: true }).catch(
        () => {}
      );
    }
    const nextIdx = (currentLessonIdx + 1) % lessons.length;
    selectLesson(nextIdx);
  };

  const handleSetFontScale = (idx: number) => {
    setPreferences((prev) => ({ ...prev, font_scale: idx }));
    updatePreferences(USER_ID, { font_scale: idx }).catch(() => {});
  };

  const handleSetPlaybackRate = (rate: number) => {
    setPreferences((prev) => ({ ...prev, playback_rate: rate }));
    updatePreferences(USER_ID, { playback_rate: rate }).catch(() => {});
  };

  const handleCycleSpeed = () => {
    const next =
      PLAYBACK_RATES[
        (PLAYBACK_RATES.indexOf(preferences.playback_rate) + 1) %
          PLAYBACK_RATES.length
      ];
    handleSetPlaybackRate(next);
  };

  const handleToggleHighlightSync = () => {
    const next = !preferences.highlight_sync;
    setPreferences((prev) => ({ ...prev, highlight_sync: next }));
    updatePreferences(USER_ID, { highlight_sync: next }).catch(() => {});
  };

  const handleReadingScroll = () => {
    const el = readingCanvasRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    const pct =
      maxScroll > 0
        ? Math.min(100, Math.round((el.scrollTop / maxScroll) * 100))
        : 0;
    setScrollProgress(pct);
  };

  const progressPct =
    lessons.length > 0
      ? Math.round((completedLessons.size / lessons.length) * 100)
      : 0;

  const scrubberPct =
    activeDuration > 0 ? Math.min(100, (currentTime / activeDuration) * 100) : 0;

  if (loading) {
    return (
      <div className="flex-1 h-screen bg-alabaster flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-navy border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-muted">
            Loading curriculum from Supabase...
          </p>
        </div>
      </div>
    );
  }

  if (error || !currentLesson) {
    return (
      <div className="flex-1 h-screen bg-alabaster flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-stone border border-borderWarm rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-ink">
            Unable to load curriculum
          </p>
          <p className="text-xs text-muted">
            {error || "No lessons found in the database."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-navy text-white hover:bg-navyLight transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const nextIdx = (currentLessonIdx + 1) % lessons.length;
  const isCurrentDone = completedLessons.has(currentLesson.id);
  const scale =
    activeDuration / (currentLesson.summary_duration || 1);

  return (
    <div className="bg-alabaster text-ink font-sans antialiased selection:bg-navy selection:text-white overflow-hidden h-screen w-screen flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-ink/25 backdrop-blur-[1px] z-30 lg:hidden transition-opacity"
        />
      )}

      {/* =====================================================================
          SINGLE UNIFIED LEFT SIDEBAR (280px)
      ====================================================================== */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 shrink-0 bg-stone border-r border-borderWarm flex flex-col justify-between transition-all duration-300 ease-in-out overflow-hidden ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${
          focusMode
            ? "lg:w-0 lg:border-r-0 lg:opacity-0 lg:pointer-events-none"
            : "w-[280px]"
        }`}
      >
        {/* Top Brand, Progress & Search Input */}
        <div className="p-3.5 pb-3 border-b border-borderWarm/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                selectLesson(0);
                showToast("Navigating to Course Overview");
              }}
              className="flex items-center gap-2.5 group"
            >
              <div className="w-8 h-8 rounded-lg bg-white border border-borderWarm shadow-2xs flex items-center justify-center group-hover:border-royal/40 transition-colors">
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 28 28"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M5 6.5H12.5C15.2614 6.5 17.5 8.29086 17.5 10.5C17.5 12.15 16.25 13.55 14.5 14.1C16.65 14.65 18.2 16.2 18.2 18.2C18.2 20.6 15.85 22.5 12.8 22.5H5V6.5Z"
                    stroke="#0A2540"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M11 10.5H18.5C21.8137 10.5 24.5 13.1863 24.5 16.5C24.5 19.8137 21.8137 22.5 18.5 22.5H12"
                    stroke="#1D63DC"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M16.5 8L19.2 10.5L16.5 13"
                    stroke="#1D63DC"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <span className="block text-[14.5px] font-semibold tracking-tight text-ink leading-tight">
                  {course?.title || "Business Design"}
                </span>
                <span className="block text-[10.5px] font-medium text-muted">
                  {course?.subtitle || `${lessons.length}-Step Curriculum`}
                </span>
              </div>
            </a>

            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-muted hover:text-ink hover:bg-stoneHover transition-colors"
              aria-label="Close sidebar"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Compact Course Progress Bar */}
          <div className="bg-alabaster/85 border border-borderWarm rounded-lg px-2.5 py-2">
            <div className="flex items-center justify-between text-[10.5px] font-medium mb-1">
              <span className="text-muted">Progress</span>
              <span className="text-navy font-semibold">
                {completedLessons.size} of {lessons.length} completed
              </span>
            </div>
            <div className="w-full h-1.5 bg-borderWarm rounded-full overflow-hidden">
              <div
                className="h-full bg-navy rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Search Filter Input */}
          <div className="relative">
            <svg
              className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${lessons.length} lessons...`}
              aria-label="Search course lessons"
              className="w-full bg-alabaster/90 focus:bg-white text-[12px] text-ink placeholder:text-muted/80 pl-8 pr-7 py-1.5 rounded-lg border border-borderWarm focus:border-navy/40 focus:outline-none transition-colors"
            />
            {searchQuery.length > 0 && (
              <button
                onClick={() => setSearchQuery("")}
                title="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink text-xs font-semibold px-1 rounded"
              >
                ×
              </button>
            )}
          </div>
          {searchQuery.trim().length > 0 && (
            <div className="text-[10.5px] font-medium text-muted px-0.5">
              Showing {filteredLessons.length} of {lessons.length} steps
            </div>
          )}
        </div>

        {/* Scrollable Course Syllabus with External Vertical Stepper */}
        <nav
          className="flex-1 overflow-y-auto p-3 space-y-4"
          aria-label="Course Outline"
        >
          {groupedLessons.length === 0 ? (
            <div className="text-center py-8 px-3">
              <p className="text-xs font-medium text-ink">No matching steps</p>
              <p className="text-[11px] text-muted mt-1">
                Try searching "revenue", "CFO", or "onboarding".
              </p>
              <button
                onClick={() => setSearchQuery("")}
                className="mt-3 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-alabaster border border-borderWarm text-navy hover:bg-white"
              >
                Reset filter
              </button>
            </div>
          ) : (
            groupedLessons.map((group) => (
              <div key={group.name}>
                <div className="px-1 mb-1.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.07em] text-muted leading-snug">
                    {group.name}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {group.items.map(({ lesson, idx }) => {
                    const isActive = idx === currentLessonIdx;
                    const isDone = completedLessons.has(lesson.id);
                    const showStepper =
                      isActive || searchQuery.trim().length > 0;

                    return (
                      <div key={lesson.id} className="lesson-group-item">
                        <div
                          onClick={() => selectLesson(idx)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              selectLesson(idx);
                            }
                          }}
                          className={`lesson-nav-item w-full text-left relative rounded-xl p-2.5 transition-all duration-150 cursor-pointer ${
                            isActive
                              ? "bg-white border border-borderWarm shadow-card-subtle"
                              : "border border-transparent hover:bg-stoneHover/75"
                          }`}
                        >
                          <span
                            className={`${
                              isActive ? "opacity-100" : "opacity-0"
                            } absolute left-0 top-2.5 bottom-2.5 w-1 bg-navy rounded-r-full transition-opacity`}
                          />
                          <div className="flex items-start gap-2.5">
                            {lesson.id === 0 ? (
                              <div className="mt-0.5 text-navy shrink-0">
                                <svg
                                  className="w-3.5 h-3.5"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                                  />
                                </svg>
                              </div>
                            ) : (
                              <span
                                className={`mt-0.5 w-5 h-5 rounded-full border text-[10px] font-semibold flex items-center justify-center shrink-0 transition-colors ${
                                  isActive
                                    ? "bg-navy text-white border-navy"
                                    : isDone
                                    ? "bg-navy/10 text-navy border-navy/30"
                                    : "bg-alabaster text-muted border-borderWarm"
                                }`}
                              >
                                {isDone && !isActive ? "✓" : lesson.code}
                              </span>
                            )}
                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-[12.5px] ${
                                  isActive
                                    ? "font-semibold text-ink"
                                    : "font-medium text-ink/90"
                                } leading-snug`}
                              >
                                {lesson.title}
                              </p>
                              <span className="inline-block text-[10.5px] text-muted mt-0.5">
                                {lesson.duration_label} ·{" "}
                                {formatDurationBadge(lesson.summary_duration)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {showStepper && (
                          <div className="relative ml-4 pl-4 pt-2 pb-1 space-y-1.5">
                            <span
                              className="absolute left-[4.5px] top-0 bottom-2.5 w-[1.5px] bg-borderWarm"
                              aria-hidden="true"
                            />
                            {lesson.inner_steps.map((stepTitle, sIdx) => {
                              const isStepActive =
                                isActive && activeInnerStepIdx === sIdx;
                              const isStepPassed =
                                isActive && sIdx < activeInnerStepIdx;
                              return (
                                <button
                                  key={sIdx}
                                  type="button"
                                  onClick={() => jumpToInnerStep(idx, sIdx)}
                                  className="w-full text-left group relative flex items-center gap-2.5 py-1 px-1.5 rounded-lg hover:bg-stoneHover/75 transition-colors"
                                >
                                  <span
                                    className={`absolute -left-[15px] w-2.5 h-2.5 rounded-full transition-all flex items-center justify-center ${
                                      isStepActive
                                        ? "bg-royal ring-[3px] ring-royal/20 scale-110"
                                        : isStepPassed
                                        ? "bg-navy border border-navy"
                                        : "bg-stone border-[1.5px] border-muted/50 group-hover:border-navy"
                                    }`}
                                  />
                                  <span
                                    className={`text-[11.5px] leading-snug truncate transition-colors ${
                                      isStepActive
                                        ? "font-semibold text-navy"
                                        : isStepPassed
                                        ? "font-medium text-ink/80"
                                        : "text-muted group-hover:text-ink"
                                    }`}
                                  >
                                    {stepTitle}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </nav>

        {/* Bottom Pinned Profile Footer */}
        <div className="px-3.5 py-2.5 border-t border-borderWarm bg-stone/95 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-full bg-navy text-alabaster text-[11px] font-semibold flex items-center justify-center shrink-0">
              {preferences.initials}
            </div>
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-ink truncate leading-tight">
                {preferences.full_name}
              </p>
              <p className="text-[10px] text-muted truncate">
                {preferences.plan_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setAccountModalOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-alabaster hover:bg-white text-ink border border-borderWarm transition-colors"
            >
              <svg
                className="w-3 h-3 text-muted"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              <span>Account</span>
            </button>

            <button
              onClick={() => showToast("Signed out of session")}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-lg bg-alabaster hover:bg-white text-muted hover:text-ink border border-borderWarm transition-colors"
            >
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* =====================================================================
          MAIN CONTENT SHELL
      ====================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 bg-alabaster relative h-screen">
        {/* Sticky Top Utility Bar */}
        <header className="h-12 shrink-0 border-b border-borderWarm/80 bg-alabaster/90 backdrop-blur-md px-5 sm:px-8 lg:px-10 flex items-center justify-between z-20 relative">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-muted hover:text-ink hover:bg-stone transition-colors"
              aria-label="Open course menu"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>

            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                selectLesson(0);
                showToast("Returning to course overview...");
              }}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted hover:text-ink transition-colors group"
            >
              <svg
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              <span>Back to course overview</span>
            </a>

            <span className="hidden sm:inline-block text-borderWarm">|</span>
            <span className="hidden sm:inline-block text-[11.5px] font-medium text-muted tabular-nums">
              Step {currentLessonIdx + 1} of {lessons.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Segmented Typography Size Control */}
            <div
              className="hidden sm:inline-flex items-center p-0.5 rounded-lg bg-stone border border-borderWarm"
              role="group"
              aria-label="Text size"
            >
              {[
                { idx: 0, label: "A-", title: "Small text" },
                { idx: 1, label: "A", title: "Medium text" },
                { idx: 2, label: "A+", title: "Large text" },
              ].map(({ idx, label, title }) => {
                const active = preferences.font_scale === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSetFontScale(idx)}
                    title={title}
                    className={`px-1.5 py-0.5 rounded-md text-[10.5px] transition-all ${
                      active
                        ? "bg-white text-ink font-semibold shadow-2xs"
                        : "font-medium text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Focus Mode Toggle */}
            <button
              onClick={() => setFocusMode((f) => !f)}
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium border transition-all ${
                focusMode
                  ? "bg-navy text-white border-navy"
                  : "text-muted hover:text-ink bg-stone/75 hover:bg-stone border-borderWarm"
              }`}
            >
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                />
              </svg>
              <span>{focusMode ? "Outline" : "Focus"}</span>
            </button>
          </div>

          {/* Ultra-thin Reading Progress Hairline */}
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-transparent">
            <div
              className="h-full bg-navy transition-all duration-150"
              style={{ width: `${scrollProgress}%` }}
            />
          </div>
        </header>

        {/* ===================================================================
            EDITORIAL READING CANVAS
        ==================================================================== */}
        <main
          ref={readingCanvasRef}
          onScroll={handleReadingScroll}
          className="flex-1 overflow-y-auto px-6 sm:px-10 py-8 pb-28 scroll-smooth"
        >
          <article className="max-w-[660px] mx-auto transition-all duration-300">
            <header className="pb-6 mb-7 border-b border-borderWarm">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold uppercase tracking-[0.07em] bg-stone text-navy border border-borderWarm">
                  {currentLesson.tag}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-medium text-muted bg-alabaster border border-borderWarm">
                  <svg
                    className="w-3 h-3 text-royal"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                    />
                  </svg>
                  <span>
                    Audio Synced · {formatDurationBadge(activeDuration)}
                  </span>
                </span>
              </div>

              <h1 className="font-sans text-2xl sm:text-[32px] font-bold tracking-[-0.025em] text-ink leading-[1.18]">
                {currentLesson.title}
              </h1>

              <p className="font-serif text-[17.5px] sm:text-[18.5px] text-muted leading-[1.52] mt-2.5">
                {currentLesson.subtitle}
              </p>
            </header>

            {/* Dynamic Editorial Body Content */}
            <div
              className={`font-serif ${
                FONT_SCALES[preferences.font_scale]?.className ??
                FONT_SCALES[1].className
              } text-ink/95`}
            >
              {currentLesson.blocks.map((block, i) => {
                const { start, end } = getBlockTiming(block);
                const isSyncActive =
                  preferences.highlight_sync &&
                  (isPlaying || currentTime > 0) &&
                  currentTime >= start * scale &&
                  currentTime < end * scale;

                if (block.type === "heading") {
                  return (
                    <h2
                      key={i}
                      onClick={() => seekToBlock(start, i)}
                      title="Click to read aloud from here"
                      className={`sync-block cursor-pointer font-sans text-[21px] sm:text-[23px] font-bold tracking-[-0.02em] text-ink pt-1.5 pb-0.5 -mx-2.5 px-2.5 ${
                        isSyncActive ? "sync-active" : ""
                      }`}
                    >
                      {block.text}
                    </h2>
                  );
                }

                if (block.type === "quote") {
                  return (
                    <blockquote
                      key={i}
                      onClick={() => seekToBlock(start, i)}
                      title="Click to read aloud from here"
                      className={`sync-block cursor-pointer my-5 pl-5 py-1.5 border-l-[3px] border-navy ${
                        isSyncActive ? "sync-active" : ""
                      }`}
                    >
                      <p className="font-serif italic text-[18.5px] sm:text-[19.5px] leading-[1.6] text-ink">
                        {block.text}
                      </p>
                      {block.speaker && (
                        <footer className="mt-2 font-sans text-[11.5px] font-medium tracking-[0.02em] text-muted not-italic">
                          — {block.speaker}
                        </footer>
                      )}
                    </blockquote>
                  );
                }

                return (
                  <p
                    key={i}
                    onClick={() => seekToBlock(start, i)}
                    title="Click to read aloud from here"
                    className={`sync-block cursor-pointer -mx-2.5 px-2.5 py-0.5 ${
                      isSyncActive ? "sync-active" : ""
                    }`}
                  >
                    {block.text}
                  </p>
                );
              })}
            </div>

            {/* Key Takeaway Callout Card */}
            <aside className="mt-8 bg-stone/75 border border-borderWarm rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-navy" />
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-navy">
                  Key Takeaway
                </span>
              </div>
              <p className="font-serif text-[16px] leading-[1.6] text-ink/90">
                {currentLesson.takeaway}
              </p>
            </aside>

            {/* End of Lesson Footer Navigation */}
            <footer className="mt-8 pt-5 border-t border-borderWarm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <button
                onClick={handleToggleComplete}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold text-ink border transition-all ${
                  isCurrentDone
                    ? "bg-alabaster border-navy/30 hover:bg-stone"
                    : "bg-stone hover:bg-stoneHover border-borderWarm"
                }`}
              >
                <svg
                  className="w-3.5 h-3.5 text-navy"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span>
                  {isCurrentDone ? "Completed" : "Mark lesson complete"}
                </span>
              </button>

              <button
                onClick={handleNextLesson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold bg-navy hover:bg-navyLight text-white shadow-xs transition-all"
              >
                <span>
                  {currentLessonIdx === lessons.length - 1
                    ? `Restart: ${lessons[0].title}`
                    : `Next: ${lessons[nextIdx].title}`}
                </span>
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                  />
                </svg>
              </button>
            </footer>
          </article>
        </main>

        {/* ===================================================================
            FLOATING GLASSMORPHIC AUDIO PLAYER DOCK
        ==================================================================== */}
        <div
          className={`pointer-events-none fixed bottom-3.5 left-0 right-0 z-30 px-4 sm:px-8 transition-all duration-300 ${
            focusMode ? "" : "lg:left-[280px]"
          }`}
        >
          <div className="pointer-events-auto max-w-[740px] mx-auto bg-alabaster/48 backdrop-blur-3xl backdrop-saturate-150 border border-white/70 ring-1 ring-borderWarm/80 rounded-2xl shadow-dock px-4 py-2.5 relative overflow-visible before:pointer-events-none before:absolute before:inset-x-3 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/90 before:to-transparent">
            {/* Scrubber Timeline */}
            <div className="flex items-center gap-3 mb-2">
              <span className="text-[11px] font-medium tabular-nums text-muted w-8 text-right">
                {formatClock(currentTime)}
              </span>

              <div className="relative flex-1 flex items-center">
                <input
                  type="range"
                  min={0}
                  max={activeDuration}
                  value={currentTime}
                  step={0.1}
                  onChange={(e) => setCurrentTime(parseFloat(e.target.value))}
                  aria-label="Audio playback progress"
                  className="audio-scrubber w-full"
                  style={{
                    background: `linear-gradient(to right, #0A2540 0%, #0A2540 ${scrubberPct}%, #DDD9D0 ${scrubberPct}%, #DDD9D0 100%)`,
                    height: "4px",
                    borderRadius: "9999px",
                  }}
                />
              </div>

              <span className="text-[11px] font-medium tabular-nums text-muted w-11">
                ≈ {formatClock(activeDuration)}
              </span>
            </div>

            {/* Bottom Row */}
            <div className="flex items-center justify-between gap-2">
              {/* Left: Summary | Full Segmented Control */}
              <div className="flex items-center gap-2.5">
                <div
                  className="inline-flex p-0.5 rounded-xl bg-stone border border-borderWarm"
                  role="group"
                  aria-label="Audio Mode"
                >
                  <button
                    onClick={() => handleSetAudioMode("summary")}
                    className={`px-2.5 py-1 rounded-[9px] text-[11.5px] font-semibold transition-all ${
                      audioMode === "summary"
                        ? "bg-navy text-white shadow-2xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Summary
                  </button>
                  <button
                    onClick={() => handleSetAudioMode("full")}
                    className={`px-2.5 py-1 rounded-[9px] text-[11.5px] font-semibold transition-all ${
                      audioMode === "full"
                        ? "bg-navy text-white shadow-2xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Full
                  </button>
                </div>
                <div className="hidden sm:block">
                  <span className="block text-[11px] font-medium text-ink/80 leading-none">
                    Mentor &amp; Story
                  </span>
                  <span className="block text-[10px] text-muted mt-0.5">
                    {audioMode === "summary"
                      ? "Key takeaways"
                      : "Full narration"}{" "}
                    · {formatDurationBadge(activeDuration)}
                  </span>
                </div>
              </div>

              {/* Center: Transport Controls */}
              <div className="flex items-center gap-1.5 sm:gap-3">
                <button
                  onClick={() =>
                    setCurrentTime((t) => Math.max(0, t - 15))
                  }
                  title="Rewind 15 seconds"
                  className="p-1.5 rounded-xl text-muted hover:text-ink hover:bg-stone transition-colors relative"
                  aria-label="Rewind 15 seconds"
                >
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 3v5h5"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-[7.5px] font-bold pt-0.5">
                    15
                  </span>
                </button>

                <button
                  onClick={handleTogglePlay}
                  title="Play or Pause"
                  className="w-9 h-9 rounded-xl bg-navy hover:bg-navyLight active:scale-95 text-white flex items-center justify-center shadow-xs transition-all"
                  aria-label={isPlaying ? "Pause audio" : "Play audio"}
                >
                  {isPlaying ? (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      viewBox="0 0 24 24"
                    >
                      <line
                        x1="8"
                        y1="5"
                        x2="8"
                        y2="19"
                        strokeLinecap="round"
                      />
                      <line
                        x1="16"
                        y1="5"
                        x2="16"
                        y2="19"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-4 h-4 ml-0.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      viewBox="0 0 24 24"
                    >
                      <polygon
                        points="6 4 20 12 6 20 6 4"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>

                <button
                  onClick={() =>
                    setCurrentTime((t) => Math.min(activeDuration, t + 15))
                  }
                  title="Forward 15 seconds"
                  className="p-1.5 rounded-xl text-muted hover:text-ink hover:bg-stone transition-colors relative"
                  aria-label="Forward 15 seconds"
                >
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 3v5h-5"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-[7.5px] font-bold pt-0.5">
                    15
                  </span>
                </button>
              </div>

              {/* Right: Stop/Reset & Speed/Settings Gear */}
              <div className="flex items-center gap-1 sm:gap-1.5 relative">
                <button
                  onClick={() => {
                    stopSpeech();
                    setIsPlaying(false);
                    setCurrentTime(0);
                  }}
                  title="Stop and reset audio"
                  className="p-1.5 rounded-xl text-muted hover:text-ink hover:bg-stone transition-colors"
                  aria-label="Stop audio"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <rect x="5" y="5" width="14" height="14" rx="2" />
                  </svg>
                </button>

                <button
                  onClick={handleCycleSpeed}
                  title="Playback speed"
                  className="hidden md:inline-flex px-2 py-0.5 rounded-lg text-[10.5px] font-semibold text-muted hover:text-ink bg-stone/85 hover:bg-stone border border-borderWarm transition-colors"
                >
                  {preferences.playback_rate}x
                </button>

                <button
                  ref={gearBtnRef}
                  onClick={() => setSettingsOpen((o) => !o)}
                  title="Audio settings"
                  className="p-1.5 rounded-xl text-muted hover:text-ink hover:bg-stone transition-colors"
                  aria-label="Audio settings"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </button>

                {settingsOpen && (
                  <div
                    ref={settingsRef}
                    className="absolute bottom-12 right-0 w-52 bg-alabaster border border-borderWarm rounded-xl shadow-popover p-3.5 z-50 text-left"
                  >
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted mb-2">
                      Playback Speed
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 mb-3">
                      {PLAYBACK_RATES.map((rate) => {
                        const active = preferences.playback_rate === rate;
                        return (
                          <button
                            key={rate}
                            onClick={() => handleSetPlaybackRate(rate)}
                            className={`py-1 rounded-lg text-xs transition-colors ${
                              active
                                ? "font-semibold bg-navy text-white"
                                : "font-medium bg-stone text-muted hover:text-ink"
                            }`}
                          >
                            {rate}x
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-2.5 border-t border-borderWarm flex items-center justify-between">
                      <span className="text-xs font-medium text-ink">
                        Auto-highlight sync
                      </span>
                      <button
                        onClick={handleToggleHighlightSync}
                        aria-pressed={preferences.highlight_sync}
                        className={`w-8 h-4.5 rounded-full relative transition-colors p-0.5 ${
                          preferences.highlight_sync
                            ? "bg-navy"
                            : "bg-borderWarm"
                        }`}
                      >
                        <span
                          className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                            preferences.highlight_sync
                              ? "translate-x-3.5"
                              : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Non-Blocking Toast Notification */}
      <div
        className={`fixed top-14 right-5 z-50 pointer-events-none transition-all duration-200 bg-navy text-alabaster text-xs font-medium px-3 py-2 rounded-xl shadow-popover flex items-center gap-2 ${
          toastMessage
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-1"
        }`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-royal" />
        <span>{toastMessage || ""}</span>
      </div>

      {/* Clean Account Modal */}
      {accountModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setAccountModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-alabaster border border-borderWarm rounded-2xl shadow-popover max-w-sm w-full p-5">
            <div className="flex items-center justify-between pb-3 border-b border-borderWarm">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-navy text-alabaster text-xs font-semibold flex items-center justify-center">
                  {preferences.initials}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    {preferences.full_name}
                  </h3>
                  <p className="text-[11px] text-muted">
                    harsha.royal@companyk.design · {preferences.plan_name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAccountModalOpen(false)}
                className="p-1 rounded-lg text-muted hover:text-ink hover:bg-stone"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="py-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-muted">Cohort Track</span>
                <span className="font-medium text-ink">
                  {course?.title || "Business Design"} Foundations
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-muted">Completed Lessons</span>
                <span className="font-semibold text-navy">
                  {completedLessons.size} / {lessons.length}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-muted">Audio Narration</span>
                <span className="font-medium text-ink">
                  Mentor &amp; Story Enabled
                </span>
              </div>
            </div>
            <div className="pt-3 border-t border-borderWarm flex justify-end gap-2">
              <button
                onClick={() => setAccountModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-navy text-white hover:bg-navyLight transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
