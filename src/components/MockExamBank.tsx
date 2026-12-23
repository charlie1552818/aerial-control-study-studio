import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Eye,
  FileDown,
  FileText,
  Grid2x2,
  History,
  Layers,
  List,
  Pause,
  Play,
  RotateCcw,
  Search,
  Send,
  Shuffle,
  Star,
  Timer,
  TrendingUp,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type {
  DrawerTarget,
  PaperSubmission,
  PracticeState,
  ProvenanceAnchor,
  ProvenanceRole,
  QuestionType,
  SectionTag,
  SelfRating,
  StudyDataset,
  StudyPaper,
  StudyQuestion,
} from '../types/study';
import { computeNextSrsDue } from '../utils/storage';
import {
  buildShuffledOptions,
  getSessionShuffleSalt,
  remapShuffledAnswerMarkdown,
} from '../utils/optionShuffle';
import { captureAndCopyQuestionImage, preloadScreenshotEngine } from '../utils/questionScreenshot';
import { QuestionEvidenceBlock } from './QuestionEvidenceBlock';
import { RichMathMarkdown } from './RichMathMarkdown';
import {
  EmptyState,
  MobileSheet,
  PaperCombobox,
  ScrollStrip,
  ToastNotice,
  ToggleSwitch,
  UsageTipPopover,
} from './UiPrimitives';

export type BankTab = 'paper' | 'custom' | 'srs' | 'wrong' | 'bookmark' | 'browse';
type QuizRuleMode = 'instant' | 'exam';
type TypeFilter = 'all' | QuestionType;
type SectionFilter = 'all' | SectionTag;

const SHUFFLE_STORAGE_KEY = 'aerial-control-study-shuffle-v1';

const ALL_SECTION_TAGS: SectionTag[] = [
  '引言与动机',
  '系统建模与假设',
  '核心方法与算法',
  '定理与严格证明',
  '仿真与对比实验',
  '实验与补测诊断',
];

const ALL_QUESTION_TYPES: QuestionType[] = ['单选题', '多选题', '推导证明题', '实验诊断题'];

const RATING_LABELS: Record<SelfRating, string> = {
  mastered: '已掌握',
  fuzzy: '有点模糊',
  missed: '不会并加入错题',
};

function roleForCode(code: string): ProvenanceRole {
  if (code.startsWith('P')) return '初稿主论文';
  if (code.startsWith('T')) return '权威教材讲义';
  return '核心参考文献';
}

function isMcq(q: StudyQuestion): boolean {
  return (q.type === '单选题' || q.type === '多选题') && q.options.length > 0;
}

function arraysEqualAsSets(a: string[], b: string[]): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  const s = new Set(a);
  return b.every((x) => s.has(x));
}

function getGradeResult(q: StudyQuestion, practice: PracticeState): 'ungraded' | 'correct' | 'wrong' {
  if (!isMcq(q) || q.answerKeys.length === 0) return 'ungraded';
  if (!practice.submittedKeys[q.id]) return 'ungraded';
  const picked = practice.selectedOptions[q.id] ?? [];
  if (picked.length === 0) return 'ungraded';
  return arraysEqualAsSets(picked, q.answerKeys) ? 'correct' : 'wrong';
}

function isCurrentlyWrong(q: StudyQuestion, practice: PracticeState): boolean {
  if (getGradeResult(q, practice) === 'wrong') return true;
  if (practice.selfRatings[q.id] === 'missed') return true;
  return false;
}

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${mi}`;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function buildWrongBookMarkdown(questions: StudyQuestion[], practice: PracticeState): string {
  const lines: string[] = [
    '# 无人机参数辨识错题本',
    '',
    `导出日期：${new Date().toISOString().slice(0, 10)}，共收录 ${questions.length} 道错题。`,
    '',
  ];
  questions.forEach((q, idx) => {
    const picked = practice.selectedOptions[q.id]?.join('') ?? '';
    const rating = practice.selfRatings[q.id];
    const note = practice.selfNotes[q.id]?.trim();
    lines.push(`## ${idx + 1}. ${q.id} ${q.title}`);
    lines.push('');
    lines.push(`- 题型：${q.type} | 板块：${q.sectionTag} | 节点：${q.proofNode} | 难度：${q.difficulty}`);
    if (picked) {
      lines.push(`- 历史所选：${picked} | 标准答案：${q.answerKeys.join('')}`);
    } else if (rating) {
      lines.push(`- 主观自评：${RATING_LABELS[rating]}`);
    }
    lines.push('');
    lines.push(q.stemMarkdown);
    if (q.options.length > 0) {
      lines.push('');
      q.options.forEach((o) => lines.push(`- **${o.key}.** ${o.text}`));
    }
    lines.push('');
    lines.push('### 标准答案与解析');
    lines.push('');
    lines.push(q.answerMarkdown);
    if (note) {
      lines.push('');
      lines.push(`> 个人笔记：${note}`);
    }
    if (q.provenance.length > 0) {
      lines.push('');
      lines.push('### 原件溯源');
      q.provenance.forEach((p) => {
        lines.push(`- [${p.role}] ${p.docTitle} ${p.section} p.${p.page}/${p.totalPages}: "${p.quote}"`);
      });
    }
    lines.push('');
    lines.push('---');
    lines.push('');
  });
  return lines.join('\n');
}

function buildTutorPrompt(q: StudyQuestion, practice: PracticeState): string {
  const lines: string[] = [
    `请帮我一步步讲透下面这道控制与机器人论文证明题：`,
    `题号：${q.id} | 题型：${q.type} | 板块：${q.sectionTag} | 节点：${q.proofNode}`,
    `标题：${q.title}`,
    '',
    '题干：',
    q.stemMarkdown,
  ];
  if (q.options.length > 0) {
    lines.push('', '选项：');
    q.options.forEach((o) => lines.push(`${o.key}. ${o.text}`));
  }
  const picked = practice.selectedOptions[q.id];
  if (picked && picked.length > 0) {
    lines.push('', `我的选择：${picked.join('')}`);
  }
  if (q.answerKeys.length > 0) {
    lines.push(`标准答案：${q.answerKeys.join('')}`);
  }
  if (q.provenance.length > 0) {
    lines.push('', '对应原文献出处：');
    q.provenance.forEach((p) => {
      lines.push(`- ${p.docTitle} ${p.section} p.${p.page}: "${p.quote}"`);
    });
  }
  lines.push('', '请从数学假设、推导关键不等式、物理含义以及常见误区四个方面给出详细讲解。');
  return lines.join('\n');
}

