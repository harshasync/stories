import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchCourse,
  fetchLessons,
  fetchPreferences,
  fetchProgress,
  unlockCategories,
  updatePreferences,
  updateProgress,
} from "./api";
import { SRH_IPL_ARTICLE_LESSONS } from "./srhArticle";
import type { Course, Lesson, LessonBlock, UserPreferences } from "./types";

const USER_ID = "harsha-royal";

const FONT_SCALES = [
  { label: "S", className: "text-[16.5px] leading-[1.64] space-y-4" },
  { label: "M", className: "text-[18px] leading-[1.68] space-y-5" },
  { label: "L", className: "text-[19.5px] leading-[1.74] space-y-6" },
];

const PLAYBACK_RATES = [1, 1.25, 1.5];

const CATEGORY_MAP: Record<
  string,
  "Technology" | "Cricket" | "History" | "Personal"
> = {
  technology: "Technology",
  cricket: "Cricket",
  history: "History",
  personal: "Personal",
};

const LOCAL_ARTICLE_CATEGORIES: Record<
  string,
  "Technology" | "Cricket" | "History" | "Personal"
> = {
  "srh-ipl-2026-2027": "Cricket",
  "who-next-australia-cricket": "Cricket",
  "gitanjali-tagore": "History",
  default: "History",
};

function isLocalCricketArticle(slug: string | null | undefined): boolean {
  return slug === "srh-ipl-2026-2027" || slug === "who-next-australia-cricket";
}

function getInitialRouteFromUrl(): {
  lockedCategory: "Technology" | "Cricket" | "History" | "Personal" | null;
  articleSlug: string | null;
} {
  const envCat = (import.meta.env.VITE_CATEGORY as string | undefined)
    ?.trim()
    .toLowerCase();
  let lockedCategory: "Technology" | "Cricket" | "History" | "Personal" | null =
    envCat && CATEGORY_MAP[envCat] ? CATEGORY_MAP[envCat] : null;

  if (typeof window === "undefined") {
    return { lockedCategory, articleSlug: null };
  }

  const params = new URLSearchParams(window.location.search);
  const qCat = params.get("category")?.trim().toLowerCase();
  if (!lockedCategory && qCat && CATEGORY_MAP[qCat]) {
    lockedCategory = CATEGORY_MAP[qCat];
  }

  const segments = window.location.pathname
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .filter(Boolean);
  const firstSeg = segments[0]?.toLowerCase();
  if (!lockedCategory && firstSeg && CATEGORY_MAP[firstSeg]) {
    lockedCategory = CATEGORY_MAP[firstSeg];
  }

  let articleSlug = params.get("article")?.trim() || null;
  if (!articleSlug && segments.length >= 2) {
    articleSlug = decodeURIComponent(segments[1]);
  } else if (
    !articleSlug &&
    segments.length === 1 &&
    firstSeg &&
    !CATEGORY_MAP[firstSeg]
  ) {
    articleSlug = decodeURIComponent(segments[0]);
  }

  if (!lockedCategory && isLocalCricketArticle(articleSlug)) {
    lockedCategory = "Cricket";
  }

  return { lockedCategory, articleSlug };
}

const VOICE_OPTIONS = [
  { id: "en-IN-NeerjaNeural", label: "Neerja (India · F)" },
  { id: "en-IN-PrabhatNeural", label: "Prabhat (India · M)" },
  { id: "en-US-JennyNeural", label: "Jenny (US · F)" },
  { id: "en-GB-SoniaNeural", label: "Sonia (UK · F)" },
];