function AccuracyTrendChart({
  submissions,
  onStartFirstRound,
}: {
  submissions: PaperSubmission[];
  onStartFirstRound: () => void;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const ordered = submissions.slice(-15);

  if (ordered.length === 0) {
    return (
      <EmptyState
        icon={<TrendingUp size={22} />}
        title="还没有交卷记录"
        description="完成任意一轮刷题并在右侧答题卡点击结算并记入历次正确率，即可在此追踪历次曲线。"
        action={
          <button type="button" className="btn btn--primary btn--sm" onClick={onStartFirstRound}>
            <Play size={14} aria-hidden="true" />
            <span>开始第一轮</span>
          </button>
        }
      />
    );
  }

  const W = 720;
  const H = 204;
  const padL = 44;
  const padR = 24;
  const padT = 26;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xOf = (idx: number) =>
    ordered.length === 1 ? padL + innerW / 2 : padL + (idx / (ordered.length - 1)) * innerW;
  const yOf = (pct: number) => padT + innerH * (1 - Math.max(0, Math.min(100, pct)) / 100);

  const pts = ordered.map((s, i) => ({ x: xOf(i), y: yOf(s.accuracyPct), sub: s, idx: i + 1 }));
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    pts.length > 1
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';
  const hovered = hoverIdx !== null ? pts[hoverIdx] : null;

  return (
    <div className="accuracy-chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="accuracy-chart-svg" role="img" aria-label="历次刷题正确率走势图">
        <defs>
          <linearGradient id="acAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 60, 85, 100].map((v) => {
          const y = yOf(v);
          const stroke =
            v === 85
              ? 'var(--color-success)'
              : v === 60
                ? 'var(--color-warning)'
                : 'var(--color-border)';
          return (
            <g key={v}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={stroke}
                strokeWidth={v === 60 || v === 85 ? 1.1 : 0.9}
                strokeDasharray={v === 60 || v === 85 ? '4 4' : undefined}
                opacity={v === 60 || v === 85 ? 0.65 : 0.9}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="var(--color-text-3)"
                fontFamily="var(--font-mono)"
              >
                {v}%
              </text>
            </g>
          );
        })}

        <text x={W - padR} y={yOf(85) - 5} textAnchor="end" fontSize="10" fill="var(--color-success)">
          优秀线 85%
        </text>
        <text x={W - padR} y={yOf(60) - 5} textAnchor="end" fontSize="10" fill="var(--color-warning)">
          及格线 60%
        </text>

        {areaPath && <path d={areaPath} fill="url(#acAreaGrad)" />}
        {pts.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {pts.map((p, i) => {
          const isHover = hoverIdx === i;
          return (
            <g
              key={p.sub.id}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={isHover ? 7 : 5}
                fill="var(--color-accent)"
                stroke="var(--color-surface)"
                strokeWidth="2.2"
              />
              <text
                x={p.x}
                y={Math.max(14, p.y - 11)}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fill="var(--color-text)"
                fontFamily="var(--font-mono)"
              >
                {p.sub.accuracyPct}%
              </text>
              <text x={p.x} y={H - 12} textAnchor="middle" fontSize="10" fill="var(--color-text-3)">
                第{p.idx}次
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="chart-tooltip mono">
          <strong>
            {hovered.sub.paperCode} {hovered.sub.paperTitle}
          </strong>
          <span>
            第 {hovered.sub.round} 轮 | {hovered.sub.objectiveCorrect}/{hovered.sub.objectiveTotal} 选择正确 |{' '}
            {hovered.sub.accuracyPct}% | {formatTime(hovered.sub.ts)}
          </span>
        </div>
      )}
    </div>
  );
}

interface MockExamBankProps {
  dataset: StudyDataset;
  practice: PracticeState;
  onChangePractice: (updater: (prev: PracticeState) => PracticeState) => void;
  onOpenDrawer: (target: DrawerTarget) => void;
  jumpQuestionId: string | null;
  onClearJump: () => void;
  initialTab?: BankTab;
  tabJumpNonce?: number;
  onQuizFocusChange?: (focused: boolean) => void;
}

export function MockExamBank({
  dataset,
  practice,
  onChangePractice,
  onOpenDrawer,
  jumpQuestionId,
  onClearJump,
  initialTab,
  tabJumpNonce,
  onQuizFocusChange,
}: MockExamBankProps) {
  const [bankTab, setBankTab] = useState<BankTab>(initialTab ?? 'paper');
  const [selectedPaperId, setSelectedPaperId] = useState<number>(dataset.papers[0]?.id ?? 0);
  const [activeTrackFilter, setActiveTrackFilter] = useState<string>('ALL');
  const [quizRuleMode, setQuizRuleMode] = useState<QuizRuleMode>('instant');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');
  const [shuffleEnabled, setShuffleEnabled] = useState<boolean>(() => {
    try {
      const raw = window.localStorage.getItem(SHUFFLE_STORAGE_KEY);
      return raw === '1';
    } catch {
      return false;
    }
  });
  const [evidenceAlways, setEvidenceAlways] = useState<boolean>(true);
  const [curIndex, setCurIndex] = useState<number>(0);
  const [showAnswerMap, setShowAnswerMap] = useState<Record<string, boolean>>({});
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});
  const [showDashboard, setShowDashboard] = useState<boolean>(false);
  const [paperGridOpen, setPaperGridOpen] = useState<boolean>(false);
  const [outlineExpanded, setOutlineExpanded] = useState<boolean>(true);
  const [lastSubmission, setLastSubmission] = useState<PaperSubmission | null>(null);
  const [lastSubmissionElapsedSec, setLastSubmissionElapsedSec] = useState<number | null>(null);
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [capturingKey, setCapturingKey] = useState<string | null>(null);
  const [capturedKey, setCapturedKey] = useState<string | null>(null);
  const [sessionSalt] = useState<number>(() => getSessionShuffleSalt());
  const [retryNonceMap, setRetryNonceMap] = useState<Record<string, number>>({});
  const [historyExpandedId, setHistoryExpandedId] = useState<string | null>(null);
  const [browseReturnActive, setBrowseReturnActive] = useState<boolean>(false);

  // Exam countdown timer
  const [timerDurationMin, setTimerDurationMin] = useState<number>(60);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number>(60 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const autoSubmitRef = useRef<() => void>(() => undefined);

  // Custom quiz generator state
  const allTrackNames = useMemo(() => dataset.summary.tracks.map((t) => t.name), [dataset.summary.tracks]);
  const [customTracks, setCustomTracks] = useState<string[]>(() => dataset.summary.tracks.map((t) => t.name));
  const [customSections, setCustomSections] = useState<SectionTag[]>(ALL_SECTION_TAGS);
  const [customOnlyMcq, setCustomOnlyMcq] = useState<boolean>(false);
  const [customShuffle, setCustomShuffle] = useState<boolean>(true);
  const [customCount, setCustomCount] = useState<number>(20);
  const [customSessionIds, setCustomSessionIds] = useState<string[]>([]);
  const [customSessionId, setCustomSessionId] = useState<number>(1001);
  const [customSessionTitle, setCustomSessionTitle] = useState<string>('自由组卷练习 #1');

  // Browse search state
  const [browseTrack, setBrowseTrack] = useState<string>('ALL');
  const [browseSection, setBrowseSection] = useState<SectionFilter>('all');
  const [browseType, setBrowseType] = useState<TypeFilter>('all');
  const [browseQuery, setBrowseQuery] = useState<string>('');
  const [browseOnlyWrong, setBrowseOnlyWrong] = useState<boolean>(false);
  const [browseOnlyBookmarked, setBrowseOnlyBookmarked] = useState<boolean>(false);
  const [browseOnlyTextbook, setBrowseOnlyTextbook] = useState<boolean>(false);
  const [browseOnlyDiag, setBrowseOnlyDiag] = useState<boolean>(false);
  const [browsePage, setBrowsePage] = useState<number>(1);

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const quizAreaRef = useRef<HTMLDivElement | null>(null);
  const questionCaptureRef = useRef<HTMLDivElement | null>(null);
  const browseCardRefs = useRef<Record<string, HTMLElement | null>>({});

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2400);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => preloadScreenshotEngine(), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const qById = useMemo(() => {
    const m = new Map<string, StudyQuestion>();
    dataset.questions.forEach((q) => m.set(q.id, q));
    return m;
  }, [dataset.questions]);

  const paperById = useMemo(() => {
    const m = new Map<number, StudyPaper>();
    dataset.papers.forEach((p) => m.set(p.id, p));
    return m;
  }, [dataset.papers]);

  // React to topbar SRS / tab jump requests
  useEffect(() => {
    if (!tabJumpNonce || !initialTab) return;
    setBankTab(initialTab);
    setTypeFilter('all');
    setSectionFilter('all');
    setCurIndex(0);
    setLastSubmission(null);
    setBrowseReturnActive(false);
  }, [tabJumpNonce, initialTab]);

  // React to external question jumps (from ProofMapView or Ctrl+K Quick Modal)
  useEffect(() => {
    if (!jumpQuestionId) return;
    const targetQ = qById.get(jumpQuestionId);
    if (!targetQ) return;
    const targetPaper = paperById.get(targetQ.paperId);
    setBankTab('paper');
    setSelectedPaperId(targetQ.paperId);
    setTypeFilter('all');
    setSectionFilter('all');
    setBrowseReturnActive(false);
    setLastSubmission(null);
    const idxInPaper = targetPaper
      ? targetPaper.questionIds.indexOf(targetQ.id)
      : dataset.questions.filter((q) => q.paperId === targetQ.paperId).findIndex((q) => q.id === targetQ.id);
    setCurIndex(idxInPaper >= 0 ? idxInPaper : 0);
    window.setTimeout(() => {
      quizAreaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    onClearJump();
  }, [jumpQuestionId, qById, paperById, dataset.questions, onClearJump]);

  const nowTs = Date.now();

  const wrongQuestions = useMemo(
    () => dataset.questions.filter((q) => isCurrentlyWrong(q, practice)),
    [dataset.questions, practice],
  );

  const srsDueQuestions = useMemo(
    () =>
      dataset.questions
        .filter((q) => {
          const due = practice.srsNextDue[q.id];
          return due !== undefined && due <= nowTs;
        })
        .sort((a, b) => (practice.srsNextDue[a.id] ?? 0) - (practice.srsNextDue[b.id] ?? 0)),
    [dataset.questions, practice.srsNextDue, nowTs],
  );

  const bookmarkedQuestions = useMemo(
    () => dataset.questions.filter((q) => Boolean(practice.bookmarkedKeys[q.id])),
    [dataset.questions, practice.bookmarkedKeys],
  );

  const activePaper = useMemo(
    () => paperById.get(selectedPaperId) ?? dataset.papers[0],
    [paperById, selectedPaperId, dataset.papers],
  );

  const paperNavInfo = useMemo(() => {
    const idx = dataset.papers.findIndex((p) => p.id === activePaper?.id);
    const safePaperIdx = idx >= 0 ? idx : 0;
    return {
      prevPaper: safePaperIdx > 0 ? dataset.papers[safePaperIdx - 1] : null,
      nextPaper: safePaperIdx < dataset.papers.length - 1 ? dataset.papers[safePaperIdx + 1] : null,
    };
  }, [dataset.papers, activePaper]);

  const gridPapers = useMemo(() => {
    if (activeTrackFilter === 'ALL') return dataset.papers;
    return dataset.papers.filter((p) => p.track === activeTrackFilter);
  }, [dataset.papers, activeTrackFilter]);

  // Raw unfiltered active deck before typeFilter / sectionFilter
  const rawDeckInfo = useMemo<{
    deckId: number;
    code: string;
    title: string;
    questions: StudyQuestion[];
  }>(() => {
    if (bankTab === 'paper') {
      if (!activePaper) return { deckId: 0, code: 'P01', title: '', questions: [] };
      const qs = activePaper.questionIds
        .map((id) => qById.get(id))
        .filter((x): x is StudyQuestion => Boolean(x));
      return {
        deckId: activePaper.id,
        code: activePaper.code,
        title: `${activePaper.code} ${activePaper.titleZh}`,
        questions: qs,
      };
    }
    if (bankTab === 'custom') {
      const qs = customSessionIds
        .map((id) => qById.get(id))
        .filter((x): x is StudyQuestion => Boolean(x));
      return {
        deckId: customSessionId,
        code: 'CUSTOM',
        title: customSessionTitle,
        questions: qs,
      };
    }
    if (bankTab === 'srs') {
      return {
        deckId: -902,
        code: 'SRS',
        title: `SRS 间隔复习队列 共 ${srsDueQuestions.length} 题`,
        questions: srsDueQuestions,
      };
    }
    if (bankTab === 'wrong') {
      return {
        deckId: -900,
        code: 'WRONG',
        title: `错题本重做 共 ${wrongQuestions.length} 题`,
        questions: wrongQuestions,
      };
    }
    if (bankTab === 'bookmark') {
      return {
        deckId: -901,
        code: 'STAR',
        title: `收藏夹精练 共 ${bookmarkedQuestions.length} 题`,
        questions: bookmarkedQuestions,
      };
    }
    return { deckId: 0, code: 'ALL', title: '', questions: [] };
  }, [
    bankTab,
    activePaper,
    qById,
    customSessionIds,
    customSessionId,
    customSessionTitle,
    srsDueQuestions,
    wrongQuestions,
    bookmarkedQuestions,
  ]);

  const typeFilterCounts = useMemo(() => {
    const map: Record<TypeFilter, number> = {
      all: rawDeckInfo.questions.length,
      单选题: 0,
      多选题: 0,
      推导证明题: 0,
      实验诊断题: 0,
    };
    for (const q of rawDeckInfo.questions) {
      map[q.type] = (map[q.type] ?? 0) + 1;
    }
    return map;
  }, [rawDeckInfo.questions]);

  const sectionFilterCounts = useMemo(() => {
    const map: Record<SectionFilter, number> = {
      all: rawDeckInfo.questions.length,
      引言与动机: 0,
      系统建模与假设: 0,
      核心方法与算法: 0,
      定理与严格证明: 0,
      仿真与对比实验: 0,
      实验与补测诊断: 0,
    };
    for (const q of rawDeckInfo.questions) {
      map[q.sectionTag] = (map[q.sectionTag] ?? 0) + 1;
    }
    return map;
  }, [rawDeckInfo.questions]);

  const activeQuestions = useMemo(() => {
    let qs = rawDeckInfo.questions;
    if (typeFilter !== 'all') {
      qs = qs.filter((q) => q.type === typeFilter);
    }
    if (sectionFilter !== 'all') {
      qs = qs.filter((q) => q.sectionTag === sectionFilter);
    }
    return qs;
  }, [rawDeckInfo.questions, typeFilter, sectionFilter]);

  const currentRound = practice.paperRounds[rawDeckInfo.deckId] ?? 1;
  const safeIndex = Math.max(0, Math.min(Math.max(0, activeQuestions.length - 1), curIndex));
  const currentQ = activeQuestions[safeIndex] ?? null;

  // Report quiz focus state for mobile bottom bar
  useEffect(() => {
    onQuizFocusChange?.(bankTab !== 'browse' && activeQuestions.length > 0);
  }, [bankTab, activeQuestions.length, onQuizFocusChange]);

  // Auto-collapse attempt history when switching question
  useEffect(() => {
    setHistoryExpandedId(null);
  }, [currentQ?.id]);

  // Deterministic option shuffling for current question
  const currentShuffled = useMemo(() => {
    if (!currentQ || currentQ.options.length === 0) return null;
    const retryNonce = retryNonceMap[currentQ.id] ?? 0;
    return buildShuffledOptions(
      currentQ.options,
      (o) => o.key,
      (o) => o.text,
      `${rawDeckInfo.deckId}:${currentQ.id}`,
      currentRound,
      retryNonce,
      sessionSalt,
      shuffleEnabled,
    );
  }, [currentQ, rawDeckInfo.deckId, currentRound, retryNonceMap, sessionSalt, shuffleEnabled]);

  const handleToggleShuffle = (next: boolean) => {
    setShuffleEnabled(next);
    try {
      window.localStorage.setItem(SHUFFLE_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
    showToast(next ? '已开启选项自动乱序，每轮重新排布选项顺序' : '已关闭乱序，恢复原题选项顺序');
  };

  // Option selection handler
  const handlePickOption = (q: StudyQuestion, originalKey: string) => {
    const isMulti = q.type === '多选题' || q.answerKeys.length > 1;
    if (practice.submittedKeys[q.id]) return;

    onChangePractice((prev) => {
      const prevPicked = prev.selectedOptions[q.id] ?? [];
      const nextPicked = isMulti
        ? prevPicked.includes(originalKey)
          ? prevPicked.filter((k) => k !== originalKey)
          : [...prevPicked, originalKey].sort()
        : [originalKey];

      const nextState: PracticeState = {
        ...prev,
        selectedOptions: { ...prev.selectedOptions, [q.id]: nextPicked },
      };

      if (quizRuleMode === 'instant' && !isMulti) {
        const correct = arraysEqualAsSets(nextPicked, q.answerKeys);
        const srs = computeNextSrsDue(correct ? 'correct' : 'wrong', prev.srsStreak[q.id] ?? 0);
        nextState.submittedKeys = { ...prev.submittedKeys, [q.id]: true };
        nextState.doneKeys = { ...prev.doneKeys, [q.id]: true };
        nextState.srsNextDue = { ...prev.srsNextDue, [q.id]: srs.nextDue };
        nextState.srsStreak = { ...prev.srsStreak, [q.id]: srs.nextStreak };
        nextState.attemptHistory = {
          ...prev.attemptHistory,
          [q.id]: [
            { ts: Date.now(), mode: 'instant' as const, round: currentRound, selected: nextPicked, isCorrect: correct },
            ...(prev.attemptHistory[q.id] ?? []),
          ].slice(0, 20),
        };
      }
      return nextState;
    });
  };

  const handleSubmitSingleMcq = (q: StudyQuestion) => {
    const picked = practice.selectedOptions[q.id] ?? [];
    if (picked.length === 0 || practice.submittedKeys[q.id]) return;
    const correct = arraysEqualAsSets(picked, q.answerKeys);
    onChangePractice((prev) => {
      const srs = computeNextSrsDue(correct ? 'correct' : 'wrong', prev.srsStreak[q.id] ?? 0);
      return {
        ...prev,
        submittedKeys: { ...prev.submittedKeys, [q.id]: true },
        doneKeys: { ...prev.doneKeys, [q.id]: true },
        srsNextDue: { ...prev.srsNextDue, [q.id]: srs.nextDue },
        srsStreak: { ...prev.srsStreak, [q.id]: srs.nextStreak },
        attemptHistory: {
          ...prev.attemptHistory,
          [q.id]: [
            { ts: Date.now(), mode: quizRuleMode, round: currentRound, selected: picked, isCorrect: correct },
            ...(prev.attemptHistory[q.id] ?? []),
          ].slice(0, 20),
        },
      };
    });
  };

  const handleRateOpen = (q: StudyQuestion, rating: SelfRating) => {
    setShowAnswerMap((m) => ({ ...m, [q.id]: true }));
    onChangePractice((prev) => {
      const outcome = rating === 'mastered' ? 'correct' : rating === 'fuzzy' ? 'fuzzy' : 'wrong';
      const srs = computeNextSrsDue(outcome, prev.srsStreak[q.id] ?? 0);
      return {
        ...prev,
        selfRatings: { ...prev.selfRatings, [q.id]: rating },
        doneKeys: { ...prev.doneKeys, [q.id]: true },
        srsNextDue: { ...prev.srsNextDue, [q.id]: srs.nextDue },
        srsStreak: { ...prev.srsStreak, [q.id]: srs.nextStreak },
        attemptHistory: {
          ...prev.attemptHistory,
          [q.id]: [
            { ts: Date.now(), mode: quizRuleMode, round: currentRound, selfRating: rating },
            ...(prev.attemptHistory[q.id] ?? []),
          ].slice(0, 20),
        },
      };
    });
  };

  const handleResetCurrentQuestion = () => {
    if (!currentQ) return;
    const qid = currentQ.id;
    onChangePractice((prev) => {
      const nextSel = { ...prev.selectedOptions };
      const nextSub = { ...prev.submittedKeys };
      const nextDone = { ...prev.doneKeys };
      const nextRate = { ...prev.selfRatings };
      delete nextSel[qid];
      delete nextSub[qid];
      delete nextDone[qid];
      delete nextRate[qid];
      return {
        ...prev,
        selectedOptions: nextSel,
        submittedKeys: nextSub,
        doneKeys: nextDone,
        selfRatings: nextRate,
      };
    });
    setRetryNonceMap((prev) => ({ ...prev, [qid]: (prev[qid] ?? 0) + 1 }));
    setShowAnswerMap((m) => ({ ...m, [qid]: false }));
    showToast('已重置该题作答记录，可以重新作答');
  };

  const handleStartNewRound = (deckId: number, questions: StudyQuestion[]) => {
    const ids = new Set(questions.map((q) => q.id));
    onChangePractice((prev) => {
      const prune = <T,>(rec: Record<string, T>) => {
        const next: Record<string, T> = {};
        for (const [k, v] of Object.entries(rec)) {
          if (!ids.has(k)) next[k] = v;
        }
        return next;
      };
      const nextRound = (prev.paperRounds[deckId] ?? 1) + 1;
      return {
        ...prev,
        doneKeys: prune(prev.doneKeys),
        selectedOptions: prune(prev.selectedOptions),
        submittedKeys: prune(prev.submittedKeys),
        selfRatings: prune(prev.selfRatings),
        paperRounds: { ...prev.paperRounds, [deckId]: nextRound },
      };
    });
    setShowAnswerMap((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    setLastSubmission(null);
    setCurIndex(0);
    showToast(`已开启第 ${currentRound + 1} 轮重刷`);
  };

  const handleSubmitRoundNow = () => {
    if (activeQuestions.length === 0) return;
    const elapsed =
      quizRuleMode === 'exam' ? Math.max(1, timerDurationMin * 60 - timerRemainingSec) : null;
    setTimerRunning(false);

    let objCorrect = 0;
    let objTotal = 0;
    let openMastered = 0;
    let openRated = 0;
    const wrongIds: string[] = [];

    onChangePractice((prev) => {
      const nextSub = { ...prev.submittedKeys };
      const nextDone = { ...prev.doneKeys };
      const nextDue = { ...prev.srsNextDue };
      const nextStreak = { ...prev.srsStreak };

      for (const q of activeQuestions) {
        if (isMcq(q)) {
          objTotal += 1;
          const picked = prev.selectedOptions[q.id] ?? [];
          nextSub[q.id] = true;
          if (picked.length > 0) nextDone[q.id] = true;
          const ok = arraysEqualAsSets(picked, q.answerKeys);
          if (ok) {
            objCorrect += 1;
          } else {
            wrongIds.push(q.id);
          }
          const srs = computeNextSrsDue(ok ? 'correct' : 'wrong', prev.srsStreak[q.id] ?? 0);
          nextDue[q.id] = srs.nextDue;
          nextStreak[q.id] = srs.nextStreak;
        } else {
          const rt = prev.selfRatings[q.id];
          if (rt) {
            openRated += 1;
            if (rt === 'mastered') openMastered += 1;
            else wrongIds.push(q.id);
          }
        }
      }

      const denom = objTotal + openRated;
      const numer = objCorrect + openMastered;
      const acc = denom > 0 ? Math.round((numer / denom) * 100) : 0;

      const record: PaperSubmission = {
        id: `sub-${Date.now()}`,
        paperId: rawDeckInfo.deckId,
        paperCode: rawDeckInfo.code,
        paperTitle: rawDeckInfo.title,
        round: currentRound,
        totalQuestions: activeQuestions.length,
        ts: Date.now(),
        objectiveCorrect: objCorrect,
        objectiveTotal: objTotal,
        openMastered,
        openRated,
        accuracyPct: acc,
        wrongQuestionIds: wrongIds,
      };
      setLastSubmission(record);
      setLastSubmissionElapsedSec(elapsed);
      return {
        ...prev,
        submittedKeys: nextSub,
        doneKeys: nextDone,
        srsNextDue: nextDue,
        srsStreak: nextStreak,
        paperSubmissions: [...prev.paperSubmissions, record],
      };
    });

    const rev: Record<string, boolean> = {};
    activeQuestions.forEach((q) => {
      rev[q.id] = true;
    });
    setShowAnswerMap((prev) => ({ ...prev, ...rev }));
    setShowDashboard(true);
    showToast(`已结算第 ${currentRound} 轮成绩并记入正确率走势`);
  };
  autoSubmitRef.current = handleSubmitRoundNow;

  // Countdown tick for exam mode
  useEffect(() => {
    if (quizRuleMode !== 'exam' || !timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setTimerRunning(false);
          autoSubmitRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [quizRuleMode, timerRunning]);

  // Keyboard shortcuts: Left/Right switch question, A-D / 1-4 select option
  useEffect(() => {
    if (bankTab === 'browse' || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurIndex((i) => Math.min(activeQuestions.length - 1, i + 1));
        return;
      }

      if (isMcq(currentQ) && currentShuffled && !practice.submittedKeys[currentQ.id]) {
        const upper = e.key.toUpperCase();
        const numMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 };
        let origKey: string | null = null;
        if (upper in currentShuffled.displayToOrig) {
          origKey = currentShuffled.displayToOrig[upper];
        } else if (e.key in numMap) {
          const entry = currentShuffled.entries[numMap[e.key]];
          if (entry) origKey = entry.originalKey;
        }
        if (origKey) {
          e.preventDefault();
          handlePickOption(currentQ, origKey);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankTab, currentQ, currentShuffled, activeQuestions.length, practice.submittedKeys, quizRuleMode, currentRound]);

  // Dashboard & live answer sheet stats
  const dashboardStats = useMemo(() => {
    const subs = practice.paperSubmissions;
    const totalRounds = subs.length;
    const avgAcc =
      totalRounds > 0 ? Math.round(subs.reduce((sum, s) => sum + s.accuracyPct, 0) / totalRounds) : null;
    const bestAcc = totalRounds > 0 ? Math.max(...subs.map((s) => s.accuracyPct)) : null;
    const latestAcc = totalRounds > 0 ? subs[subs.length - 1].accuracyPct : null;

    let totalAttemptedUnique = 0;
    for (const q of dataset.questions) {
      const touched =
        Boolean(practice.doneKeys[q.id]) ||
        Boolean(practice.submittedKeys[q.id]) ||
        Boolean(practice.selfRatings[q.id]) ||
        (practice.attemptHistory[q.id]?.length ?? 0) > 0;
      if (touched) totalAttemptedUnique += 1;
    }

    let deckObjTotal = 0;
    let deckObjDone = 0;
    let deckObjCorrect = 0;
    let deckObjWrong = 0;
    let deckObjPending = 0;
    let deckSubjTotal = 0;
    let deckSubjDone = 0;
    let deckSubjMastered = 0;
    let deckSubjFuzzy = 0;
    let deckSubjMissed = 0;
    let deckSubjUnrated = 0;

    for (const q of activeQuestions) {
      if (isMcq(q)) {
        deckObjTotal += 1;
        const g = getGradeResult(q, practice);
        const picked = (practice.selectedOptions[q.id]?.length ?? 0) > 0;
        if (g === 'correct') {
          deckObjDone += 1;
          deckObjCorrect += 1;
        } else if (g === 'wrong') {
          deckObjDone += 1;
          deckObjWrong += 1;
        } else if (picked) {
          deckObjPending += 1;
        }
      } else {
        deckSubjTotal += 1;
        const r = practice.selfRatings[q.id];
        const hasDraft = (practice.selfDrafts[q.id]?.trim().length ?? 0) > 0;
        const markedDone =
          Boolean(r) ||
          Boolean(practice.doneKeys[q.id]) ||
          hasDraft ||
          Boolean(showAnswerMap[q.id]);
        if (markedDone) deckSubjDone += 1;
        if (r === 'mastered') deckSubjMastered += 1;
        else if (r === 'fuzzy') deckSubjFuzzy += 1;
        else if (r === 'missed') deckSubjMissed += 1;
        else if (markedDone) deckSubjUnrated += 1;
      }
    }

    const deckGradedCorrect = deckObjCorrect + deckSubjMastered;
    const deckGradedWrong = deckObjWrong + deckSubjMissed;
    const deckGradedFuzzy = deckSubjFuzzy;
    const deckGradedTotal = deckGradedCorrect + deckGradedWrong + deckGradedFuzzy;
    const deckLiveAccPct =
      deckGradedTotal > 0 ? Math.round((deckGradedCorrect / deckGradedTotal) * 100) : null;
    const deckTotalDone = deckObjDone + deckObjPending + deckSubjDone;

    return {
      totalRounds,
      avgAcc,
      bestAcc,
      latestAcc,
      totalAttemptedUnique,
      deckObjTotal,
      deckObjDone,
      deckObjCorrect,
      deckObjWrong,
      deckObjPending,
      deckSubjTotal,
      deckSubjDone,
      deckSubjMastered,
      deckSubjFuzzy,
      deckSubjMissed,
      deckSubjUnrated,
      deckGradedCorrect,
      deckGradedWrong,
      deckGradedFuzzy,
      deckLiveAccPct,
      deckTotalDone,
    };
  }, [dataset.questions, practice, activeQuestions, showAnswerMap]);

  const deckWrongQuestions = useMemo(
    () =>
      activeQuestions.filter(
        (q) => getGradeResult(q, practice) === 'wrong' || practice.selfRatings[q.id] === 'missed',
      ),
    [activeQuestions, practice],
  );

  // Weak-spot analysis by type and section
  const weakSpotStats = useMemo(() => {
    type Bucket = {
      key: string;
      label: string;
      total: number;
      attempted: number;
      correct: number;
      wrong: number;
      accPct: number | null;
      questionIds: string[];
      wrongIds: string[];
    };
    const typeMap = new Map<string, Bucket>();
    const secMap = new Map<string, Bucket>();

    const getBucket = (map: Map<string, Bucket>, key: string, label: string): Bucket => {
      let b = map.get(key);
      if (!b) {
        b = { key, label, total: 0, attempted: 0, correct: 0, wrong: 0, accPct: null, questionIds: [], wrongIds: [] };
        map.set(key, b);
      }
      return b;
    };

    for (const q of dataset.questions) {
      const tb = getBucket(typeMap, q.type, q.type);
      const sb = getBucket(secMap, q.sectionTag, q.sectionTag);
      const grade = getGradeResult(q, practice);
      const rating = practice.selfRatings[q.id];
      const isOk = grade === 'correct' || rating === 'mastered';
      const isErr = grade === 'wrong' || rating === 'missed' || rating === 'fuzzy';
      for (const b of [tb, sb]) {
        b.total += 1;
        b.questionIds.push(q.id);
        if (isOk) {
          b.attempted += 1;
          b.correct += 1;
        } else if (isErr) {
          b.attempted += 1;
          b.wrong += 1;
          b.wrongIds.push(q.id);
        }
      }
    }

    const finalize = (map: Map<string, Bucket>) =>
      Array.from(map.values())
        .map((b) => ({
          ...b,
          accPct: b.attempted > 0 ? Math.round((b.correct / b.attempted) * 100) : null,
        }))
        .sort((a, b) => {
          if (a.accPct !== null && b.accPct !== null) return a.accPct - b.accPct;
          if (a.accPct !== null) return -1;
          if (b.accPct !== null) return 1;
          return b.total - a.total;
        });

    return {
      byType: finalize(typeMap),
      bySection: finalize(secMap),
    };
  }, [dataset.questions, practice]);

  const handleDrillIds = (ids: string[], title: string, returnToBrowse = false) => {
    const valid = ids.filter((id) => qById.has(id));
    if (valid.length === 0) return;
    const nextSid = customSessionId + 1;
    setCustomSessionId(nextSid);
    setCustomSessionIds(valid);
    setCustomSessionTitle(title);
    setTypeFilter('all');
    setSectionFilter('all');
    setBrowseReturnActive(returnToBrowse);
    setBankTab('custom');
    setCurIndex(0);
    setLastSubmission(null);
    window.setTimeout(() => {
      quizAreaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleGenerateCustomQuiz = () => {
    const trackSet = new Set(customTracks);
    const secSet = new Set(customSections);
    let pool = dataset.questions.filter((q) => {
      const paper = paperById.get(q.paperId);
      if (paper && !trackSet.has(paper.track)) return false;
      if (!secSet.has(q.sectionTag)) return false;
      if (customOnlyMcq && !isMcq(q)) return false;
      return true;
    });
    if (customShuffle) {
      pool = shuffleArray(pool);
    }
    const picked = customCount > 0 ? pool.slice(0, customCount) : pool;
    if (picked.length === 0) {
      showToast('当前条件没有匹配到题目，请放宽专题或板块筛选');
      return;
    }
    handleDrillIds(
      picked.map((q) => q.id),
      `自由组卷 共 ${picked.length} 题`,
      false,
    );
    showToast(`已生成自由组卷，共 ${picked.length} 道题`);
  };

  const handleExportWrongBook = () => {
    if (wrongQuestions.length === 0) {
      showToast('错题本当前为空，暂无可导出内容');
      return;
    }
    const md = buildWrongBookMarkdown(wrongQuestions, practice);
    downloadTextFile(`aerial-control-wrong-book-${new Date().toISOString().slice(0, 10)}.md`, md);
    showToast(`已导出错题本 Markdown，共 ${wrongQuestions.length} 题`);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(practice, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aerial-control-study-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast('已导出本地刷题进度与笔记备份 JSON');
  };

  const handleImportBackup: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<PracticeState>;
        onChangePractice((prev) => ({
          ...prev,
          ...parsed,
          paperRounds: parsed.paperRounds ?? prev.paperRounds,
          paperSubmissions: parsed.paperSubmissions ?? prev.paperSubmissions,
        }));
        showToast('已导入刷题进度备份');
      } catch {
        showToast('备份文件格式无效，导入失败');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopyTutorPrompt = async () => {
    if (!currentQ) return;
    const text = buildTutorPrompt(currentQ, practice);
    try {
      await navigator.clipboard.writeText(text);
      showToast('已复制精讲提问词到剪贴板');
    } catch {
      showToast('复制失败，请检查浏览器剪贴板权限');
    }
  };

  const handleCaptureQuestionShot = (
    targetEl: HTMLElement | null,
    keyId: string,
    fileLabel: string,
  ) => {
    if (!targetEl || capturingKey) return;
    setCapturingKey(keyId);
    // Call synchronously inside click handler so Promise-backed ClipboardItem keeps user-gesture activation
    void captureAndCopyQuestionImage(targetEl, { fileName: fileLabel })
      .then((res) => {
        setCapturedKey(keyId);
        window.setTimeout(() => {
          setCapturedKey((prev) => (prev === keyId ? null : prev));
        }, 2200);
        if (res.method === 'clipboard') {
          showToast('已截图并写入剪贴板，含题干、选项与作答且不含解析，可直接粘贴');
        } else {
          showToast('当前环境限制剪贴板写图，已自动下载不含解析的 PNG 截图');
        }
      })
      .catch(() => {
        showToast('截图生成失败，请刷新页面后重试');
      })
      .finally(() => {
        setCapturingKey((prev) => (prev === keyId ? null : prev));
      });
  };

  const openProvenance = (anchor: ProvenanceAnchor, initialMode: 'clip' | 'full') => {
    onOpenDrawer({
      docId: anchor.docId,
      page: anchor.page,
      x0: anchor.x0,
      y0: anchor.y0,
      x1: anchor.x1,
      y1: anchor.y1,
      highlights: anchor.highlights,
      initialMode,
      role: anchor.role,
      section: anchor.section,
      whyRelevant: anchor.whyRelevant,
      quote: anchor.quote,
      highlightPhrase: anchor.highlightPhrase,
    });
  };

  // Browse list & filter counts
  const browseFilterCounts = useMemo(() => {
    let wrong = 0;
    let bookmarked = 0;
    let textbook = 0;
    let diag = 0;
    for (const q of dataset.questions) {
      if (isCurrentlyWrong(q, practice)) wrong += 1;
      if (practice.bookmarkedKeys[q.id]) bookmarked += 1;
      if (q.provenance.some((p) => p.role === '权威教材讲义')) textbook += 1;
      if (q.type === '实验诊断题' || q.sectionTag === '实验与补测诊断') diag += 1;
    }
    return { wrong, bookmarked, textbook, diag };
  }, [dataset.questions, practice]);

  const browseList = useMemo(() => {
    const kw = browseQuery.trim().toLowerCase();
    return dataset.questions.filter((q) => {
      if (browseTrack !== 'ALL') {
        const paper = paperById.get(q.paperId);
        if (!paper || paper.track !== browseTrack) return false;
      }
      if (browseSection !== 'all' && q.sectionTag !== browseSection) return false;
      if (browseType !== 'all' && q.type !== browseType) return false;
      if (browseOnlyWrong && !isCurrentlyWrong(q, practice)) return false;
      if (browseOnlyBookmarked && !practice.bookmarkedKeys[q.id]) return false;
      if (browseOnlyTextbook && !q.provenance.some((p) => p.role === '权威教材讲义')) return false;
      if (browseOnlyDiag && q.type !== '实验诊断题' && q.sectionTag !== '实验与补测诊断') return false;
      if (!kw) return true;
      return (
        q.id.toLowerCase().includes(kw) ||
        q.paperCode.toLowerCase().includes(kw) ||
        q.title.toLowerCase().includes(kw) ||
        q.stemMarkdown.toLowerCase().includes(kw) ||
        q.answerMarkdown.toLowerCase().includes(kw) ||
        q.proofNode.toLowerCase().includes(kw) ||
        q.provenance.some(
          (p) =>
            p.docTitle.toLowerCase().includes(kw) ||
            p.quote.toLowerCase().includes(kw) ||
            p.section.toLowerCase().includes(kw),
        )
      );
    });
  }, [
    dataset.questions,
    paperById,
    browseTrack,
    browseSection,
    browseType,
    browseOnlyWrong,
    browseOnlyBookmarked,
    browseOnlyTextbook,
    browseOnlyDiag,
    browseQuery,
    practice,
  ]);

  const mcqTotalCount =
    (dataset.summary.typeCounts['单选题'] ?? 0) + (dataset.summary.typeCounts['多选题'] ?? 0);

  const renderAnswerSheet = (onSelectCell?: () => void) => {
    const totalPct =
      activeQuestions.length > 0
        ? Math.round((dashboardStats.deckTotalDone / activeQuestions.length) * 100)
        : 0;

    return (
      <div className="sheet-card">
        <div className="sheet-card__head">
          <div>
            <strong>答题卡</strong>
            <span className="sheet-card__sub mono">
              {activeQuestions.length} 题 | 第 {currentRound} 轮
            </span>
          </div>
          {activeQuestions.length > 0 && (
            <span className="badge badge--accent mono">
              已做 {dashboardStats.deckTotalDone}/{activeQuestions.length}
            </span>
          )}
        </div>

        {activeQuestions.length > 0 && (
          <div className="sheet-live-acc mono" aria-label="当前队列实时正确率">
            <span className="sheet-live-acc__ok">对 {dashboardStats.deckGradedCorrect} 题</span>
            <span className="sheet-live-acc__sep">|</span>
            <span className="sheet-live-acc__err">错 {dashboardStats.deckGradedWrong} 题</span>
            {dashboardStats.deckGradedFuzzy > 0 && (
              <>
                <span className="sheet-live-acc__sep">|</span>
                <span className="sheet-live-acc__fuzzy">模糊 {dashboardStats.deckGradedFuzzy}</span>
              </>
            )}
            <strong
              className={
                dashboardStats.deckLiveAccPct === null
                  ? 'sheet-live-acc__pct'
                  : dashboardStats.deckLiveAccPct >= 80
                    ? 'sheet-live-acc__pct sheet-live-acc__pct--good'
                    : dashboardStats.deckLiveAccPct >= 60
                      ? 'sheet-live-acc__pct sheet-live-acc__pct--mid'
                      : 'sheet-live-acc__pct sheet-live-acc__pct--bad'
              }
            >
              实时 {dashboardStats.deckLiveAccPct !== null ? `${dashboardStats.deckLiveAccPct}%` : '—'}
            </strong>
          </div>
        )}

        {activeQuestions.length > 0 && (
          <div className="sheet-progress">
            <div className="mini-progress mini-progress--md">
              <span className="mini-progress__fill" style={{ width: `${totalPct}%` }} />
            </div>
            {(dashboardStats.deckSubjTotal > 0 || dashboardStats.deckObjPending > 0) && (
              <div className="sheet-progress__meta mono">
                {dashboardStats.deckObjTotal > 0 && (
                  <span>
                    选择 {dashboardStats.deckObjDone + dashboardStats.deckObjPending}/{dashboardStats.deckObjTotal}
                    {dashboardStats.deckObjDone > 0 || dashboardStats.deckObjPending > 0
                      ? ` | 对 ${dashboardStats.deckObjCorrect} 错 ${dashboardStats.deckObjWrong}${dashboardStats.deckObjPending > 0 ? ` 待交 ${dashboardStats.deckObjPending}` : ''}`
                      : ''}
                  </span>
                )}
                {dashboardStats.deckSubjTotal > 0 && (
                  <span>
                    解答 {dashboardStats.deckSubjDone}/{dashboardStats.deckSubjTotal}
                    {dashboardStats.deckSubjDone > 0
                      ? ` | 掌握 ${dashboardStats.deckSubjMastered} 模糊 ${dashboardStats.deckSubjFuzzy} 不会 ${dashboardStats.deckSubjMissed}${dashboardStats.deckSubjUnrated > 0 ? ` 待评 ${dashboardStats.deckSubjUnrated}` : ''}`
                      : ''}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        <div className="sheet-grid">
          {activeQuestions.map((q, idx) => {
            const obj = isMcq(q);
            const grade = getGradeResult(q, practice);
            const picked = (practice.selectedOptions[q.id]?.length ?? 0) > 0;
            const rating = practice.selfRatings[q.id];
            const hasDraft = (practice.selfDrafts[q.id]?.trim().length ?? 0) > 0;
            const isViewed = Boolean(showAnswerMap[q.id]);
            const isSubjDoneRaw = !obj && (Boolean(practice.doneKeys[q.id]) || hasDraft || isViewed);

            const isOk = grade === 'correct' || rating === 'mastered';
            const isWrong = grade === 'wrong' || rating === 'missed';
            const isFuzzy = !isOk && !isWrong && rating === 'fuzzy';
            const isSubjDone = !isOk && !isWrong && !isFuzzy && isSubjDoneRaw;
            const isPending = !isOk && !isWrong && !isFuzzy && !isSubjDone && picked;
            const isCurrent = idx === safeIndex;
            const isStarred = Boolean(practice.bookmarkedKeys[q.id]);

            let cls = 'sheet-cell mono';
            if (isCurrent) cls += ' sheet-cell--active';
            if (isOk) cls += ' sheet-cell--ok';
            else if (isWrong) cls += ' sheet-cell--wrong';
            else if (isFuzzy) cls += ' sheet-cell--fuzzy';
            else if (isSubjDone) cls += ' sheet-cell--done';
            else if (isPending) cls += ' sheet-cell--picked';

            const statusLabel = isOk
              ? obj
                ? '正确'
                : '已掌握'
              : isWrong
                ? obj
                  ? '错误'
                  : '不会'
                : isFuzzy
                  ? '模糊'
                  : isSubjDone
                    ? '已作答'
                    : isPending
                      ? '已选待交'
                      : '未作答';

            return (
              <button
                key={q.id}
                type="button"
                className={cls}
                onClick={() => {
                  setCurIndex(idx);
                  onSelectCell?.();
                }}
                aria-label={`第 ${idx + 1} 题 ${q.id} ${q.type} ${statusLabel}`}
                title={`第 ${idx + 1} 题 ${q.id} | ${q.type} | ${statusLabel}${isStarred ? ' | 已收藏' : ''}`}
              >
                <span className="sheet-cell__num">{idx + 1}</span>
                {isOk && <Check size={10} className="sheet-cell__mark" aria-hidden="true" />}
                {isWrong && <X size={10} className="sheet-cell__mark" aria-hidden="true" />}
                {isFuzzy && (
                  <span className="sheet-cell__glyph" aria-hidden="true">
                    ~
                  </span>
                )}
                {isSubjDone && (
                  <span className="sheet-cell__glyph sheet-cell__glyph--done" aria-hidden="true">
                    ✎
                  </span>
                )}
                {isPending && <span className="sheet-cell__dot" aria-hidden="true" />}
                {isStarred && <span className="sheet-cell__star" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <div className="sheet-legend" aria-label="答题卡状态图例">
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--ok">✓</span>正确/掌握
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--wrong">✕</span>错误/不会
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--fuzzy">~</span>模糊
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--done">✎</span>已作答
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--picked">•</span>待交
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--cur" />当前
          </span>
        </div>

        <div className="sheet-actions">
          <button
            type="button"
            className="btn btn--primary btn--full"
            onClick={() => {
              handleSubmitRoundNow();
              onSelectCell?.();
            }}
          >
            <Send size={15} aria-hidden="true" />
            <span>{quizRuleMode === 'exam' ? '整卷交卷并计分' : '结算并记入历次正确率'}</span>
          </button>

          {bankTab !== 'wrong' && deckWrongQuestions.length > 0 && (
            <button
              type="button"
              className="btn btn--accent-outline btn--full"
              onClick={() => {
                handleDrillIds(
                  deckWrongQuestions.map((q) => q.id),
                  `错题重做 ${rawDeckInfo.code} 共 ${deckWrongQuestions.length} 题`,
                  false,
                );
                onSelectCell?.();
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>重做错题 {deckWrongQuestions.length} 题</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn--secondary btn--full"
            onClick={() => {
              handleStartNewRound(rawDeckInfo.deckId, activeQuestions);
              onSelectCell?.();
            }}
          >
            <Play size={14} aria-hidden="true" />
            <span>开第 {currentRound + 1} 轮重刷</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="mock-page">
      <ToastNotice message={toastMsg} />

      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        className="visually-hidden"
        onChange={handleImportBackup}
      />

      {/* 5-Card Architectural KPI Strip matching ds-exam-studio */}
      <section className="optics-kpi-grid" aria-label="刷题进度统计">
        <div className="optics-kpi-card">
          <span className="optics-kpi-card__label">题库总规模</span>
          <strong className="optics-kpi-card__val mono">{dataset.summary.totalQuestions}</strong>
          <span className="optics-kpi-card__sub">
            {dataset.summary.totalPapers} 篇主稿与文献 | 自动判分 {mcqTotalCount} 题
          </span>
        </div>
        <div className="optics-kpi-card">
          <span className="optics-kpi-card__label">已练习进度</span>
          <strong className="optics-kpi-card__val mono">
            {dashboardStats.totalAttemptedUnique} / {dataset.summary.totalQuestions}
          </strong>
          <span className="optics-kpi-card__sub">
            完成率 {Math.round((dashboardStats.totalAttemptedUnique / Math.max(1, dataset.summary.totalQuestions)) * 100)}% | 已交 {dashboardStats.totalRounds} 轮
          </span>
        </div>
        <div className="optics-kpi-card">
          <span className="optics-kpi-card__label">最近与最高正确率</span>
          <strong className="optics-kpi-card__val mono">
            {dashboardStats.latestAcc !== null ? `${dashboardStats.latestAcc}%` : '—'}
          </strong>
          <span className="optics-kpi-card__sub">
            {dashboardStats.avgAcc !== null
              ? `均 ${dashboardStats.avgAcc}% | 最高 ${dashboardStats.bestAcc}%`
              : '完成首轮交卷后记录走势'}
          </span>
        </div>
        <div className="optics-kpi-card">
          <span className="optics-kpi-card__label">错题与待复习</span>
          <strong className="optics-kpi-card__val mono">{wrongQuestions.length}</strong>
          <span className="optics-kpi-card__sub">
            SRS 到期 {srsDueQuestions.length} 题 | 收藏 {bookmarkedQuestions.length} 题
          </span>
        </div>
        <div className="optics-kpi-card">
          <span className="optics-kpi-card__label">原件高亮实证</span>
          <strong className="optics-kpi-card__val mono">{dataset.summary.totalProvenanceLinks}</strong>
          <span className="optics-kpi-card__sub">
            覆盖 {dataset.summary.uniqueDocsCited} 份共 {dataset.summary.totalPages} 页加密原件
          </span>
        </div>
      </section>

      {/* Collapsible Accuracy Trend & Weak-Spot Dashboard */}
      {showDashboard && (
        <section className="dashboard-panel" aria-label="刷题统计与正确率走势">
          <div className="dashboard-panel__chart">
            <AccuracyTrendChart
              submissions={practice.paperSubmissions}
              onStartFirstRound={() => {
                setBankTab('paper');
                quizAreaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />

            <div className="weak-analysis-grid" aria-label="题型与板块薄弱项分析">
              <div className="weak-panel">
                <div className="weak-panel__head">
                  <strong>按题型正确率分析</strong>
                  <span className="weak-panel__hint">优先专练薄弱题型</span>
                </div>
                <div className="weak-panel__list">
                  {weakSpotStats.byType.map((row) => (
                    <div key={row.key} className="weak-row">
                      <div className="weak-row__main">
                        <span className="weak-row__label">{row.label}</span>
                        <span className="weak-row__meta mono">
                          {row.attempted > 0
                            ? `对 ${row.correct}/${row.attempted} | ${row.accPct}% | 共 ${row.total} 题`
                            : `未作答 | 共 ${row.total} 题`}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => {
                          const rest = shuffleArray(row.questionIds.filter((id) => !row.wrongIds.includes(id)));
                          const picked = [...row.wrongIds, ...rest].slice(0, 20);
                          handleDrillIds(picked, `专练 ${row.label} 共 ${picked.length} 题`, false);
                        }}
                      >
                        专练这一类
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="weak-panel">
                <div className="weak-panel__head">
                  <strong>按板块正确率分析</strong>
                  <span className="weak-panel__hint">按正确率从低到高排序</span>
                </div>
                <div className="weak-panel__list">
                  {weakSpotStats.bySection.map((row) => (
                    <div key={row.key} className="weak-row">
                      <div className="weak-row__main">
                        <span className="weak-row__label">{row.label}</span>
                        <span className="weak-row__meta mono">
                          {row.attempted > 0
                            ? `对 ${row.correct}/${row.attempted} | ${row.accPct}% | 共 ${row.total} 题`
                            : `未作答 | 共 ${row.total} 题`}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => {
                          const rest = shuffleArray(row.questionIds.filter((id) => !row.wrongIds.includes(id)));
                          const picked = [...row.wrongIds, ...rest].slice(0, 20);
                          handleDrillIds(picked, `专练 ${row.label} 共 ${picked.length} 题`, false);
                        }}
                      >
                        专练这一类
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {practice.paperSubmissions.length > 0 && (
              <div className="table-scroll" style={{ marginTop: 'var(--space-4)' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>时间</th>
                      <th>论文或组卷</th>
                      <th>轮次</th>
                      <th>答对与总题</th>
                      <th>正确率</th>
                      <th>错题</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...practice.paperSubmissions]
                      .reverse()
                      .slice(0, 12)
                      .map((sub) => {
                        const pctCls =
                          sub.accuracyPct >= 85
                            ? 'badge badge--success'
                            : sub.accuracyPct >= 60
                              ? 'badge badge--accent'
                              : 'badge badge--error';
                        const isExpanded = expandedSubId === sub.id;
                        return (
                          <tr key={sub.id}>
                            <td className="mono">{formatTime(sub.ts)}</td>
                            <td>
                              <strong>{sub.paperTitle}</strong>
                            </td>
                            <td className="mono">第 {sub.round} 轮</td>
                            <td className="mono">
                              {sub.objectiveCorrect}/{sub.objectiveTotal}
                              {sub.openRated > 0 ? ` | 解答 ${sub.openMastered}/${sub.openRated}` : ''}
                            </td>
                            <td>
                              <span className={`${pctCls} mono`}>{sub.accuracyPct}%</span>
                            </td>
                            <td className="mono">{sub.wrongQuestionIds.length} 题</td>
                            <td>
                              <div className="btn-group">
                                {sub.wrongQuestionIds.length > 0 && (
                                  <button
                                    type="button"
                                    className="btn btn--secondary btn--xs"
                                    onClick={() =>
                                      handleDrillIds(
                                        sub.wrongQuestionIds,
                                        `重刷错题 ${sub.paperCode} 第 ${sub.round} 轮`,
                                        false,
                                      )
                                    }
                                  >
                                    重刷 {sub.wrongQuestionIds.length} 错题
                                  </button>
                                )}
                                {sub.wrongQuestionIds.length > 0 && (
                                  <button
                                    type="button"
                                    className="btn btn--ghost btn--xs"
                                    onClick={() => setExpandedSubId(isExpanded ? null : sub.id)}
                                  >
                                    {isExpanded ? '收起' : '预览'}
                                  </button>
                                )}
                              </div>
                              {isExpanded && (
                                <div className="sub-wrong-preview">
                                  {sub.wrongQuestionIds.slice(0, 8).map((wid) => {
                                    const wq = qById.get(wid);
                                    if (!wq) return null;
                                    return (
                                      <div key={wid} className="sub-wrong-item">
                                        <span>
                                          [{wq.id}] {wq.title}
                                        </span>
                                        <span className="badge badge--success">
                                          标答 {wq.answerKeys.join('') || '见解析'}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Unified Framed Sub-Tab & Controls Panel matching ds-exam-studio */}
      <section className="optics-bank-toolbar" ref={quizAreaRef} aria-label="刷题模式与操作栏">
        <div className="optics-subtab-bar" role="tablist" aria-label="刷题入口模式">
          {(
            [
              ['paper', '按论文刷题', dataset.papers.length],
              ['custom', '自由组卷', null],
              ['srs', 'SRS 复习', srsDueQuestions.length],
              ['wrong', '错题本', wrongQuestions.length],
              ['bookmark', '收藏夹', bookmarkedQuestions.length],
              ['browse', '全库检索', dataset.summary.totalQuestions],
            ] as Array<[BankTab, string, number | null]>
          ).map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              role="tab"
              className={bankTab === id ? 'optics-subtab optics-subtab--active' : 'optics-subtab'}
              aria-selected={bankTab === id}
              onClick={() => {
                setBankTab(id);
                setBrowseReturnActive(false);
                if (id !== 'browse') {
                  setTypeFilter('all');
                  setSectionFilter('all');
                  setCurIndex(0);
                  setLastSubmission(null);
                }
              }}
            >
              <span>{label}</span>
              {count !== null && <span className="optics-pill-num mono">{count}</span>}
            </button>
          ))}
        </div>

        <div className="optics-toolbar-right">
          {bankTab !== 'browse' && (
            <div className="segmented" role="group" aria-label="判分方式">
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={quizRuleMode === 'instant'}
                onClick={() => setQuizRuleMode('instant')}
              >
                即时判分
              </button>
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={quizRuleMode === 'exam'}
                onClick={() => setQuizRuleMode('exam')}
              >
                整卷模考
              </button>
            </div>
          )}

          <button
            type="button"
            className={showDashboard ? 'btn btn--primary btn--sm' : 'btn btn--secondary btn--sm'}
            onClick={() => setShowDashboard((v) => !v)}
          >
            <TrendingUp size={14} aria-hidden="true" />
            <span>{showDashboard ? '收起走势' : `走势 ${dashboardStats.totalRounds}`}</span>
          </button>

          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleExportWrongBook}
            title="导出错题本 Markdown"
          >
            <FileDown size={14} aria-hidden="true" />
            <span>错题导出</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleExportBackup}
            title="导出本地进度备份 JSON"
          >
            <Download size={14} aria-hidden="true" />
            <span>导出进度</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => importInputRef.current?.click()}
            title="导入本地进度备份 JSON"
          >
            <Upload size={14} aria-hidden="true" />
            <span>导入进度</span>
          </button>
          <UsageTipPopover summary="支持即时判分与整卷模考双模式，键盘 A 至 D 或 1 至 4 快速选答，左右方向键切换上一题与下一题。右侧答题卡实时显示各题作答状态，点击任意题号直接跳题。" />
        </div>
      </section>

      {/* Mode A: Architectural Paper Selector Bar + Combobox + Prev/Next Paper + Collapsible Grid */}
      {bankTab === 'paper' && activePaper && (
        <section className="optics-paper-panel" aria-label="论文与文献选择面板">
          <div className="optics-paper-bar">
            <div className="paper-picker-nav">
              <button
                type="button"
                className="btn btn--secondary btn--sm paper-picker-nav__step"
                disabled={!paperNavInfo.prevPaper}
                title={paperNavInfo.prevPaper ? `切到上一篇 ${paperNavInfo.prevPaper.code}` : '已是第一篇'}
                onClick={() => {
                  if (!paperNavInfo.prevPaper) return;
                  setSelectedPaperId(paperNavInfo.prevPaper.id);
                  setCurIndex(0);
                  setLastSubmission(null);
                }}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>上一篇</span>
              </button>

              <div className="paper-picker-bar__combo">
                <PaperCombobox
                  papers={dataset.papers}
                  selectedPaperId={activePaper.id}
                  paperRounds={practice.paperRounds}
                  onSelectPaper={(id) => {
                    setSelectedPaperId(id);
                    setCurIndex(0);
                    setLastSubmission(null);
                  }}
                />
              </div>

              <button
                type="button"
                className="btn btn--secondary btn--sm paper-picker-nav__step"
                disabled={!paperNavInfo.nextPaper}
                title={paperNavInfo.nextPaper ? `切到下一篇 ${paperNavInfo.nextPaper.code}` : '已是最后一篇'}
                onClick={() => {
                  if (!paperNavInfo.nextPaper) return;
                  setSelectedPaperId(paperNavInfo.nextPaper.id);
                  setCurIndex(0);
                  setLastSubmission(null);
                }}
              >
                <span>下一篇</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="btn-group">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() =>
                  onOpenDrawer({
                    docId: activePaper.docId,
                    page: 1,
                    initialMode: 'full',
                    role: roleForCode(activePaper.code),
                    whyRelevant: activePaper.coreTakeaway,
                  })
                }
              >
                <FileText size={14} aria-hidden="true" />
                <span>查看原件 PDF</span>
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setOutlineExpanded((v) => !v)}
              >
                {outlineExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                <span>{outlineExpanded ? '收起摘要与定理目录' : '展开摘要与定理目录'}</span>
              </button>
              <button
                type="button"
                className={paperGridOpen ? 'btn btn--primary btn--sm' : 'btn btn--secondary btn--sm'}
                onClick={() => setPaperGridOpen((v) => !v)}
              >
                <Grid2x2 size={14} aria-hidden="true" />
                <span>{paperGridOpen ? '收起论文网格' : `展开 ${dataset.papers.length} 篇目录网格`}</span>
              </button>
            </div>
          </div>

          {outlineExpanded && (
            <div className="paper-dossier-strip">
              <div className="paper-dossier-strip__head">
                <span className="optics-paper-card__code mono">{activePaper.code}</span>
                <strong className="paper-dossier-strip__title">{activePaper.titleEn}</strong>
                <span className="meta-chip mono">
                  {activePaper.venue} {activePaper.year} | {activePaper.pages} 页
                </span>
              </div>
              <p className="paper-dossier-strip__takeaway">{activePaper.coreTakeaway}</p>
              {activePaper.proofOutline.length > 0 && (
                <div className="outline-strip__pills">
                  {activePaper.proofOutline.map((node, idx) => (
                    <button
                      key={`${activePaper.code}-node-${idx}`}
                      type="button"
                      className="outline-pill"
                      title={node.summary}
                      onClick={() =>
                        onOpenDrawer({
                          docId: activePaper.docId,
                          page: node.page,
                          initialMode: 'full',
                          role: roleForCode(activePaper.code),
                          section: node.label,
                          whyRelevant: node.summary,
                        })
                      }
                    >
                      <span>{node.label}</span>
                      <span className="mono outline-pill__pg">p.{node.page}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {paperGridOpen && (
            <>
              <ScrollStrip role="group" ariaLabel="按研究方向筛选论文网格">
                <button
                  type="button"
                  className={activeTrackFilter === 'ALL' ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                  onClick={() => setActiveTrackFilter('ALL')}
                >
                  <span>全部 {dataset.papers.length} 篇</span>
                </button>
                {dataset.summary.tracks.map((tr) => (
                  <button
                    key={tr.name}
                    type="button"
                    className={activeTrackFilter === tr.name ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                    onClick={() => setActiveTrackFilter(tr.name)}
                  >
                    <span>{tr.name}</span>
                    <span className="chip__count mono">{tr.count}</span>
                  </button>
                ))}
              </ScrollStrip>

              <div className="optics-paper-grid" role="list" aria-label="全部论文与文献目录网格">
                {gridPapers.map((paper) => {
                  const pqs = paper.questionIds
                    .map((id) => qById.get(id))
                    .filter((q): q is StudyQuestion => Boolean(q));
                  const done = pqs.filter(
                    (q) =>
                      Boolean(practice.doneKeys[q.id]) ||
                      Boolean(practice.submittedKeys[q.id]) ||
                      Boolean(practice.selfRatings[q.id]),
                  ).length;
                  const pct = Math.round((done / Math.max(1, paper.questionCount)) * 100);
                  const active = paper.id === activePaper.id;
                  const round = practice.paperRounds[paper.id] ?? 1;
                  return (
                    <button
                      key={paper.id}
                      type="button"
                      role="listitem"
                      className={active ? 'optics-paper-card optics-paper-card--active' : 'optics-paper-card'}
                      onClick={() => {
                        setSelectedPaperId(paper.id);
                        setCurIndex(0);
                        setLastSubmission(null);
                      }}
                    >
                      <div className="optics-paper-card__top">
                        <span className="optics-paper-card__code mono">{paper.code}</span>
                        <span className="optics-paper-card__tag mono">
                          第 {round} 轮 | {paper.year} / {paper.pages}p
                        </span>
                      </div>
                      <strong className="optics-paper-card__title">{paper.titleZh}</strong>
                      <div className="optics-paper-card__foot mono">
                        <span>
                          {done}/{paper.questionCount} 题 | 选 {paper.mcqCount} 解 {paper.openCount}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="optics-paper-card__bar">
                        <div className="optics-paper-card__fill" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {/* Mode B: Custom Quiz Generator */}
      {bankTab === 'custom' && (
        <section className="surface-card custom-gen-card" aria-label="自由组卷设置">
          <div className="content-section__head">
            <h3 className="custom-gen-card__title">按研究专题与证明板块自定义组卷</h3>
            <button type="button" className="btn btn--primary btn--sm" onClick={handleGenerateCustomQuiz}>
              <Shuffle size={14} aria-hidden="true" />
              <span>生成新一轮练习卷</span>
            </button>
          </div>

          <ScrollStrip role="group" ariaLabel="选择抽题专题">
            <button
              type="button"
              className={customTracks.length === allTrackNames.length ? 'chip chip--active' : 'chip'}
              onClick={() => setCustomTracks(allTrackNames)}
            >
              全选专题
            </button>
            {allTrackNames.map((tr) => {
              const on = customTracks.includes(tr);
              return (
                <button
                  key={tr}
                  type="button"
                  className={on ? 'chip chip--active' : 'chip'}
                  aria-pressed={on}
                  onClick={() =>
                    setCustomTracks((prev) =>
                      on ? (prev.length > 1 ? prev.filter((x) => x !== tr) : prev) : [...prev, tr],
                    )
                  }
                >
                  {tr}
                </button>
              );
            })}
          </ScrollStrip>

          <ScrollStrip role="group" ariaLabel="选择抽题板块">
            <button
              type="button"
              className={customSections.length === ALL_SECTION_TAGS.length ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              onClick={() => setCustomSections(ALL_SECTION_TAGS)}
            >
              全选六大板块
            </button>
            {ALL_SECTION_TAGS.map((sec) => {
              const on = customSections.includes(sec);
              return (
                <button
                  key={sec}
                  type="button"
                  className={on ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                  aria-pressed={on}
                  onClick={() =>
                    setCustomSections((prev) =>
                      on ? (prev.length > 1 ? prev.filter((x) => x !== sec) : prev) : [...prev, sec],
                    )
                  }
                >
                  {sec}
                </button>
              );
            })}
          </ScrollStrip>

          <div className="custom-quiz-controls">
            <ToggleSwitch checked={customOnlyMcq} onChange={setCustomOnlyMcq} label="仅抽选择题自动判分" />
            <ToggleSwitch checked={customShuffle} onChange={setCustomShuffle} label="随机打乱题序" />
            <div className="btn-group">
              <span className="section-hint">题量：</span>
              {[10, 20, 30, 50, 0].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  className={customCount === cnt ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                  onClick={() => setCustomCount(cnt)}
                >
                  {cnt === 0 ? '全部' : `${cnt} 题`}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Permanent Type & Section Filter Bar + Visible Toggle Switches matching ds-exam-studio */}
      {bankTab !== 'browse' && (
        <div className="type-filter-bar" aria-label="题型筛选、板块筛选与选项乱序控制">
          <ScrollStrip role="group" ariaLabel="按题型筛选当前队列" className="type-filter-bar__strip">
            {(
              [
                ['all', '全部题型'],
                ['单选题', '单选题'],
                ['多选题', '多选题'],
                ['推导证明题', '推导证明题'],
                ['实验诊断题', '实验诊断题'],
              ] as Array<[TypeFilter, string]>
            )
              .filter(([key]) => key === 'all' || typeFilterCounts[key] > 0 || typeFilter === key)
              .map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={typeFilter === key ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                  aria-pressed={typeFilter === key}
                  onClick={() => {
                    setTypeFilter(key);
                    setCurIndex(0);
                  }}
                >
                  <span>{label}</span>
                  <span className="chip__count mono">{typeFilterCounts[key]}</span>
                </button>
              ))}
          </ScrollStrip>

          <div className="type-filter-bar__right">
            <select
              className="select-input"
              aria-label="按板块筛选当前队列"
              value={sectionFilter}
              onChange={(e) => {
                setSectionFilter(e.target.value as SectionFilter);
                setCurIndex(0);
              }}
            >
              <option value="all">全部板块 {sectionFilterCounts.all}</option>
              {ALL_SECTION_TAGS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec} {sectionFilterCounts[sec]}
                </option>
              ))}
            </select>

            <ToggleSwitch
              id="option-shuffle-switch"
              checked={shuffleEnabled}
              onChange={handleToggleShuffle}
              label="选项自动乱序"
            />
            <ToggleSwitch
              id="evidence-always-switch"
              checked={evidenceAlways}
              onChange={setEvidenceAlways}
              label="原件截图常驻"
            />
          </div>
        </div>
      )}

      {/* Exam Mode Countdown Timer Bar */}
      {bankTab !== 'browse' && quizRuleMode === 'exam' && (
        <div className="exam-timer-bar" role="region" aria-label="整卷模考计时器">
          <div className="exam-timer-bar__left">
            <Timer size={16} aria-hidden="true" />
            <strong>整卷模考倒计时</strong>
            <span
              className={
                timerRemainingSec <= 300
                  ? 'exam-timer-readout exam-timer-readout--warn mono'
                  : 'exam-timer-readout mono'
              }
            >
              {formatCountdown(timerRemainingSec)}
            </span>
          </div>
          <div className="btn-group">
            <select
              className="select-input"
              aria-label="选择模考时长"
              value={timerDurationMin}
              disabled={timerRunning}
              onChange={(e) => {
                const mins = Number(e.target.value);
                setTimerDurationMin(mins);
                setTimerRemainingSec(mins * 60);
              }}
            >
              {[30, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} 分钟
                </option>
              ))}
            </select>
            <button
              type="button"
              className={timerRunning ? 'btn btn--secondary btn--sm' : 'btn btn--primary btn--sm'}
              onClick={() => setTimerRunning((r) => !r)}
            >
              {timerRunning ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              <span>{timerRunning ? '暂停' : '开始计时'}</span>
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setTimerRunning(false);
                setTimerRemainingSec(timerDurationMin * 60);
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>重置</span>
            </button>
          </div>
        </div>
      )}

      {/* Submission Result Banner */}
      {lastSubmission && bankTab !== 'browse' && (
        <section className="role-card role-card--answer submission-banner" aria-label="交卷成绩单">
          <div className="submission-banner__top">
            <div className="submission-banner__title">
              <Award size={18} aria-hidden="true" />
              <strong>
                {lastSubmission.paperTitle} | 第 {lastSubmission.round} 轮成绩单
              </strong>
            </div>
            <div className="badge-row">
              <span
                className={
                  lastSubmission.accuracyPct >= 85
                    ? 'badge badge--success mono'
                    : lastSubmission.accuracyPct >= 60
                      ? 'badge badge--accent mono'
                      : 'badge badge--error mono'
                }
              >
                正确率 {lastSubmission.accuracyPct}% | 选择 {lastSubmission.objectiveCorrect}/{lastSubmission.objectiveTotal}
                {lastSubmission.openRated > 0
                  ? ` | 解答掌握 ${lastSubmission.openMastered}/${lastSubmission.openRated}`
                  : ''}
              </span>
              {lastSubmissionElapsedSec !== null && (
                <span className="badge mono">
                  <Clock size={12} aria-hidden="true" />
                  用时 {formatCountdown(lastSubmissionElapsedSec)}
                </span>
              )}
            </div>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => handleStartNewRound(rawDeckInfo.deckId, activeQuestions)}
            >
              <Play size={14} aria-hidden="true" />
              <span>开第 {currentRound + 1} 轮再刷一遍</span>
            </button>
            {lastSubmission.wrongQuestionIds.length > 0 && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() =>
                  handleDrillIds(
                    lastSubmission.wrongQuestionIds,
                    `重刷错题 ${lastSubmission.paperCode} 共 ${lastSubmission.wrongQuestionIds.length} 题`,
                    false,
                  )
                }
              >
                重刷 {lastSubmission.wrongQuestionIds.length} 道错题
              </button>
            )}
          </div>
        </section>
      )}

      {/* Interactive Single-Question Workbench + Sticky Right Answer Sheet (ds-exam-studio exact 2-column layout) */}
      {bankTab !== 'browse' && (
        <>
          {activeQuestions.length === 0 ? (
            <EmptyState
              icon={bankTab === 'wrong' ? <CheckCircle2 size={24} /> : <Layers size={24} />}
              title={
                typeFilter !== 'all' || sectionFilter !== 'all'
                  ? '当前筛选条件下暂无题目'
                  : bankTab === 'custom'
                    ? '尚未生成自定义练习卷'
                    : bankTab === 'srs'
                      ? '当前没有到期的复习错题'
                      : bankTab === 'wrong'
                        ? '错题本目前为空'
                        : bankTab === 'bookmark'
                          ? '收藏夹暂无题目'
                          : '当前队列暂无题目'
              }
              description={
                typeFilter !== 'all' || sectionFilter !== 'all'
                  ? '可以放宽题型或板块筛选以查看完整题目列表。'
                  : bankTab === 'custom'
                    ? '勾选专题、板块与题量后，点击生成新一轮练习卷即可开始专注刷题。'
                    : bankTab === 'srs'
                      ? '作答出错或自评模糊的题目会按遗忘间隔自动排入复习队列。'
                      : '可以在按论文刷题中开始练习，或切换到自由组卷随机抽题。'
              }
              action={
                typeFilter !== 'all' || sectionFilter !== 'all' ? (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => {
                      setTypeFilter('all');
                      setSectionFilter('all');
                      setCurIndex(0);
                    }}
                  >
                    恢复全部题目
                  </button>
                ) : bankTab === 'custom' ? (
                  <button type="button" className="btn btn--primary btn--sm" onClick={handleGenerateCustomQuiz}>
                    <Shuffle size={14} aria-hidden="true" />
                    <span>快速生成 20 题全库随机卷</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => {
                      setBankTab('paper');
                      setTypeFilter('all');
                      setSectionFilter('all');
                    }}
                  >
                    返回按论文刷题
                  </button>
                )
              }
            />
          ) : (
            <div className="quiz-layout">
              {currentQ && (() => {
                const mcq = isMcq(currentQ);
                const isMulti = currentQ.type === '多选题' || currentQ.answerKeys.length > 1;
                const picked = practice.selectedOptions[currentQ.id] ?? [];
                const submitted = Boolean(practice.submittedKeys[currentQ.id]);
                const gradeNow = getGradeResult(currentQ, practice);
                const rating = practice.selfRatings[currentQ.id];
                const showAns = Boolean(showAnswerMap[currentQ.id]) || (mcq && submitted);
                const showEvidence = evidenceAlways || showAns;
                const bookmarked = Boolean(practice.bookmarkedKeys[currentQ.id]);
                const hist = practice.attemptHistory[currentQ.id] ?? [];
                const histOpen = historyExpandedId === currentQ.id;

                const selDisplayLabels = currentShuffled
                  ? picked.map((k) => currentShuffled.origToDisplay[k] ?? k).sort()
                  : [...picked].sort();
                const ansDisplayLabels = currentShuffled
                  ? currentQ.answerKeys.map((k) => currentShuffled.origToDisplay[k] ?? k).sort()
                  : [...currentQ.answerKeys].sort();

                const displayedAnswerMarkdown =
                  mcq && currentShuffled?.isShuffled
                    ? remapShuffledAnswerMarkdown(currentQ.answerMarkdown, currentShuffled.origToDisplay)
                    : currentQ.answerMarkdown;

                return (
                  <section className="quiz-main" aria-label="当前单题作答区">
                    {/* Capturable Question + Options + User Attempt Area (strictly excludes explanations & PDF clips) */}
                    <div ref={questionCaptureRef} className="quiz-capture-scope">
                      {/* Question Meta Header */}
                      <header className="quiz-card-head">
                        <div className="badge-row">
                          {browseReturnActive && bankTab === 'custom' && (
                            <button
                              type="button"
                              className="btn btn--secondary btn--xs"
                              data-capture-ignore="true"
                              onClick={() => {
                                setBrowseReturnActive(false);
                                setBankTab('browse');
                              }}
                            >
                              <ArrowLeft size={13} aria-hidden="true" />
                              <span>返回全库检索</span>
                            </button>
                          )}
                          <span className="q-id mono">{currentQ.id}</span>
                          <span className={`type-badge type-badge--${currentQ.type}`}>{currentQ.type}</span>
                          <span className="section-chip">{currentQ.sectionTag}</span>
                          <span className="meta-chip">{currentQ.proofNode}</span>
                          <span className={`diff-badge diff-badge--${currentQ.difficulty}`}>
                            {currentQ.difficulty}
                          </span>
                          <span className="badge mono">第 {currentRound} 轮</span>
                        </div>

                        <div className="btn-group" data-capture-ignore="true">
                          <button
                            type="button"
                            className={
                              capturedKey === currentQ.id
                                ? 'btn btn--success btn--xs btn--capture'
                                : 'btn btn--secondary btn--xs btn--capture'
                            }
                            disabled={capturingKey === currentQ.id}
                            aria-label="截图题目、选项与我的作答并复制到剪贴板，不含解析"
                            title="截图题目、选项与我的作答且不含解析，写入剪贴板后可直接粘贴"
                            onClick={() =>
                              handleCaptureQuestionShot(
                                questionCaptureRef.current,
                                currentQ.id,
                                `无人机参数辨识_${currentQ.id}`,
                              )
                            }
                          >
                            {capturedKey === currentQ.id ? (
                              <Check size={14} aria-hidden="true" />
                            ) : (
                              <Camera size={14} aria-hidden="true" />
                            )}
                            <span>
                              {capturingKey === currentQ.id
                                ? '截图中…'
                                : capturedKey === currentQ.id
                                  ? '已复制图片'
                                  : '截图复制'}
                            </span>
                          </button>
                          <button
                            type="button"
                            className={bookmarked ? 'icon-btn icon-btn--active' : 'icon-btn'}
                            aria-pressed={bookmarked}
                            aria-label={bookmarked ? '取消收藏该题' : '收藏该题'}
                            title={bookmarked ? '已收藏，点击取消' : '收藏该题'}
                            onClick={() =>
                              onChangePractice((prev) => ({
                                ...prev,
                                bookmarkedKeys: { ...prev.bookmarkedKeys, [currentQ.id]: !prev.bookmarkedKeys[currentQ.id] },
                              }))
                            }
                          >
                            <Star size={16} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label="重置该题并重新作答"
                            title="重置该题并重新乱序选项"
                            onClick={handleResetCurrentQuestion}
                          >
                            <RotateCcw size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </header>

                      {/* Framed Question Card */}
                      <div className="role-card role-card--question">
                        <div className="role-card__meta">
                          <div className="badge-row">
                            <span className="badge badge--ink mono">
                              第 {safeIndex + 1} / {activeQuestions.length} 题
                            </span>
                            {currentShuffled && (
                              <span className="badge">
                                <Shuffle size={12} aria-hidden="true" />
                                {currentShuffled.isShuffled ? '选项已乱序' : '原题顺序'}
                              </span>
                            )}
                          </div>
                          <span className="kbd-tip" data-capture-ignore="true">
                            快捷键：A-D / 1-4 作答 | ← / → 切题
                          </span>
                        </div>

                        <h3 className="q-card__title">
                          <RichMathMarkdown content={currentQ.title} inline />
                        </h3>
                        <div className="q-card__stem">
                          <RichMathMarkdown content={currentQ.stemMarkdown} />
                        </div>
                      </div>

                      {/* Selectable Option Cards (ds-exam-studio style) */}
                      {mcq && currentShuffled && (
                        <div className="option-list" role="group" aria-label="题目选项">
                          {currentShuffled.entries.map(({ item: opt, originalKey, displayKey }) => {
                            const isSelected = picked.includes(originalKey);
                            const isAns = currentQ.answerKeys.includes(originalKey);
                            let cls = 'option-card';
                            if (submitted) cls += ' option-card--locked';
                            if (showAns && isAns) cls += ' option-card--correct';
                            else if (showAns && isSelected && !isAns) cls += ' option-card--wrong';
                            else if (isSelected) cls += ' option-card--selected';

                            return (
                              <button
                                key={`${currentQ.id}-${originalKey}-${displayKey}`}
                                type="button"
                                className={cls}
                                disabled={submitted}
                                aria-pressed={isSelected}
                                onClick={() => handlePickOption(currentQ, originalKey)}
                              >
                                <span className="option-card__bubble">{displayKey}</span>
                                <span className="option-card__text">
                                  <RichMathMarkdown content={opt.text} inline />
                                </span>
                                {showAns && isAns && (
                                  <span className="option-card__status option-card__status--ok">
                                    <CheckCircle2 size={18} aria-hidden="true" />
                                    <span className="visually-hidden">正确答案</span>
                                  </span>
                                )}
                                {showAns && isSelected && !isAns && (
                                  <span className="option-card__status option-card__status--err">
                                    <XCircle size={18} aria-hidden="true" />
                                    <span className="visually-hidden">错误选项</span>
                                  </span>
                                )}
                              </button>
                            );
                          })}

                          {submitted && (
                            <div className="option-lock-bar" role="status">
                              <span
                                className={
                                  gradeNow === 'correct'
                                    ? 'badge badge--success'
                                    : gradeNow === 'wrong'
                                      ? 'badge badge--error'
                                      : 'badge'
                                }
                              >
                                {gradeNow === 'correct'
                                  ? `回答正确 | 所选 ${selDisplayLabels.join('')}`
                                  : gradeNow === 'wrong'
                                    ? `回答有误 | 所选 ${selDisplayLabels.join('')} | 正确答案 ${ansDisplayLabels.join('')}，已自动加入错题本`
                                    : '该题已提交锁定'}
                              </span>
                              <button
                                type="button"
                                className="btn btn--ghost btn--xs"
                                data-capture-ignore="true"
                                onClick={handleResetCurrentQuestion}
                              >
                                <RotateCcw size={13} aria-hidden="true" />
                                <span>重做该题</span>
                              </button>
                            </div>
                          )}

                          {!submitted && (isMulti || quizRuleMode === 'exam') && (
                            <div className="q-mcq-submit" data-capture-ignore="true">
                              <button
                                type="button"
                                className="btn btn--primary btn--sm"
                                disabled={picked.length === 0}
                                onClick={() => handleSubmitSingleMcq(currentQ)}
                              >
                                {isMulti
                                  ? `提交多选答案 已选 ${selDisplayLabels.join('') || '无'}`
                                  : '立即判分该题'}
                              </button>
                              {quizRuleMode === 'exam' && (
                                <span className="q-hint">整卷模考模式下也可切下一题，最后统一交卷</span>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Subjective Proof / Diagnostic Area */}
                      {!mcq && (() => {
                        const draftVal = practice.selfDrafts[currentQ.id] ?? '';
                        const hasDraft = draftVal.trim().length > 0;
                        const isDone = Boolean(rating) || Boolean(practice.doneKeys[currentQ.id]) || hasDraft || showAns;
                        return (
                          <div className="practice-draft-wrap">
                            <div className="practice-draft-head">
                              <span className="section-hint">
                                主观推导与实验诊断作答区，输入草稿后自动在右侧答题卡标注已作答
                              </span>
                              {rating === 'mastered' ? (
                                <span className="badge badge--success">✓ 已掌握</span>
                              ) : rating === 'fuzzy' ? (
                                <span className="badge badge--warning">~ 有点模糊</span>
                              ) : rating === 'missed' ? (
                                <span className="badge badge--error">✕ 不会并已加入错题本</span>
                              ) : isDone ? (
                                <span className="badge badge--accent">✎ 已作答，可点击下方自评掌握度</span>
                              ) : null}
                            </div>
                            <textarea
                              className="textarea"
                              rows={4}
                              placeholder="写下你的证明引理步骤、不等式放缩过程或真机补测方案，内容自动保存在本地浏览器…"
                              value={draftVal}
                              onChange={(e) => {
                                const val = e.target.value;
                                onChangePractice((prev) => ({
                                  ...prev,
                                  selfDrafts: { ...prev.selfDrafts, [currentQ.id]: val },
                                }));
                              }}
                            />
                            <div className="practice-draft-actions" data-capture-ignore="true">
                              <button
                                type="button"
                                className="btn btn--primary btn--sm"
                                onClick={() => {
                                  const nextOpen = !showAns;
                                  setShowAnswerMap((m) => ({ ...m, [currentQ.id]: nextOpen }));
                                  if (nextOpen) {
                                    onChangePractice((prev) => ({
                                      ...prev,
                                      doneKeys: { ...prev.doneKeys, [currentQ.id]: true },
                                    }));
                                  }
                                }}
                              >
                                <Eye size={14} aria-hidden="true" />
                                <span>{showAns ? '隐藏标准解答' : '查看标准解答与完整步骤'}</span>
                              </button>
                              <div className="btn-group">
                                {(['mastered', 'fuzzy', 'missed'] as SelfRating[]).map((r) => (
                                  <button
                                    key={r}
                                    type="button"
                                    className={rating === r ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                                    onClick={() => handleRateOpen(currentQ, r)}
                                  >
                                    {RATING_LABELS[r]}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Mid Action Row: Peek Answer + Personal Note + Tutor Prompt */}
                    <div className="q-card__midbar">
                      {mcq && !submitted && !showAns && (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => setShowAnswerMap((m) => ({ ...m, [currentQ.id]: true }))}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>提前查看答案解析</span>
                        </button>
                      )}
                      {mcq && showAns && !submitted && (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => setShowAnswerMap((m) => ({ ...m, [currentQ.id]: false }))}
                        >
                          <ChevronUp size={14} aria-hidden="true" />
                          <span>收起答案解析</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setOpenNotes((n) => ({ ...n, [currentQ.id]: !n[currentQ.id] }))}
                      >
                        <span>{practice.selfNotes[currentQ.id] ? '编辑个人笔记 | 已记录' : '添加个人笔记'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        style={{ marginLeft: 'auto' }}
                        onClick={() => void handleCopyTutorPrompt()}
                        title="复制结构化题干、选项与文献页码提问词"
                      >
                        <Copy size={12} aria-hidden="true" />
                        <span>复制精讲提问词</span>
                      </button>
                    </div>

                    {/* Personal Note Box */}
                    {openNotes[currentQ.id] && (
                      <div className="q-note-wrap">
                        <textarea
                          className="textarea"
                          rows={2}
                          placeholder="记录推导易错步骤、参数假设细节或待补充实验想法…"
                          value={practice.selfNotes[currentQ.id] ?? ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            onChangePractice((prev) => ({
                              ...prev,
                              selfNotes: { ...prev.selfNotes, [currentQ.id]: val },
                            }));
                          }}
                        />
                      </div>
                    )}

                    {/* Revealed Standard Answer & Step-by-Step Derivation */}
                    {showAns && (
                      <div className="role-card role-card--answer">
                        <div className="role-card__meta">
                          <span className="badge badge--success">标准答案与分步推导解析</span>
                          {mcq && currentShuffled?.isShuffled && currentQ.answerKeys.length > 0 && (
                            <span className="badge badge--success mono">
                              当前顺序正确选项 {ansDisplayLabels.join('')} | 原题 {currentQ.answerKeys.join('')}
                            </span>
                          )}
                        </div>
                        <RichMathMarkdown content={displayedAnswerMarkdown} />
                      </div>
                    )}

                    {/* Inline Highlighted Original Encrypted PDF Evidence Block */}
                    {showEvidence ? (
                      <QuestionEvidenceBlock
                        questionId={currentQ.id}
                        provenance={currentQ.provenance}
                        onOpenProvenance={openProvenance}
                      />
                    ) : (
                      <div className="evidence-collapsed">
                        <span>原文高亮截图与逐字引文已折叠，作答或展开解析后自动显示。</span>
                        <button
                          type="button"
                          className="btn btn--secondary btn--xs"
                          onClick={() => setShowAnswerMap((m) => ({ ...m, [currentQ.id]: true }))}
                        >
                          立即展开原件高亮截图
                        </button>
                      </div>
                    )}

                    {/* Per-question Attempt History (Default Collapsed Anti-Spoiler) */}
                    {hist.length > 0 && (
                      <div className="history-box">
                        <button
                          type="button"
                          className="history-spoiler-btn"
                          aria-expanded={histOpen}
                          onClick={() => setHistoryExpandedId(histOpen ? null : currentQ.id)}
                        >
                          <span className="history-spoiler-btn__left mono">
                            <History size={13} aria-hidden="true" />
                            <span>
                              历史作答 {hist.length} 次 | {histOpen ? '点击收起' : '默认折叠防剧透'}
                            </span>
                          </span>
                          {histOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
                        </button>
                        {histOpen && (
                          <ul className="attempt-list">
                            {hist.slice(0, 6).map((h, i) => (
                              <li key={i} className="attempt-list__row">
                                <span className="attempt-list__time mono">{formatTime(h.ts)}</span>
                                <span className="badge mono">第 {h.round ?? 1} 轮</span>
                                {h.selected && (
                                  <span className={h.isCorrect ? 'badge badge--success' : 'badge badge--error'}>
                                    所选 {h.selected.join('')} | {h.isCorrect ? '✓' : '✕'}
                                  </span>
                                )}
                                {h.selfRating && <span className="badge">{RATING_LABELS[h.selfRating]}</span>}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {/* Desktop Prev / Next Question Footer matching ds-exam-studio */}
                    <footer className="quiz-nav-footer">
                      <button
                        type="button"
                        className="btn btn--secondary"
                        disabled={safeIndex <= 0}
                        onClick={() => setCurIndex((i) => Math.max(0, i - 1))}
                      >
                        <ArrowLeft size={15} aria-hidden="true" />
                        <span>上一题</span>
                      </button>
                      <span className="pager-count mono">
                        {safeIndex + 1} / {activeQuestions.length}
                      </span>
                      <button
                        type="button"
                        className="btn btn--primary"
                        disabled={safeIndex >= activeQuestions.length - 1}
                        onClick={() => setCurIndex((i) => Math.min(activeQuestions.length - 1, i + 1))}
                      >
                        <span>下一题</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    </footer>
                  </section>
                );
              })()}

              {/* Desktop Sticky Right Answer Sheet Rail */}
              <aside className="quiz-rail desktop-only-rail" aria-label="题号答题卡">
                {renderAnswerSheet()}
              </aside>

              {/* Mobile Sticky Bottom Quiz Bar (< 1024px) */}
              <div className="mobile-quiz-bar">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  disabled={safeIndex <= 0}
                  onClick={() => setCurIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>上一题</span>
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setMobileSheetOpen(true)}
                >
                  <Grid2x2 size={15} aria-hidden="true" />
                  <span className="mono">
                    {safeIndex + 1} / {activeQuestions.length} | 答题卡
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  disabled={safeIndex >= activeQuestions.length - 1}
                  onClick={() => setCurIndex((i) => Math.min(activeQuestions.length - 1, i + 1))}
                >
                  <span>下一题</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>

              <MobileSheet
                open={mobileSheetOpen}
                title={`答题卡 共 ${activeQuestions.length} 题`}
                variant="sheet"
                onClose={() => setMobileSheetOpen(false)}
              >
                {renderAnswerSheet(() => setMobileSheetOpen(false))}
              </MobileSheet>
            </div>
          )}
        </>
      )}

      {/* Mode E: Full Bank Search & Browse */}
      {bankTab === 'browse' && (
        <div className="browse-section">
          <div className="toolbar-row">
            <ScrollStrip role="group" ariaLabel="按专题筛选全库题目" className="toolbar-row__strip">
              <button
                type="button"
                className={browseTrack === 'ALL' ? 'chip chip--active' : 'chip'}
                onClick={() => {
                  setBrowseTrack('ALL');
                  setBrowsePage(1);
                }}
              >
                全部专题
              </button>
              {allTrackNames.map((tr) => (
                <button
                  key={tr}
                  type="button"
                  className={browseTrack === tr ? 'chip chip--active' : 'chip'}
                  onClick={() => {
                    setBrowseTrack(tr);
                    setBrowsePage(1);
                  }}
                >
                  {tr}
                </button>
              ))}
            </ScrollStrip>

            <div className="toolbar-row__right">
              <select
                className="select-input"
                aria-label="按板块筛选"
                value={browseSection}
                onChange={(e) => {
                  setBrowseSection(e.target.value as SectionFilter);
                  setBrowsePage(1);
                }}
              >
                <option value="all">全部板块</option>
                {ALL_SECTION_TAGS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                className="select-input"
                aria-label="按题型筛选"
                value={browseType}
                onChange={(e) => {
                  setBrowseType(e.target.value as TypeFilter);
                  setBrowsePage(1);
                }}
              >
                <option value="all">全部题型</option>
                {ALL_QUESTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <div className="search-field" style={{ width: '240px' }}>
                <Search size={14} className="search-field__icon" aria-hidden="true" />
                <input
                  type="search"
                  className="search-field__input"
                  placeholder="搜题号、定理、公式或原文…"
                  value={browseQuery}
                  onChange={(e) => {
                    setBrowseQuery(e.target.value);
                    setBrowsePage(1);
                  }}
                />
                {browseQuery && (
                  <button
                    type="button"
                    className="icon-btn icon-btn--xs"
                    aria-label="清空搜索"
                    onClick={() => {
                      setBrowseQuery('');
                      setBrowsePage(1);
                    }}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="browse-toggle-bar" role="group" aria-label="全库检索快捷过滤开关">
            <button
              type="button"
              className={browseOnlyWrong ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              onClick={() => {
                setBrowseOnlyWrong((v) => !v);
                setBrowsePage(1);
              }}
            >
              <span>仅错题</span>
              <span className="chip__count mono">{browseFilterCounts.wrong}</span>
            </button>
            <button
              type="button"
              className={browseOnlyBookmarked ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              onClick={() => {
                setBrowseOnlyBookmarked((v) => !v);
                setBrowsePage(1);
              }}
            >
              <span>仅收藏</span>
              <span className="chip__count mono">{browseFilterCounts.bookmarked}</span>
            </button>
            <button
              type="button"
              className={browseOnlyTextbook ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              onClick={() => {
                setBrowseOnlyTextbook((v) => !v);
                setBrowsePage(1);
              }}
            >
              <span>含教材讲义溯源</span>
              <span className="chip__count mono">{browseFilterCounts.textbook}</span>
            </button>
            <button
              type="button"
              className={browseOnlyDiag ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              onClick={() => {
                setBrowseOnlyDiag((v) => !v);
                setBrowsePage(1);
              }}
            >
              <span>实验与补测诊断</span>
              <span className="chip__count mono">{browseFilterCounts.diag}</span>
            </button>
            {(browseOnlyWrong || browseOnlyBookmarked || browseOnlyTextbook || browseOnlyDiag) && (
              <button
                type="button"
                className="btn btn--ghost btn--xs"
                onClick={() => {
                  setBrowseOnlyWrong(false);
                  setBrowseOnlyBookmarked(false);
                  setBrowseOnlyTextbook(false);
                  setBrowseOnlyDiag(false);
                  setBrowsePage(1);
                }}
              >
                清空维度筛选
              </button>
            )}
          </div>

          <div className="results-summary-bar">
            <span className="badge mono">
              <List size={13} aria-hidden="true" />
              匹配 {browseList.length} 题 | 第 {browsePage} / {Math.max(1, Math.ceil(browseList.length / 20))} 页
            </span>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={browsePage <= 1}
                onClick={() => setBrowsePage((p) => p - 1)}
              >
                上一页
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={browsePage >= Math.ceil(browseList.length / 20)}
                onClick={() => setBrowsePage((p) => p + 1)}
              >
                下一页
              </button>
            </div>
          </div>

          {browseList.length === 0 ? (
            <EmptyState
              icon={<Bookmark size={22} />}
              title="没有找到匹配的题目"
              description="请尝试清空关键词或放宽专题、板块与题型筛选条件。"
              action={
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => {
                    setBrowseTrack('ALL');
                    setBrowseSection('all');
                    setBrowseType('all');
                    setBrowseQuery('');
                    setBrowseOnlyWrong(false);
                    setBrowseOnlyBookmarked(false);
                    setBrowseOnlyTextbook(false);
                    setBrowseOnlyDiag(false);
                    setBrowsePage(1);
                  }}
                >
                  重置全部筛选
                </button>
              }
            />
          ) : (
            <div className="result-stack">
              {browseList.slice((browsePage - 1) * 20, browsePage * 20).map((q) => {
                const pickedKeys = practice.selectedOptions[q.id] ?? [];
                const savedDraft = (practice.selfDrafts[q.id] ?? '').trim();
                const savedRating = practice.selfRatings[q.id];
                const browseShotKey = `browse-${q.id}`;
                return (
                  <article
                    key={q.id}
                    ref={(el) => {
                      browseCardRefs.current[q.id] = el;
                    }}
                    className="result-card"
                  >
                    <div className="browse-card-head">
                      <div className="badge-row">
                        <span className="q-id mono">{q.id}</span>
                        <span className={`type-badge type-badge--${q.type}`}>{q.type}</span>
                        <span className="section-chip">{q.sectionTag}</span>
                        <span className="meta-chip">{q.proofNode}</span>
                        {q.answerKeys.length > 0 && (
                          <span className="badge badge--success" data-capture-ignore="true">
                            标答 {q.answerKeys.join('')}
                          </span>
                        )}
                        {isCurrentlyWrong(q, practice) && <span className="badge badge--error">错题</span>}
                      </div>
                      <div className="btn-group" data-capture-ignore="true">
                        <button
                          type="button"
                          className={
                            capturedKey === browseShotKey
                              ? 'btn btn--success btn--xs btn--capture'
                              : 'btn btn--secondary btn--xs btn--capture'
                          }
                          disabled={capturingKey === browseShotKey}
                          title="截图题干、选项与我的作答并复制到剪贴板，不含标答与解析"
                          onClick={() =>
                            handleCaptureQuestionShot(
                              browseCardRefs.current[q.id] ?? null,
                              browseShotKey,
                              `无人机参数辨识_${q.id}`,
                            )
                          }
                        >
                          {capturedKey === browseShotKey ? (
                            <Check size={12} aria-hidden="true" />
                          ) : (
                            <Camera size={12} aria-hidden="true" />
                          )}
                          <span>
                            {capturingKey === browseShotKey
                              ? '截图中…'
                              : capturedKey === browseShotKey
                                ? '已复制'
                                : '截图复制'}
                          </span>
                        </button>
                        {q.provenance[0] && (
                          <button
                            type="button"
                            className="btn btn--secondary btn--xs"
                            onClick={() => openProvenance(q.provenance[0], 'full')}
                          >
                            <BookOpen size={12} aria-hidden="true" />
                            <span>打开溯源 p.{q.provenance[0].page}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn--primary btn--xs"
                          onClick={() => handleDrillIds([q.id], `单题精练 ${q.id}`, true)}
                        >
                          <Play size={12} aria-hidden="true" />
                          <span>单题精练</span>
                        </button>
                      </div>
                    </div>
                    <h4 className="q-card__title">
                      <RichMathMarkdown content={q.title} inline />
                    </h4>
                    <RichMathMarkdown content={q.stemMarkdown} />
                    {q.options.length > 0 && (
                      <div className="browse-opts">
                        {q.options.map((o) => {
                          const isPicked = pickedKeys.includes(o.key);
                          return (
                            <span
                              key={o.key}
                              className={isPicked ? 'browse-opt-pill browse-opt-pill--picked' : 'browse-opt-pill'}
                            >
                              <strong>{o.key}.</strong> <RichMathMarkdown content={o.text} inline />
                            </span>
                          );
                        })}
                      </div>
                    )}
                    {(pickedKeys.length > 0 || savedDraft.length > 0 || savedRating) && (
                      <div className="browse-attempt-bar">
                        <span className="badge badge--accent">我的作答</span>
                        {pickedKeys.length > 0 && (
                          <span className="mono">已选：{pickedKeys.slice().sort().join('')}</span>
                        )}
                        {savedRating && <span className="badge">{RATING_LABELS[savedRating]}</span>}
                        {savedDraft.length > 0 && (
                          <div className="browse-attempt-bar__draft">{savedDraft}</div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