const CRICKET_ARTICLE_LESSONS: Lesson[] = [
  {
    id: 101,
    code: "01",
    module_group: "CRICKET · INVALID CRICKET",
    tag: "Part 1 of 4 · 2 min read",
    title: "From Chappell & Lillee to Allan Border",
    subtitle: "How Australia rebuilt after losing its 1980s icons.",
    duration_label: "2 min read",
    summary_duration: 60,
    full_duration: 90,
    inner_steps: [
      "The end of Chappell, Lillee & Marsh",
      "Allan Border's refusal to stay down",
      "1987 World Cup & 1989 Ashes",
    ],
    takeaway: "Australia could lose its heroes and still find another way.",
    blocks: [
      {
        type: "heading",
        text: "From Chappell & Lillee to Allan Border",
        startSec: 0,
        endSec: 15,
      },
      {
        type: "paragraph",
        text: "Every Australian cricket generation has a moment when you realise it is ending. Sometimes you see it coming. Sometimes you don’t.",
        startSec: 0,
        endSec: 15,
      },
      {
        type: "paragraph",
        text: "There was a time when Greg Chappell, Dennis Lillee and Rod Marsh seemed like they would be part of Australian cricket forever. Then, almost together, they walked away. Australia suddenly looked ordinary. The West Indies were still miles ahead, the dressing room had lost some of its biggest personalities, and the country was searching for an identity. Between 1984 and 1987, Australia won only four of 33 Tests. For a country used to expecting victory, it was a painful fall.",
        startSec: 15,
        endSec: 38,
      },
      {
        type: "paragraph",
        text: "Then Allan Border happened. Border didn’t arrive as some magical replacement for Chappell. He simply refused to let Australia stay down. Around him came David Boon, Geoff Marsh, Dean Jones, Craig McDermott and a young Steve Waugh. Then, almost before anyone had time to notice, Australia were world champions. The 1987 World Cup was not just Australia’s first World Cup triumph. It was proof that the rebuilding had worked. Two years later came the Ashes in England, and Border’s Australia won 4–0. That was the first real clue about what Australian cricket would become. Australia could lose its heroes and still find another way. And the next generation was already watching.",
        startSec: 38,
        endSec: 60,
      },
    ],
  },
  {
    id: 102,
    code: "02",
    module_group: "CRICKET · INVALID CRICKET",
    tag: "Part 2 of 4 · 2 min read",
    title: "The 1995 West Indies & 1999 World Cup",
    subtitle: "Developing a habit of surviving moments when it had no right to survive.",
    duration_label: "2 min read",
    summary_duration: 60,
    full_duration: 90,
    inner_steps: [
      "Warne, McGrath & the early 1990s",
      "Breaking the West Indies in 1995",
      "The 1999 World Cup semi-final",
    ],
    takeaway: "That team didn't just win matches—it developed a habit of surviving.",
    blocks: [
      {
        type: "heading",
        text: "The 1995 West Indies & 1999 World Cup",
        startSec: 0,
        endSec: 20,
      },
      {
        type: "paragraph",
        text: "Mark Taylor inherited the captaincy. Steve Waugh grew into his role. Mark Waugh arrived. Shane Warne appeared with that impossible leg-break. Glenn McGrath started bowling that relentless line and length. By the early 1990s, the team that had once been searching for answers was beginning to look frightening again.",
        startSec: 0,
        endSec: 20,
      },
      {
        type: "paragraph",
        text: "Then came the 1995 West Indies tour. Australia had not won a Test series in the Caribbean since 1975–76. They were 1–0 down and staring at another failure when Steve Waugh’s team fought back in Jamaica. Glenn McGrath bowled one of the great spells of the series, Shane Warne played his part, and Australia finally broke the West Indies’ grip. It was more than a series victory. It felt like a declaration that Australian cricket was back.",
        startSec: 20,
        endSec: 40,
      },
      {
        type: "paragraph",
        text: "Four years later came the 1999 World Cup. And that tournament tells you almost everything about that generation. Australia were on the verge of elimination. They had lost to New Zealand and were in serious trouble. Then came the Super Sixes. Then South Africa. Then that unforgettable semi-final. Steve Waugh’s famous conversation with Herschelle Gibbs. Lance Klusener smashing Australia around the park. Allan Donald running between the wickets. A tie sending Australia into the final. A few days later, Steve Waugh was lifting the World Cup. That team didn’t just win matches. It developed a habit of surviving moments when it had no right to survive. That became the personality of Australian cricket.",
        startSec: 40,
        endSec: 60,
      },
    ],
  },
  {
    id: 103,
    code: "03",
    module_group: "CRICKET · INVALID CRICKET",
    tag: "Part 3 of 4 · 3 min read",
    title: "Ponting's Empire to Steve Smith",
    subtitle: "From 2003–2007 dominance to the 2018–2023 resurgence.",
    duration_label: "3 min read",
    summary_duration: 120,
    full_duration: 180,
    inner_steps: [
      "Ponting's dominant era",
      "The 2010–11 Ashes & Steve Smith's rise",
      "2015 World Cup, 2019 Ashes & 2023",
    ],
    takeaway: "Another Australian team had done what Australian teams seem to do when everybody starts doubting them: they found a way.",
    blocks: [
      {
        type: "heading",
        text: "Ponting's Empire to Steve Smith",
        startSec: 0,
        endSec: 20,
      },
      {
        type: "paragraph",
        text: "Then came the Ashes. The 2001 series against England was another step in the transformation. Australia were no longer simply trying to compete with England. They were setting the terms. Warne, McGrath, Gillespie, Hayden, Ponting and Steve Waugh were now part of a side that expected to win everywhere. And when Ponting eventually inherited the captaincy, the expectation became something else entirely. Ponting’s Australia didn’t just want to win. They wanted to dominate.",
        startSec: 0,
        endSec: 20,
      },
      {
        type: "paragraph",
        text: "The 2003 World Cup made that clear. The 2007 World Cup made it almost absurd. Australia went through that tournament unbeaten and finished with another World Cup. Between the two, there were Ashes victories, Test series wins, individual performances that became part of cricket folklore and a bowling attack that seemed to have an answer for every kind of batsman. McGrath had the new ball. Warne had the impossible moments. Gilchrist could destroy a match before lunch. Hayden could make fast bowling look harmless. Ponting could turn a good score into an enormous one before the opposition had recovered.",
        startSec: 20,
        endSec: 40,
      },
      {
        type: "paragraph",
        text: "And yet even that generation eventually ran out of road. McGrath retired. Warne retired. Gilchrist retired. Hayden retired. Langer retired. Ponting eventually followed. Suddenly Australia was looking for the next version of itself. Michael Clarke became the bridge. Then came another difficult period. There were talented players, but the aura had disappeared. Australia lost the Ashes in 2010–11. England celebrated in Australia. It was one of those moments that makes you realise a dynasty really has ended.",
        startSec: 40,
        endSec: 60,
      },
      {
        type: "paragraph",
        text: "But Australian cricket had already begun building again. And eventually, Steve Smith emerged. Smith’s story is almost perfect for Australian cricket because he didn’t look like the obvious successor. His technique was unconventional, his movements strange, and there were plenty of people who wondered whether it could really work at Test level. Then he started making runs. And more runs. And suddenly the strange technique wasn’t strange anymore. It was Steve Smith.",
        startSec: 60,
        endSec: 80,
      },
      {
        type: "paragraph",
        text: "The 2013–14 Ashes became one of his early defining moments. Australia had been beaten 3–0 in England earlier that year. Back home, Mitchell Johnson came roaring back, Australia won 5–0 and the old hostility returned to the Ashes. Johnson was terrifying. Smith scored. Ryan Harris fought through pain. Australia looked like Australia again. Then came the 2015 World Cup. Australia were hosting. The pressure was enormous. They reached the final against New Zealand at the MCG. Brendon McCullum was gone early. Grant Elliott fought back. Then Mitchell Starc and James Faulkner closed the door. Australia won the World Cup in front of a home crowd.",
        startSec: 80,
        endSec: 100,
      },
      {
        type: "paragraph",
        text: "And then the game reminded everyone that no dynasty is permanent. The 2018 Cape Town scandal shook Australian cricket. Smith and David Warner were suspended. Cameron Bancroft was suspended. The country was embarrassed. The team lost its captain and vice-captain, and the image of Australian cricket took a beating. Smith came back. And somehow became even more important. The 2019 Ashes in England were supposed to be a test of whether he could return to the player he had been. Instead, Smith produced one of the great Ashes series by an Australian batsman. Headingley gave England one of its greatest victories, but Smith’s 774 runs across the series became the bigger story. Then Australia won the 2021 T20 World Cup. Different format. Different generation. Different captain.",
        startSec: 100,
        endSec: 110,
      },
      {
        type: "paragraph",
        text: "Then came 2023. And this is where the current generation really established its place in Australian history. The World Test Championship final against India. Australia won. Then the Ashes in England. Australia retained them. Then the ODI World Cup in India. Australia started badly, lost their first two matches, and looked nowhere near the team that would eventually lift the trophy. Then they won match after match. The semi-final. The final. India at home. Six wickets down. Travis Head producing one of the great World Cup final innings. Another Australian team had done what Australian teams seem to do when everybody starts doubting them. They found a way.",
        startSec: 110,
        endSec: 120,
      },
    ],
  },
  {
    id: 104,
    code: "04",
    module_group: "CRICKET · INVALID CRICKET",
    tag: "Part 4 of 4 · 3 min read",
    title: "The Next Generation & The Baggy Green",
    subtitle: "The clock is ticking on the current guard—who picks up the pen next?",
    duration_label: "3 min read",
    summary_duration: 120,
    full_duration: 180,
    inner_steps: [
      "The memories that make a generation immortal",
      "Head, Green, Konstas & the young quicks",
      "Leaving standards behind",
    ],
    takeaway: "The great teams leave trophies behind. The greatest teams leave standards behind.",
    blocks: [
      {
        type: "heading",
        text: "The Next Generation & The Baggy Green",
        startSec: 0,
        endSec: 20,
      },
      {
        type: "paragraph",
        text: "That is the part of Australian cricket’s history that cannot be measured simply by batting averages or bowling figures. The trophies matter. The Ashes matter. The World Cups matter. But what people remember are the moments inside them. Border carrying Australia through the 1980s. Waugh refusing to give up in 1999. Warne turning impossible situations into Australian victories. McGrath making world-class batsmen look ordinary. Ponting walking out with that feeling that the match already belonged to Australia. Gilchrist changing what a wicketkeeper could do. Johnson frightening England. Smith batting through chaos. Cummins standing at the MCG with the World Test Championship trophy. Travis Head destroying India in a World Cup final. These are not just highlights. They are the memories that make a generation feel immortal.",
        startSec: 0,
        endSec: 25,
      },
      {
        type: "paragraph",
        text: "And that is why the current question is so uncomfortable. Because this generation has already given Australia plenty to remember. Smith is still here. Cummins is still here. Starc is still here. Hazlewood is still here. Lyon is still here. Boland, who arrived much later than most of them, has somehow become part of the story too. They are still winning. They are still capable of producing great cricket. Starc recently moved past Rangana Herath to become the most prolific left-arm wicket-taker in Test history. In Darwin, Smith still made 71 while Australia collapsed around him. But you can feel the clock now. And the next generation doesn’t have to replace the memories. They have to create their own.",
        startSec: 25,
        endSec: 45,
      },
      {
        type: "paragraph",
        text: "That is where Travis Head becomes so important. Head will never be Smith, and he shouldn’t try. His cricket is built around a different kind of courage. Smith can make you wait. Head can make you panic. Smith can rebuild an innings from the wreckage. Head can take the wreckage and throw it back at you. Cameron Green offers something else. Cooper Connolly offers another possibility. Sam Konstas is still trying to work out where he fits after being thrown into international cricket early. Oliver Peake is one of the younger names people are beginning to watch. Campbell Kellaway is another player trying to force his way through the domestic system. Some of them will make it. Some won’t. That’s cricket.",
        startSec: 45,
        endSec: 65,
      },
      {
        type: "paragraph",
        text: "The bigger concern may be the fast bowlers. Because Australia has been blessed with an attack that has stayed together far longer than most teams ever manage. Cummins, Starc, Hazlewood, Lyon and Boland have accumulated an enormous amount of experience, and that experience is exactly what makes them so difficult to replace. Glenn McGrath has already called finding Australia’s next generation of quicks one of the country’s biggest challenges. Mahli Beardman and Callum Vidler are among the young names who have emerged from the pathway. But Australian cricket cannot simply point at a few promising names and declare the succession complete. Fast bowlers need overs. They need Shield cricket. They need Australia A tours. They need India. They need England. They need the ugly days as much as the beautiful ones. The next McGrath won’t become McGrath because someone says he has potential. He becomes McGrath because he bowls ten overs when nothing is happening, comes back for another five, and then learns how to take the wicket Australia desperately needs. That takes time. And time is exactly what Australia has less of now.",
        startSec: 65,
        endSec: 85,
      },
      {
        type: "paragraph",
        text: "That is why this transition matters. Not because the current team is finished. It isn’t. Not because Australian cricket has suddenly run out of talent. It hasn’t. It matters because the current generation has set the bar ridiculously high. The next players are not simply walking into a Test team. They are walking into a history. They will wear the same Baggy Green worn by Border, Waugh, Ponting, Warne, McGrath, Gilchrist, Smith and Cummins. They will play Ashes cricket knowing that Australians expect them to win. They will walk into World Cups where anything less than a serious challenge will be considered failure. They will be compared with players whose careers have already become part of Australian sporting folklore. That can crush a young player. Or it can create the next legend. Australia has seen both.",
        startSec: 85,
        endSec: 100,
      },
      {
        type: "paragraph",
        text: "And perhaps that is the most reassuring thing of all. The next generation does not have to be better than the previous one. They simply have to become themselves. Border wasn’t Chappell. Waugh wasn’t Border. Ponting wasn’t Waugh. Clarke wasn’t Ponting. Smith wasn’t Clarke. Cummins isn’t Ponting. The next captain won’t be Cummins. The next great batsman won’t be Smith. The next great fast bowler won’t be McGrath. And maybe that is exactly how it should be. For forty years, Australian cricket has survived because every generation eventually stopped trying to live in the shadow of the one before it. The 1980s generation rebuilt after the great collapse. The 1990s generation turned rebuilding into dominance. The Ponting generation turned dominance into an empire. The Clarke and Smith generation rebuilt after another collapse. The Cummins generation won a World Test Championship, retained the Ashes and won another World Cup. Now another generation is standing somewhere behind them. They are not ready yet. Maybe some never will be. But somebody will. And one day, probably sooner than Australian cricket would like, Smith will walk away for the final time. Starc will bowl his final spell. Hazlewood will leave the field. Cummins will hand the captaincy to someone else. Lyon will turn the ball one final time. There will be a moment when the old guard looks across the dressing room and sees the players they once were. Young. Nervous. Hungry. Waiting. That is when the next Australian story begins. Not when the last legend leaves. Before that. While he is still there. Because that has always been the Australian way.",
        startSec: 100,
        endSec: 112,
      },
      {
        type: "quote",
        text: "“The great teams leave trophies behind. The greatest teams leave standards behind. The throne isn’t empty. Not yet. But Australia has started looking towards it.”",
        speaker: "Invalid Cricket · Oct 21, 2026",
        startSec: 112,
        endSec: 120,
      },
    ],
  },
];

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
  const initialRoute = useMemo(() => getInitialRouteFromUrl(), []);
  const initialArticleParam = initialRoute.articleSlug;
  const lockedCategory = initialRoute.lockedCategory;

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(
    () => !(lockedCategory === "Cricket" || isLocalCricketArticle(initialArticleParam))
  );
  const [error, setError] = useState<string | null>(null);

  const [currentLessonIdx, setCurrentLessonIdx] = useState(0);
  const [activeArticleId, setActiveArticleId] = useState<string>(
    () => initialArticleParam || "default"
  );
  const [viewMode, setViewMode] = useState<"dashboard" | "reader">(() =>
    initialArticleParam ? "reader" : "dashboard"
  );
  const [activeInnerStepIdx, setActiveInnerStepIdx] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<Set<number>>(new Set());

  const [searchQuery, setSearchQuery] = useState("");
  const [librarySearch, setLibrarySearch] = useState("");
  const [libraryFilter, setLibraryFilter] = useState<
    "all" | "Technology" | "Cricket" | "History" | "Personal"
  >(() => lockedCategory ?? "Cricket");
  const [unlockedCategories, setUnlockedCategories] = useState(false);
  const [unlockModalTarget, setUnlockModalTarget] = useState<
    "Technology" | "History" | "Personal" | null
  >(null);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [logoMenuOpen, setLogoMenuOpen] = useState(false);
  const [openingBook, setOpeningBook] = useState<{
    title: string;
    author: string;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioMode, setAudioMode] = useState<"summary" | "full">("summary");
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedVoice, setSelectedVoice] = useState("en-IN-PrabhatNeural");
  const [pendingVoice, setPendingVoice] = useState("en-IN-PrabhatNeural");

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
  const currentBlockIdxRef = useRef(0);
  const preloadedAudioMapRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2400);
  }, []);

  // Initial load from FastAPI + Supabase
  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      if (lockedCategory === "Cricket" || isLocalCricketArticle(initialArticleParam)) {
        setLoading(false);
        try {
          const [progressData, prefsData] = await Promise.all([
            fetchProgress(USER_ID),
            fetchPreferences(USER_ID),
          ]);
          if (cancelled) return;
          setCompletedLessons(new Set(progressData.completed_ids));
          setPreferences(prefsData);
        } catch {
          // Local Cricket articles render cleanly without blocking on backend cold starts
        }
        return;
      }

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
  }, [lockedCategory, initialArticleParam]);

  // Sync browser Back/Forward navigation with URL slug
  useEffect(() => {
    const handlePopState = () => {
      const next = getInitialRouteFromUrl();
      stopSpeech();
      setIsPlaying(false);
      if (next.articleSlug) {
        setActiveArticleId(next.articleSlug);
        setCurrentLessonIdx(0);
        setViewMode("reader");
      } else {
        setViewMode("dashboard");
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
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

  const activeLessons = useMemo(
    () =>
      activeArticleId === "who-next-australia-cricket"
        ? CRICKET_ARTICLE_LESSONS
        : activeArticleId === "srh-ipl-2026-2027"
        ? SRH_IPL_ARTICLE_LESSONS
        : lessons,
    [activeArticleId, lessons]
  );

  const currentLesson = activeLessons[currentLessonIdx] ?? null;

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
      )}&voice=${encodeURIComponent(selectedVoice)}&rate=${preferences.playback_rate}`;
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
    [preferences.playback_rate, selectedVoice, showToast]
  );

  const speakFromBlock = useCallback(
    (startBlockIdx: number, voiceOverride?: string, resumeOffsetSec = 0) => {
      if (!currentLesson) return;
      const activeVoice = voiceOverride || selectedVoice;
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
        currentBlockIdxRef.current = idx;
        const { start } = getBlockTiming(block);
        setCurrentTime(Math.min(activeDuration, start * scaleFactor));

        const url = `${apiBase}/api/tts?text=${encodeURIComponent(
          block.text.slice(0, 3900)
        )}&voice=${encodeURIComponent(activeVoice)}&rate=${preferences.playback_rate}`;
        const cachedAudio = preloadedAudioMapRef.current.get(url);
        const audio = cachedAudio || new Audio(url);
        if (cachedAudio) {
          cachedAudio.currentTime = 0;
        }
        audioElRef.current = audio;

        // Preload next block into cache while current block plays
        if (idx + 1 < blocks.length) {
          const nextUrl = `${apiBase}/api/tts?text=${encodeURIComponent(
            blocks[idx + 1].text.slice(0, 3900)
          )}&voice=${encodeURIComponent(activeVoice)}&rate=${preferences.playback_rate}`;
          if (!preloadedAudioMapRef.current.has(nextUrl)) {
            const preloadAudio = new Audio();
            preloadAudio.preload = "auto";
            preloadAudio.src = nextUrl;
            preloadedAudioMapRef.current.set(nextUrl, preloadAudio);
          }
        }
        if (idx === startBlockIdx && resumeOffsetSec > 0) {
          audio.addEventListener(
            "loadedmetadata",
            () => {
              if (resumeOffsetSec < audio.duration) {
                audio.currentTime = resumeOffsetSec;
              }
            },
            { once: true }
          );
        }

        // Preload next block while current block plays to eliminate gap
        if (idx + 1 < blocks.length) {
          const nextUrl = `${apiBase}/api/tts?text=${encodeURIComponent(
            blocks[idx + 1].text.slice(0, 3900)
          )}&voice=${encodeURIComponent(activeVoice)}&rate=${preferences.playback_rate}`;
          const preloadAudio = new Audio();
          preloadAudio.preload = "auto";
          preloadAudio.src = nextUrl;
        }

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
    [currentLesson, activeDuration, preferences.playback_rate, selectedVoice]
  );

  // Cancel speech on unmount
  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  // Preload first block audio as soon as an article/chapter opens
  useEffect(() => {
    if (viewMode !== "reader" || !currentLesson || currentLesson.blocks.length === 0) {
      return;
    }
    const apiBase =
      (import.meta.env.VITE_API_URL as string | undefined)?.replace(
        /\/$/,
        ""
      ) || "http://127.0.0.1:5000";
    const url = `${apiBase}/api/tts?text=${encodeURIComponent(
      currentLesson.blocks[0].text.slice(0, 3900)
    )}&voice=${encodeURIComponent(selectedVoice)}&rate=${preferences.playback_rate}`;
    if (!preloadedAudioMapRef.current.has(url)) {
      const preload = new Audio();
      preload.preload = "auto";
      preload.src = url;
      preloadedAudioMapRef.current.set(url, preload);
    }
  }, [viewMode, currentLesson, selectedVoice, preferences.playback_rate]);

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

  // Keep active stepper dot visible in left sidebar when scrolling
  useEffect(() => {
    const activeStepEl = document.querySelector("[data-active-step='true']");
    if (activeStepEl) {
      activeStepEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeInnerStepIdx]);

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
    if (!q) return activeLessons;
    return activeLessons.filter(
      (lesson) =>
        lesson.title.toLowerCase().includes(q) ||
        lesson.subtitle.toLowerCase().includes(q) ||
        lesson.module_group.toLowerCase().includes(q) ||
        lesson.code.toLowerCase().includes(q) ||
        lesson.inner_steps.some((s) => s.toLowerCase().includes(q))
    );
  }, [activeLessons, searchQuery]);

  // Group filtered lessons by module_group
  const groupedLessons = useMemo(() => {
    const groups: { name: string; items: { lesson: Lesson; idx: number }[] }[] =
      [];
    filteredLessons.forEach((lesson) => {
      const idx = activeLessons.findIndex((l) => l.id === lesson.id);
      let g = groups.find((item) => item.name === lesson.module_group);
      if (!g) {
        g = { name: lesson.module_group, items: [] };
        groups.push(g);
      }
      g.items.push({ lesson, idx });
    });
    return groups;
  }, [filteredLessons, activeLessons]);

  const selectLesson = useCallback(
    (idx: number, initialStepIdx = 0) => {
      stopSpeech();
      setCurrentLessonIdx(idx);
      setActiveInnerStepIdx(initialStepIdx);
      setViewMode("reader");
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

  const goToDashboard = useCallback(() => {
    stopSpeech();
    setIsPlaying(false);
    setViewMode("dashboard");
    setMobileSidebarOpen(false);
    if (typeof window !== "undefined") {
      const dashPath = lockedCategory ? `/${lockedCategory.toLowerCase()}` : "/";
      if (window.location.pathname + window.location.search !== dashPath) {
        window.history.pushState({ viewMode: "dashboard" }, "", dashPath);
      }
    }
  }, [stopSpeech, lockedCategory]);

  const openBookWithAnimation = useCallback(
    (title: string, author: string, targetIdx: number, articleId = "default") => {
      setOpeningBook({ title, author });
      if (typeof window !== "undefined") {
        const catSlug = (
          LOCAL_ARTICLE_CATEGORIES[articleId] || "Cricket"
        ).toLowerCase();
        const targetPath = `/${catSlug}/${encodeURIComponent(articleId)}`;
        if (window.location.pathname + window.location.search !== targetPath) {
          window.history.pushState(
            { viewMode: "reader", articleId },
            "",
            targetPath
          );
        }
      }
      window.setTimeout(() => {
        setOpeningBook(null);
        setActiveArticleId(articleId);
        selectLesson(targetIdx);
      }, 700);
    },
    [selectLesson]
  );

  const jumpToInnerStep = (lessonIdx: number, stepIdx: number) => {
    setActiveInnerStepIdx(stepIdx);
    if (currentLessonIdx !== lessonIdx) {
      selectLesson(lessonIdx, stepIdx);
      return;
    }
    window.setTimeout(() => {
      const blocks = document.querySelectorAll(".sync-block");
      if (blocks.length === 0) return;
      const headingIndices = activeLessons[lessonIdx]?.blocks
        .map((b, idx) => (b.type === "heading" ? idx : -1))
        .filter((idx) => idx !== -1) ?? [];
      const targetIdx =
        headingIndices[stepIdx] ??
        Math.min(
          blocks.length - 1,
          Math.floor(
            (stepIdx / Math.max(1, activeLessons[lessonIdx]?.inner_steps.length || 1)) *
              blocks.length
          )
        );
      const target = blocks[targetIdx];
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
    if (!currentLesson || activeLessons.length === 0) return;
    if (!completedLessons.has(currentLesson.id)) {
      setCompletedLessons((prev) => new Set(prev).add(currentLesson.id));
      updateProgress(USER_ID, currentLesson.id, { completed: true }).catch(
        () => {}
      );
    }
    const nextIdx = (currentLessonIdx + 1) % activeLessons.length;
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

    if (!isPlaying && currentLesson) {
      const headingIndices = currentLesson.blocks
        .map((b, idx) => (b.type === "heading" ? idx : -1))
        .filter((idx) => idx !== -1);
      if (headingIndices.length > 0) {
        const containerTop = el.getBoundingClientRect().top;
        const blockEls = el.querySelectorAll(".sync-block");
        let activeStep = 0;
        headingIndices.forEach((bIdx, hIdx) => {
          const hEl = blockEls[bIdx];
          if (hEl) {
            const relTop = hEl.getBoundingClientRect().top - containerTop;
            if (relTop <= 160) {
              activeStep = Math.min(
                hIdx,
                Math.max(0, currentLesson.inner_steps.length - 1)
              );
            }
          }
        });
        setActiveInnerStepIdx(activeStep);
      }
    }
  };

  const activeCompletedCount = useMemo(
    () => activeLessons.filter((l) => completedLessons.has(l.id)).length,
    [activeLessons, completedLessons]
  );

  const activeProgressPct =
    activeLessons.length > 0
      ? Math.round((activeCompletedCount / activeLessons.length) * 100)
      : 0;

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
            Loading...
          </p>
        </div>
        {/* Unlock Protected Category Modal */}
        {unlockModalTarget && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setUnlockModalTarget(null);
            }}
            className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setUnlocking(true);
                setUnlockError(null);
                try {
                  await unlockCategories(unlockPassword);
                  setUnlockedCategories(true);
                  setLibraryFilter(unlockModalTarget);
                  setUnlockModalTarget(null);
                  showToast(`${unlockModalTarget} unlocked`);
                } catch {
                  setUnlockError("Incorrect password");
                } finally {
                  setUnlocking(false);
                }
              }}
              className="bg-alabaster border border-borderWarm rounded-2xl shadow-popover max-w-sm w-full p-5 space-y-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Unlock {unlockModalTarget}
                </h3>
                <p className="text-xs text-muted mt-1">
                  Enter the password to access {unlockModalTarget} articles.
                </p>
              </div>
              <input
                type="password"
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                placeholder="Enter password"
                autoFocus
                className="w-full bg-white text-sm text-ink px-3 py-2 rounded-xl border border-borderWarm focus:border-navy/40 focus:outline-none"
              />
              {unlockError && (
                <p className="text-xs font-medium text-red-600">{unlockError}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUnlockModalTarget(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={unlocking}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-navy hover:bg-navyLight text-white disabled:opacity-60"
                >
                  {unlocking ? "Verifying..." : "Unlock"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (viewMode !== "dashboard" && (error || !currentLesson)) {
    return (
      <div className="flex-1 h-screen bg-alabaster flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-stone border border-borderWarm rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-ink">
            Unable to load article
          </p>
          <p className="text-xs text-muted">
            {error || "No article sections found."}
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              onClick={goToDashboard}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-borderWarm text-ink hover:bg-stoneHover transition-colors"
            >
              Back to Articles
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-navy text-white hover:bg-navyLight transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
        {/* Unlock Protected Category Modal */}
        {unlockModalTarget && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setUnlockModalTarget(null);
            }}
            className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setUnlocking(true);
                setUnlockError(null);
                try {
                  await unlockCategories(unlockPassword);
                  setUnlockedCategories(true);
                  setLibraryFilter(unlockModalTarget);
                  setUnlockModalTarget(null);
                  showToast(`${unlockModalTarget} unlocked`);
                } catch {
                  setUnlockError("Incorrect password");
                } finally {
                  setUnlocking(false);
                }
              }}
              className="bg-alabaster border border-borderWarm rounded-2xl shadow-popover max-w-sm w-full p-5 space-y-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Unlock {unlockModalTarget}
                </h3>
                <p className="text-xs text-muted mt-1">
                  Enter the password to access {unlockModalTarget} articles.
                </p>
              </div>
              <input
                type="password"
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                placeholder="Enter password"
                autoFocus
                className="w-full bg-white text-sm text-ink px-3 py-2 rounded-xl border border-borderWarm focus:border-navy/40 focus:outline-none"
              />
              {unlockError && (
                <p className="text-xs font-medium text-red-600">{unlockError}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUnlockModalTarget(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={unlocking}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-navy hover:bg-navyLight text-white disabled:opacity-60"
                >
                  {unlocking ? "Verifying..." : "Unlock"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (viewMode === "dashboard") {
    const resumeIdx = Math.max(
      0,
      lessons.findIndex((l) => !completedLessons.has(l.id))
    );
    const articles = [
      {
        id: "srh-ipl-2026-2027",
        title: "Sunrisers Hyderabad’s IPL 2027 auction blueprint: trades, injury risks and the backup problem they cannot ignore — what really went wrong in IPL 2026?",
        subtitle: "With ₹40.15 Cr available, SRH must buy insurance — not just impact.",
        author: "IPL Analytics",
        category: "Cricket" as const,
        sections: SRH_IPL_ARTICLE_LESSONS.length,
        completed: SRH_IPL_ARTICLE_LESSONS.filter((l) =>
          completedLessons.has(l.id)
        ).length,
        progressPct: Math.round(
          (SRH_IPL_ARTICLE_LESSONS.filter((l) => completedLessons.has(l.id))
            .length /
            SRH_IPL_ARTICLE_LESSONS.length) *
            100
        ),
      },
      {
        id: "who-next-australia-cricket",
        title: "WHO NEXT? For forty years, Australia has found a way to replace its heroes.",
        subtitle: "The question now is whether the next generation is ready.",
        author: "Invalid Cricket",
        category: "Cricket" as const,
        sections: CRICKET_ARTICLE_LESSONS.length,
        completed: CRICKET_ARTICLE_LESSONS.filter((l) =>
          completedLessons.has(l.id)
        ).length,
        progressPct: CRICKET_ARTICLE_LESSONS.some((l) =>
          completedLessons.has(l.id)
        )
          ? 100
          : 0,
      },
      {
        id: course?.slug || "gitanjali-tagore",
        title: course?.title || "Gitanjali — Tagore",
        subtitle: course?.subtitle || "Complete 10-Chapter Edition",
        author: "Rabindranath Tagore",
        category: "History" as const,
        sections: lessons.length,
        completed: lessons.filter((l) => completedLessons.has(l.id)).length,
        progressPct,
      },
    ];

    const filteredArticles = articles.filter((a) => {
      const q = librarySearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.author.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      const matchesFilter =
        libraryFilter === "all" || a.category === libraryFilter;
      return matchesQuery && matchesFilter;
    });

    return (
      <div className="bg-alabaster text-ink font-sans antialiased selection:bg-navy selection:text-white min-h-screen w-screen overflow-y-auto">
        <header className="h-14 border-b border-borderWarm/80 bg-alabaster/90 backdrop-blur-md px-6 sm:px-10 flex items-center justify-between sticky top-0 z-20">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (!lockedCategory) setLogoMenuOpen((o) => !o);
              }}
              className={`flex items-center gap-2.5 text-left rounded-xl px-1.5 py-1 -ml-1.5 transition-colors ${
                lockedCategory ? "cursor-default" : "hover:bg-stone/70 cursor-pointer"
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-white border border-borderWarm shadow-2xs flex items-center justify-center">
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
                </svg>
              </div>
              <div>
                <span className="flex items-center gap-1 text-[14.5px] font-semibold tracking-tight text-ink leading-tight">
                  <span>Harsha Articles</span>
                  {!lockedCategory && (
                    <svg
                      className={`w-3.5 h-3.5 text-muted transition-transform ${
                        logoMenuOpen ? "rotate-180" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  )}
                </span>
                <span className="block text-[10.5px] font-medium text-muted">
                  {libraryFilter === "all" ? "All Categories" : libraryFilter}
                </span>
              </div>
            </button>

            {!lockedCategory && logoMenuOpen && (
              <div className="absolute left-0 top-12 w-48 bg-alabaster/95 backdrop-blur-xl border border-borderWarm rounded-xl shadow-popover p-1.5 z-50">
                {(["Cricket", "Technology", "History", "Personal"] as const).map(
                  (cat) => {
                    const isLocked = cat !== "Cricket" && !unlockedCategories;
                    const active = libraryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setLogoMenuOpen(false);
                          if (isLocked) {
                            setUnlockPassword("");
                            setUnlockError(null);
                            setUnlockModalTarget(cat);
                            return;
                          }
                          setLibraryFilter(cat);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          active
                            ? "bg-navy text-white font-semibold"
                            : "text-ink hover:bg-stone"
                        }`}
                      >
                        <span>{cat}</span>
                        {isLocked && (
                          <span className="text-[11px] opacity-75">🔒</span>
                        )}
                      </button>
                    );
                  }
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => setAccountModalOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium bg-stone hover:bg-stoneHover text-ink border border-borderWarm transition-colors"
          >
            <span className="w-5 h-5 rounded-full bg-navy text-alabaster text-[10px] font-semibold flex items-center justify-center">
              {preferences.initials}
            </span>
            <span>{preferences.full_name}</span>
          </button>
        </header>

        <main className="max-w-7xl mx-auto px-6 sm:px-10 py-8 space-y-7">
          {/* Editorial Library Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-borderWarm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-royal mb-1">
                Editorial Collection
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-ink">
                Articles
              </h1>
              <p className="text-sm text-muted mt-1">
                {filteredArticles.length}{" "}
                {filteredArticles.length === 1 ? "article" : "articles"} · Synced
                reading &amp; Indian English neural audio
              </p>
            </div>

            {/* Search + Filter Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <svg
                  className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Search articles by title or author..."
                  aria-label="Search articles"
                  className="w-full bg-white text-xs sm:text-[13px] text-ink placeholder:text-muted/80 pl-9 pr-8 py-2 rounded-xl border border-borderWarm focus:border-navy/40 focus:outline-none transition-colors"
                />
                {librarySearch && (
                  <button
                    onClick={() => setLibrarySearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink text-sm font-semibold"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Tactile Article Grid */}
          {filteredArticles.length === 0 ? (
            <div className="text-center py-16 bg-stone/40 border border-borderWarm rounded-2xl">
              <p className="text-sm font-semibold text-ink">
                No matching articles
              </p>
              <p className="text-xs text-muted mt-1">
                Try clearing your search or switching filters.
              </p>
              <button
                onClick={() => {
                  setLibrarySearch("");
                  setLibraryFilter("all");
                }}
                className="mt-4 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white border border-borderWarm text-navy hover:bg-stone"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {filteredArticles.map((article) => (
                <div
                  key={article.id}
                  onClick={() =>
                    openBookWithAnimation(
                      article.title,
                      article.author,
                      article.id === "who-next-australia-cricket" ||
                      article.id === "srh-ipl-2026-2027"
                        ? 0
                        : resumeIdx === -1
                        ? 0
                        : resumeIdx,
                      article.id
                    )
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openBookWithAnimation(
                        article.title,
                        article.author,
                        article.id === "who-next-australia-cricket" ||
                        article.id === "srh-ipl-2026-2027"
                          ? 0
                          : resumeIdx === -1
                          ? 0
                          : resumeIdx,
                        article.id
                      );
                    }
                  }}
                  className="group cursor-pointer flex flex-col gap-3"
                >
                  {/* Tactile Article Cover */}
                  <div className="relative aspect-[3/4] rounded-r-xl rounded-l-sm bg-gradient-to-br from-[#0A2540] via-[#13385C] to-[#081C30] p-4 flex flex-col justify-between shadow-dock group-hover:-translate-y-1 group-hover:shadow-xl transition-all duration-300 overflow-hidden border border-white/10">
                    {/* Left Spine Groove */}
                    <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/35 via-white/10 to-transparent pointer-events-none" />
                    {/* Subtle Top Sheen */}
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

                    <div className="flex items-center justify-between gap-1 pl-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[9.5px] font-semibold uppercase tracking-[0.08em] bg-white/15 text-white/90 backdrop-blur-xs">
                        {article.category}
                      </span>
                      <span className="text-[9.5px] font-medium text-white/70">
                        en-IN
                      </span>
                    </div>

                    <div className="pl-1.5 space-y-1.5 my-auto">
                      <h2 className="font-serif text-lg sm:text-xl font-medium text-alabaster leading-snug line-clamp-3">
                        {article.title}
                      </h2>
                      <p className="text-[11px] font-medium text-white/70 truncate">
                        {article.author}
                      </p>
                    </div>

                    <div className="pl-1.5 space-y-1.5">
                      <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-white rounded-full transition-all duration-500"
                          style={{ width: `${article.progressPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-white/75 font-medium">
                        <span>
                          {article.completed}/{article.sections} read
                        </span>
                        <span>{article.progressPct}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Clean Caption Below Cover */}
                  <div className="px-0.5 space-y-0.5">
                    <p className="text-[13.5px] font-semibold text-ink group-hover:text-navy transition-colors truncate">
                      {article.title}
                    </p>
                    <p className="text-[11.5px] text-muted truncate">
                      {article.completed > 0
                        ? "Continue reading →"
                        : "Open article →"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        {/* 3D Book-Opening Transition Overlay */}
        {openingBook && (
          <div className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-xs flex items-center justify-center p-6">
            <div className="book-stage relative w-56 sm:w-64 aspect-[3/4]">
              {/* Inner Alabaster Page */}
              <div className="absolute inset-0 rounded-r-xl rounded-l-sm bg-alabaster border border-borderWarm shadow-dock p-6 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-royal">
                    Opening Article
                  </span>
                  <div className="h-px bg-borderWarm" />
                  <p className="font-serif text-sm text-muted italic pt-1">
                    {openingBook.title}
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="h-2 w-3/4 bg-stone rounded" />
                  <div className="h-2 w-full bg-stone rounded" />
                  <div className="h-2 w-5/6 bg-stone rounded" />
                </div>
              </div>

              {/* 3D Swinging Hardcover */}
              <div className="book-cover-3d absolute inset-0 rounded-r-xl rounded-l-sm bg-gradient-to-br from-[#0A2540] via-[#13385C] to-[#081C30] p-5 flex flex-col justify-center shadow-xl border border-white/15">
                <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/40 via-white/10 to-transparent pointer-events-none" />
                <div className="pl-2 space-y-2">
                  <h3 className="font-serif text-xl font-medium text-alabaster leading-snug">
                    {openingBook.title}
                  </h3>
                  <p className="text-xs font-medium text-white/70">
                    {openingBook.author}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* Unlock Protected Category Modal */}
        {unlockModalTarget && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setUnlockModalTarget(null);
            }}
            className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setUnlocking(true);
                setUnlockError(null);
                try {
                  await unlockCategories(unlockPassword);
                  setUnlockedCategories(true);
                  setLibraryFilter(unlockModalTarget);
                  setUnlockModalTarget(null);
                  showToast(`${unlockModalTarget} unlocked`);
                } catch {
                  setUnlockError("Incorrect password");
                } finally {
                  setUnlocking(false);
                }
              }}
              className="bg-alabaster border border-borderWarm rounded-2xl shadow-popover max-w-sm w-full p-5 space-y-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Unlock {unlockModalTarget}
                </h3>
                <p className="text-xs text-muted mt-1">
                  Enter the password to access {unlockModalTarget} articles.
                </p>
              </div>
              <input
                type="password"
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                placeholder="Enter password"
                autoFocus
                className="w-full bg-white text-sm text-ink px-3 py-2 rounded-xl border border-borderWarm focus:border-navy/40 focus:outline-none"
              />
              {unlockError && (
                <p className="text-xs font-medium text-red-600">{unlockError}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUnlockModalTarget(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={unlocking}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-navy hover:bg-navyLight text-white disabled:opacity-60"
                >
                  {unlocking ? "Verifying..." : "Unlock"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (!currentLesson) return null;

  const nextIdx =
    activeLessons.length > 0 ? (currentLessonIdx + 1) % activeLessons.length : 0;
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
                goToDashboard();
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
                <span className="block text-[14.5px] font-semibold tracking-tight text-ink leading-tight truncate max-w-[160px]">
                  {activeArticleId === "who-next-australia-cricket"
                    ? "WHO NEXT?"
                    : activeArticleId === "srh-ipl-2026-2027"
                    ? "SRH IPL 2026–27"
                    : course?.title || "Harsha Articles"}
                </span>
                <span className="block text-[10.5px] font-medium text-muted">
                  {activeArticleId === "who-next-australia-cricket"
                    ? "Invalid Cricket · 9 min"
                    : activeArticleId === "srh-ipl-2026-2027"
                    ? "Complete Deep-Dive · 1 Hr Read"
                    : course?.subtitle || `${activeLessons.length} Chapters`}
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
                {activeCompletedCount} of {activeLessons.length} completed
              </span>
            </div>
            <div className="w-full h-1.5 bg-borderWarm rounded-full overflow-hidden">
              <div
                className="h-full bg-navy rounded-full transition-all duration-500"
                style={{ width: `${activeProgressPct}%` }}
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
              placeholder={`Search ${activeLessons.length} ${activeLessons.length === 1 ? "article" : "sections"}...`}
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
              Showing {filteredLessons.length} of {activeLessons.length} steps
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
                                  data-active-step={isStepActive ? "true" : undefined}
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
                goToDashboard();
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
              Step {currentLessonIdx + 1} of {activeLessons.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Share Article Link Button */}
            <button
              onClick={() => {
                const shareCat = (
                  LOCAL_ARTICLE_CATEGORIES[activeArticleId] || "Cricket"
                ).toLowerCase();
                const shareUrl = `${window.location.origin}/${shareCat}/${encodeURIComponent(
                  activeArticleId
                )}`;
                navigator.clipboard?.writeText(shareUrl).catch(() => {});
                showToast(`Copied share link for this article`);
              }}
              title="Copy shareable link"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium text-muted hover:text-ink bg-stone/75 hover:bg-stone border border-borderWarm transition-all"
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
                  d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                />
              </svg>
              <span className="hidden sm:inline">Share</span>
            </button>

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
          <article className="max-w-[700px] mx-auto transition-all duration-300">
            {currentLessonIdx === 0 && (
              <div
                className={`mb-7 rounded-2xl overflow-hidden border border-borderWarm/80 shadow-dock text-alabaster relative ${
                  activeArticleId === "srh-ipl-2026-2027"
                    ? "bg-[#0A2540] min-h-[260px] sm:min-h-[300px] flex flex-col justify-end p-6 sm:p-7"
                    : activeArticleId === "who-next-australia-cricket"
                    ? "bg-gradient-to-br from-[#064E3B] via-[#0F3D3E] to-[#0A2540] p-6 sm:p-7"
                    : "bg-gradient-to-br from-[#0A2540] via-[#163859] to-[#1E293B] p-6 sm:p-7"
                }`}
              >
                {activeArticleId === "srh-ipl-2026-2027" && (
                  <>
                    <img
                      src="/images/srh-header.jpg"
                      alt="Sunrisers Hyderabad"
                      className="absolute inset-0 w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15 pointer-events-none" />
                  </>
                )}
                <div className="relative z-10 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-white/80 mb-2.5">
                  <span className="px-2 py-0.5 rounded-md bg-white/15 backdrop-blur-xs">
                    {activeArticleId === "srh-ipl-2026-2027"
                      ? "IPL 2026–27 · Sunrisers Hyderabad"
                      : activeArticleId === "who-next-australia-cricket"
                      ? "Cricket · Australia"
                      : "Classic Literature"}
                  </span>
                  <span>Harsha Articles</span>
                </div>
                <p className="relative z-10 font-serif text-lg sm:text-[22px] font-medium leading-snug text-white">
                  {activeArticleId === "srh-ipl-2026-2027"
                    ? "SRH 2027 Auction Blueprint: Fix the Powerplay or Stay Dangerous, Not Complete"
                    : activeArticleId === "who-next-australia-cricket"
                    ? "WHO NEXT? For forty years, Australia has found a way to replace its heroes."
                    : course?.title || "Gitanjali — Tagore"}
                </p>
              </div>
            )}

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
                      className={`sync-block cursor-pointer font-sans text-[22px] sm:text-[25px] font-bold tracking-[-0.02em] text-ink pt-7 mt-5 pb-1 border-t border-borderWarm/70 -mx-2.5 px-2.5 ${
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

                if (block.type === "table" && block.headers && block.rows) {
                  return (
                    <div
                      key={i}
                      onClick={() => seekToBlock(start, i)}
                      title="Click to read aloud from here"
                      className={`sync-block cursor-pointer my-6 bg-white border border-borderWarm rounded-xl overflow-hidden shadow-card-subtle ${
                        isSyncActive ? "sync-active" : ""
                      }`}
                    >
                      {block.caption && (
                        <div className="px-4 py-2.5 bg-stone/70 border-b border-borderWarm font-sans text-xs font-semibold text-navy">
                          {block.caption}
                        </div>
                      )}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse font-sans text-xs sm:text-[13.5px]">
                          <thead>
                            <tr className="border-b border-borderWarm bg-alabaster">
                              {block.headers.map((h, hIdx) => (
                                <th
                                  key={hIdx}
                                  className="px-4 py-2.5 font-semibold text-ink"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {block.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className="border-b border-borderWarm/60 last:border-b-0 hover:bg-stone/40"
                              >
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`px-4 py-2.5 ${
                                      cIdx === 0
                                        ? "font-medium text-ink"
                                        : "text-muted tabular-nums"
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                }

                if (block.type === "chart" && block.bars) {
                  const vals = block.bars.flatMap((b) =>
                    b.secondaryValue !== undefined
                      ? [b.value, b.secondaryValue]
                      : [b.value]
                  );
                  const minVal = Math.floor(Math.min(...vals) * 2) / 2 - 0.5;
                  const maxVal = Math.ceil(Math.max(...vals) * 2) / 2 + 0.5;
                  const range = Math.max(1, maxVal - minVal);
                  const W = 680;
                  const H = 260;
                  const padL = 44;
                  const padR = 32;
                  const padT = 26;
                  const padB = 46;
                  const plotW = W - padL - padR;
                  const plotH = H - padT - padB;
                  const n = block.bars.length;
                  const xAt = (idx: number) =>
                    n === 1 ? padL + plotW / 2 : padL + (idx / (n - 1)) * plotW;
                  const yAt = (v: number) =>
                    padT + plotH - ((v - minVal) / range) * plotH;

                  const primaryPts = block.bars
                    .map((b, idx) => `${xAt(idx)},${yAt(b.value)}`)
                    .join(" ");
                  const secondaryPts = block.bars
                    .filter((b) => b.secondaryValue !== undefined)
                    .map((b, idx) => `${xAt(idx)},${yAt(b.secondaryValue!)}`)
                    .join(" ");

                  const yTicks = [
                    minVal,
                    minVal + range * 0.33,
                    minVal + range * 0.66,
                    maxVal,
                  ];

                  return (
                    <div
                      key={i}
                      onClick={() => seekToBlock(start, i)}
                      title="Click to read aloud from here"
                      className={`sync-block cursor-pointer my-7 bg-white border border-borderWarm rounded-2xl p-5 sm:p-6 shadow-card-subtle font-sans ${
                        isSyncActive ? "sync-active" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <p className="text-[13px] font-semibold text-navy">
                          {block.text}
                        </p>
                        {block.legend && (
                          <div className="flex items-center gap-3 text-[11px] text-muted">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-navy" />
                              {block.legend[0]}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-royal" />
                              {block.legend[1]}
                            </span>
                          </div>
                        )}
                      </div>

                      <svg
                        viewBox={`0 0 ${W} ${H}`}
                        className="w-full h-auto overflow-visible"
                        role="img"
                        aria-label={block.text}
                      >
                        {yTicks.map((t, tIdx) => (
                          <g key={tIdx}>
                            <line
                              x1={padL}
                              x2={W - padR}
                              y1={yAt(t)}
                              y2={yAt(t)}
                              stroke="#E6E3DC"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={padL - 8}
                              y={yAt(t) + 3.5}
                              textAnchor="end"
                              fontSize="10"
                              fill="#68645E"
                            >
                              {t.toFixed(1)}
                            </text>
                          </g>
                        ))}

                        {secondaryPts && (
                          <polyline
                            fill="none"
                            stroke="#1D63DC"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={secondaryPts}
                          />
                        )}

                        <polyline
                          fill="none"
                          stroke="#0A2540"
                          strokeWidth="2.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={primaryPts}
                        />

                        {block.bars.map((bar, bIdx) => {
                          const cx = xAt(bIdx);
                          const cy1 = yAt(bar.value);
                          const cy2 =
                            bar.secondaryValue !== undefined
                              ? yAt(bar.secondaryValue)
                              : null;
                          const shortLabel = bar.label.split(" (")[0];
                          return (
                            <g key={bIdx}>
                              {cy2 !== null && (
                                <circle
                                  cx={cx}
                                  cy={cy2}
                                  r="4.5"
                                  fill="#1D63DC"
                                  stroke="#FFFFFF"
                                  strokeWidth="1.5"
                                />
                              )}
                              <circle
                                cx={cx}
                                cy={cy1}
                                r="5"
                                fill="#0A2540"
                                stroke="#FFFFFF"
                                strokeWidth="1.5"
                              />
                              <text
                                x={cx}
                                y={cy1 - 10}
                                textAnchor="middle"
                                fontSize="10"
                                fontWeight="600"
                                fill="#0A2540"
                              >
                                {bar.display}
                              </text>
                              {cy2 !== null && bar.secondaryDisplay && (
                                <text
                                  x={cx}
                                  y={cy2 + 14}
                                  textAnchor="middle"
                                  fontSize="9.5"
                                  fontWeight="600"
                                  fill="#1D63DC"
                                >
                                  {bar.secondaryDisplay}
                                </text>
                              )}
                              <text
                                x={cx}
                                y={H - 12}
                                textAnchor="middle"
                                fontSize="9.5"
                                fontWeight="500"
                                fill="#68645E"
                              >
                                {shortLabel}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  );
                }

                if (block.type === "bowling-matrix" && block.bowlers) {
                  const bowlers = block.bowlers;
                  const maxOv = Math.max(...bowlers.map((b) => b.overs), 55);
                  const maxWkts = Math.max(...bowlers.map((b) => b.wickets), 20);
                  const W = 680;
                  const H = 310;
                  const padL = 46;
                  const padR = 36;
                  const padT = 26;
                  const padB = 44;
                  const plotW = W - padL - padR;
                  const plotH = H - padT - padB;
                  const xMax = 58;
                  const yMin = 6.0;
                  const yMax = 15.0;
                  const xPos = (ov: number) => padL + (ov / xMax) * plotW;
                  const yPos = (econ: number) =>
                    padT + plotH - ((econ - yMin) / (yMax - yMin)) * plotH;

                  const phaseColor = (b: typeof bowlers[number]) => {
                    if (b.wickets === 0) return "#9CA3AF";
                    if (b.ppWickets > b.midWickets && b.ppWickets >= b.deathWickets) {
                      return "#D97706";
                    }
                    if (b.deathWickets > b.midWickets && b.deathWickets > b.ppWickets) {
                      return "#0A2540";
                    }
                    return "#1D63DC";
                  };

                  return (
                    <div
                      key={i}
                      onClick={() => seekToBlock(start, i)}
                      title="Click to read aloud from here"
                      className={`sync-block cursor-pointer my-7 bg-white border border-borderWarm rounded-2xl p-5 sm:p-6 shadow-card-subtle font-sans ${
                        isSyncActive ? "sync-active" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                        <div>
                          <p className="text-[14px] font-semibold text-navy">
                            {block.text}
                          </p>
                          {block.caption && (
                            <p className="text-[12px] text-muted mt-0.5">
                              {block.caption}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
                            Powerplay (1–6)
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-royal" />
                            Middle (7–15)
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-navy" />
                            Death (16–20)
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#9CA3AF]" />
                            0 Wkts
                          </span>
                        </div>
                      </div>

                      {/* Panel A: SVG Bubble Scatter (Overs vs Economy vs Wickets & Primary Phase) */}
                      <div className="mb-6 pb-5 border-b border-borderWarm/70">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                          Workload (Overs) vs Economy Rate · Bubble Size = Wickets · Color = Top Wicket Phase
                        </p>
                        <svg
                          viewBox={`0 0 ${W} ${H}`}
                          className="w-full h-auto overflow-visible"
                          role="img"
                          aria-label={block.text}
                        >
                          {[6, 8, 10, 12, 14].map((econTick) => (
                            <g key={`y-${econTick}`}>
                              <line
                                x1={padL}
                                x2={W - padR}
                                y1={yPos(econTick)}
                                y2={yPos(econTick)}
                                stroke="#E6E3DC"
                                strokeDasharray="3 3"
                              />
                              <text
                                x={padL - 8}
                                y={yPos(econTick) + 3.5}
                                textAnchor="end"
                                fontSize="10"
                                fill="#68645E"
                              >
                                {econTick.toFixed(1)}
                              </text>
                            </g>
                          ))}

                          {[0, 10, 20, 30, 40, 50].map((ovTick) => (
                            <g key={`x-${ovTick}`}>
                              <line
                                x1={xPos(ovTick)}
                                x2={xPos(ovTick)}
                                y1={padT}
                                y2={padT + plotH}
                                stroke="#F1EFEA"
                              />
                              <text
                                x={xPos(ovTick)}
                                y={padT + plotH + 16}
                                textAnchor="middle"
                                fontSize="10"
                                fill="#68645E"
                              >
                                {ovTick} ov
                              </text>
                            </g>
                          ))}

                          {/* Team Economy Reference Line (10.14) */}
                          <line
                            x1={padL}
                            x2={W - padR}
                            y1={yPos(10.14)}
                            y2={yPos(10.14)}
                            stroke="#DC2626"
                            strokeWidth="1.25"
                            strokeDasharray="5 4"
                            opacity="0.7"
                          />
                          <text
                            x={W - padR}
                            y={yPos(10.14) - 5}
                            textAnchor="end"
                            fontSize="9.5"
                            fontWeight="600"
                            fill="#B91C1C"
                          >
                            Team Econ 10.14
                          </text>

                          <text
                            x={padL + plotW / 2}
                            y={H - 6}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="500"
                            fill="#68645E"
                          >
                            Total Overs Bowled (IPL 2026 · 287.4 Team Overs)
                          </text>

                          {bowlers.map((b, bIdx) => {
                            const cx = xPos(b.overs);
                            const cy = yPos(b.economy);
                            const r = b.wickets === 0 ? 6.5 : 7 + Math.sqrt(b.wickets) * 3.1;
                            const fill = phaseColor(b);
                            const shortName =
                              b.name === "Nitish Kumar Reddy"
                                ? "Nitish"
                                : b.name === "Dilshan Madushanka"
                                ? "Madushanka"
                                : b.name.split(" ").slice(-1)[0];
                            const dx = b.labelDx ?? 0;
                            const dy = b.labelDy ?? -(r + 6);
                            return (
                              <g key={bIdx}>
                                <circle
                                  cx={cx}
                                  cy={cy}
                                  r={r}
                                  fill={fill}
                                  fillOpacity={b.wickets === 0 ? 0.45 : 0.86}
                                  stroke="#FFFFFF"
                                  strokeWidth="1.75"
                                >
                                  <title>
                                    {`${b.name}: ${b.oversDisplay} ov, ${b.wickets} wkts (PP ${b.ppWickets} / Mid ${b.midWickets} / Death ${b.deathWickets}), Econ ${b.economy.toFixed(2)}`}
                                  </title>
                                </circle>
                                {b.wickets >= 8 && (
                                  <text
                                    x={cx}
                                    y={cy + 3.5}
                                    textAnchor="middle"
                                    fontSize="9.5"
                                    fontWeight="700"
                                    fill="#FFFFFF"
                                  >
                                    {b.wickets}
                                  </text>
                                )}
                                <text
                                  x={cx + dx}
                                  y={cy + dy}
                                  textAnchor={
                                    dx > 4 ? "start" : dx < -4 ? "end" : "middle"
                                  }
                                  fontSize="9.5"
                                  fontWeight="600"
                                  fill="#18181B"
                                >
                                  {`${shortName} (${b.wickets})`}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>

                      {/* Panel B: Every Bowler Overs vs Wickets by Phase vs Economy Matrix */}
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-3">
                          All {bowlers.length} SRH Bowlers · Overs vs Phase Wicket Split vs Economy Rate
                        </p>
                        <div className="space-y-2.5">
                          {bowlers.map((b, bIdx) => {
                            const ovPct = Math.max(2, (b.overs / maxOv) * 100);
                            const ppPct = (b.ppWickets / maxWkts) * 100;
                            const midPct = (b.midWickets / maxWkts) * 100;
                            const deathPct = (b.deathWickets / maxWkts) * 100;
                            const econBadgeCls =
                              b.economy <= 9.5
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : b.economy <= 10.45
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-rose-50 text-rose-700 border-rose-200";
                            return (
                              <div
                                key={bIdx}
                                className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3 px-3 py-2.5 rounded-xl bg-alabaster/80 border border-borderWarm/70"
                              >
                                {/* Bowler Name & Role */}
                                <div className="sm:col-span-3 min-w-0">
                                  <div className="text-[12.5px] font-semibold text-navy truncate">
                                    {b.name}
                                  </div>
                                  <div className="text-[11px] text-muted truncate">
                                    {b.role} · {b.matches}M
                                  </div>
                                </div>

                                {/* Overs Bar */}
                                <div className="sm:col-span-3">
                                  <div className="flex items-center justify-between text-[11px] mb-1">
                                    <span className="text-muted">Overs</span>
                                    <span className="font-semibold text-ink tabular-nums">
                                      {b.oversDisplay} ov
                                    </span>
                                  </div>
                                  <div className="h-2 rounded-full bg-stone overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[#64748B]"
                                      style={{ width: `${ovPct}%` }}
                                    />
                                  </div>
                                </div>

                                {/* Wickets Stacked by Phase */}
                                <div className="sm:col-span-4">
                                  <div className="flex items-center justify-between text-[11px] mb-1">
                                    <span className="font-semibold text-navy">
                                      {b.wickets} {b.wickets === 1 ? "wkt" : "wkts"}
                                    </span>
                                    <span className="text-muted tabular-nums">
                                      PP {b.ppWickets} · Mid {b.midWickets} · Dth {b.deathWickets}
                                    </span>
                                  </div>
                                  <div className="h-2.5 rounded-full bg-stone overflow-hidden flex">
                                    {b.ppWickets > 0 && (
                                      <div
                                        className="h-full bg-[#D97706]"
                                        style={{ width: `${ppPct}%` }}
                                        title={`Powerplay: ${b.ppWickets} wkts`}
                                      />
                                    )}
                                    {b.midWickets > 0 && (
                                      <div
                                        className="h-full bg-royal"
                                        style={{ width: `${midPct}%` }}
                                        title={`Middle Overs: ${b.midWickets} wkts`}
                                      />
                                    )}
                                    {b.deathWickets > 0 && (
                                      <div
                                        className="h-full bg-navy"
                                        style={{ width: `${deathPct}%` }}
                                        title={`Death Overs: ${b.deathWickets} wkts`}
                                      />
                                    )}
                                  </div>
                                </div>

                                {/* Economy Rate Pill */}
                                <div className="sm:col-span-2 flex sm:justify-end items-center gap-2">
                                  <span className="text-[11px] text-muted sm:hidden">
                                    Econ
                                  </span>
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border tabular-nums ${econBadgeCls}`}
                                  >
                                    {b.economy.toFixed(2)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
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
                  {activeLessons.length > 0 &&
                  currentLessonIdx === activeLessons.length - 1
                    ? `Restart: ${activeLessons[0].title}`
                    : activeLessons[nextIdx]
                    ? `Next: ${activeLessons[nextIdx].title}`
                    : "Back to Articles"}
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

                    <div className="pt-2.5 border-t border-borderWarm mb-3">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted mb-1.5">
                        Voice / Accent
                      </p>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={pendingVoice}
                          onChange={(e) => setPendingVoice(e.target.value)}
                          aria-label="Voice and accent"
                          className="flex-1 min-w-0 bg-stone border border-borderWarm rounded-lg px-2 py-1.5 text-xs font-medium text-ink focus:outline-none focus:border-navy/40"
                        >
                          {VOICE_OPTIONS.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVoice(pendingVoice);
                            setSettingsOpen(false);
                            showToast(
                              `Voice applied: ${
                                VOICE_OPTIONS.find((v) => v.id === pendingVoice)
                                  ?.label || pendingVoice
                              }`
                            );
                            if (isPlaying && currentLesson) {
                              const idx = currentBlockIdxRef.current;
                              stopSpeech();
                              window.setTimeout(() => {
                                speakFromBlock(idx, pendingVoice);
                              }, 50);
                            }
                          }}
                          className="shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-navy hover:bg-navyLight text-white transition-colors"
                        >
                          Apply
                        </button>
                      </div>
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
                  {activeCompletedCount} / {activeLessons.length}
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
