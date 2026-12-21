import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Clock,
  CloudMoon,
  GitBranch,
  Keyboard,
  Library,
  Lock,
  Moon,
  RefreshCw,
  Search,
  Sun,
  Waves,
  X,
} from 'lucide-react';
import { PDF_CATALOG } from './data/pdfCatalog.generated';
import type { AppView, DrawerTarget, PracticeState, StudyDataset } from './types/study';
import { lockVault, onVaultLock, tryRestoreVaultSession } from './utils/cryptoVault';
import { loadPracticeState, savePracticeState } from './utils/storage';
import {
  THEME_CYCLE,
  THEME_META,
  applyThemeToDom,
  cycleThemeManually,
  loadEffectiveTheme,
  type EffectiveThemeResult,
} from './utils/themeSchedule';
import { LibraryView } from './components/LibraryView';
import { MockExamBank, type BankTab } from './components/MockExamBank';
import { PasswordGate } from './components/PasswordGate';
import { ProofMapView } from './components/ProofMapView';
import { ProvenanceDrawer } from './components/ProvenanceDrawer';
import { ProgressRing, ToastNotice } from './components/UiPrimitives';

function readInitialView(): AppView {
  if (typeof window === 'undefined') return 'mockbank';
  const v = new URLSearchParams(window.location.search).get('view');
  if (v === 'proofmap' || v === 'library' || v === 'mockbank') return v;
  return 'mockbank';
}

export function App() {
  const [themeState, setThemeState] = useState<EffectiveThemeResult>(() => loadEffectiveTheme());
  const theme = themeState.theme;
  const [globalToast, setGlobalToast] = useState<string | null>(null);
  const [swWaitingWorker, setSwWaitingWorker] = useState<ServiceWorker | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [view, setView] = useState<AppView>(() => readInitialView());
  const [dataset, setDataset] = useState<StudyDataset | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [practice, setPractice] = useState<PracticeState>(() => loadPracticeState());
  const [drawerTarget, setDrawerTarget] = useState<DrawerTarget | null>(null);
  const [jumpQuestionId, setJumpQuestionId] = useState<string | null>(null);
  const [mockSeedTab, setMockSeedTab] = useState<BankTab | undefined>(undefined);
  const [mockTabJumpNonce, setMockTabJumpNonce] = useState<number>(0);
  const [quickOpen, setQuickOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [mobileQuizFocus, setMobileQuizFocus] = useState(false);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    const syncByBeijingClock = () => {
      const next = loadEffectiveTheme();
      setThemeState((prev) => {
        if (prev.theme !== next.theme) {
          const root = document.documentElement;
          root.classList.add('theme-switching');
          applyThemeToDom(next.theme);
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              root.classList.remove('theme-switching');
            });
          });
          setGlobalToast(
            `北京时间 ${next.scheduled.timeLabel}（${next.scheduled.slotLabel}），已自动切换至：${THEME_META[next.theme].label}`,
          );
          window.setTimeout(() => setGlobalToast(null), 3000);
          return next;
        }
        if (
          prev.isManual !== next.isManual ||
          prev.scheduled.slotKey !== next.scheduled.slotKey ||
          prev.scheduled.timeLabel !== next.scheduled.timeLabel
        ) {
          return next;
        }
        return prev;
      });
    };

    const timerId = window.setInterval(syncByBeijingClock, 20000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncByBeijingClock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const onSwUpdate = (ev: Event) => {
      const customEv = ev as CustomEvent<{ waiting?: ServiceWorker }>;
      if (customEv.detail?.waiting) setSwWaitingWorker(customEv.detail.waiting);
    };
    window.addEventListener('aerial-control-sw-update', onSwUpdate);
    return () => window.removeEventListener('aerial-control-sw-update', onSwUpdate);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    tryRestoreVaultSession()
      .then((ok) => {
        if (active) {
          setUnlocked(ok);
          setAuthReady(true);
        }
      })
      .catch(() => {
        if (active) {
          setUnlocked(false);
          setAuthReady(true);
        }
      });
    const unsub = onVaultLock(() => {
      setUnlocked(false);
      setDrawerTarget(null);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    let active = true;
    fetch('./mock-exams.json')
      .then((r) => {
        if (!r.ok) throw new Error(`题库文件加载失败，状态码 ${r.status}`);
        return r.json() as Promise<StudyDataset>;
      })
      .then((d) => {
        if (active) setDataset(d);
      })
      .catch((err) => {
        if (active) setDataError(err instanceof Error ? err.message : '题库加载失败');
      });
    return () => {
      active = false;
    };
  }, [unlocked]);

  useEffect(() => {
    if (view !== 'mockbank') {
      setMobileQuizFocus(false);
    }
  }, [view]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShortcutsOpen(false);
        setQuickOpen((v) => !v);
        return;
      }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const el = e.target as HTMLElement | null;
        if (
          el &&
          (el.tagName === 'INPUT' ||
            el.tagName === 'TEXTAREA' ||
            el.tagName === 'SELECT' ||
            el.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        setQuickOpen(false);
        setShortcutsOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        if (quickOpen) setQuickOpen(false);
        if (shortcutsOpen) setShortcutsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickOpen, shortcutsOpen]);

  const switchView = useCallback((next: AppView) => {
    setView(next);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('view', next);
      window.history.replaceState(null, '', url.toString());
    } catch {
      // ignore history errors
    }
  }, []);

  const handleChangePractice = useCallback((updater: (prev: PracticeState) => PracticeState) => {
    setPractice((prev) => {
      const next = updater(prev);
      savePracticeState(next);
      return next;
    });
  }, []);

  const handleJumpQuestion = useCallback(
    (qid: string) => {
      switchView('mockbank');
      setJumpQuestionId(qid);
    },
    [switchView],
  );

  const handleJumpMockTab = useCallback(
    (tab: BankTab) => {
      switchView('mockbank');
      setMockSeedTab(tab);
      setMockTabJumpNonce((n) => n + 1);
    },
    [switchView],
  );

  const topbarStats = useMemo(() => {
    const total = dataset?.summary.totalQuestions ?? 0;
    const now = Date.now();
    let done = 0;
    let srsDue = 0;
    if (dataset) {
      for (const q of dataset.questions) {
        if (
          practice.doneKeys[q.id] ||
          practice.submittedKeys[q.id] ||
          practice.selfRatings[q.id]
        ) {
          done += 1;
        }
        const due = practice.srsNextDue[q.id];
        if (due !== undefined && due <= now) srsDue += 1;
      }
    }
    const subs = practice.paperSubmissions;
    const avgAcc =
      subs.length > 0
        ? Math.round(subs.reduce((s, r) => s + r.accuracyPct, 0) / subs.length)
        : null;
    return { total, done, srsDue, avgAcc };
  }, [dataset, practice]);

  const quickResults = useMemo(() => {
    const kw = quickQuery.trim().toLowerCase();
    if (!kw || !dataset) return { qs: [], docs: [] };
    const qs = dataset.questions
      .filter(
        (q) =>
          q.id.toLowerCase().includes(kw) ||
          q.paperCode.toLowerCase().includes(kw) ||
          q.title.toLowerCase().includes(kw) ||
          q.sectionTag.toLowerCase().includes(kw) ||
          q.proofNode.toLowerCase().includes(kw) ||
          q.provenance.some((p) => p.quote.toLowerCase().includes(kw)),
      )
      .slice(0, 10);
    const docs = PDF_CATALOG.filter(
      (d) =>
        d.code.toLowerCase().includes(kw) ||
        d.shortTitle.toLowerCase().includes(kw) ||
        d.title.toLowerCase().includes(kw) ||
        d.authorOrMeta.toLowerCase().includes(kw) ||
        d.subGroup.toLowerCase().includes(kw),
    ).slice(0, 8);
    return { qs, docs };
  }, [quickQuery, dataset]);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    const next = cycleThemeManually(themeState.theme);
    applyThemeToDom(next.theme);
    setThemeState(next);
    setGlobalToast(
      next.isManual
        ? `已手动切换至：${THEME_META[next.theme].label}（当前时段内有效，下一北京时间时段自动恢复）`
        : `已恢复当前北京时间自动主题：${THEME_META[next.theme].label}`,
    );
    window.setTimeout(() => setGlobalToast(null), 2600);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }, [themeState.theme]);

  const nextTheme = THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length];
  const themeTooltip = `当前：${THEME_META[theme].label}（${
    themeState.isManual ? '手动覆盖' : '自动'
  } · 北京时间 ${themeState.scheduled.timeLabel} ${themeState.scheduled.slotLabel}）· 点击切换至「${
    THEME_META[nextTheme].short
  }」`;

  if (!authReady) {
    return (
      <div className="gate-shell">
        <main className="gate-stage">
          <div className="panel gate-card">正在检查本地会话密钥状态…</div>
        </main>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <>
        <ToastNotice message={globalToast} />
        <PasswordGate
          theme={theme}
          onToggleTheme={toggleTheme}
          onUnlocked={() => setUnlocked(true)}
        />
      </>
    );
  }

  return (
    <div className={mobileQuizFocus ? 'app-shell app-shell--quiz-focus' : 'app-shell'}>
      <ToastNotice message={globalToast} />
      <header className={scrolled ? 'topbar topbar--scrolled' : 'topbar'}>
        <div className="topbar__inner">
          <div className="brand-link" onClick={() => switchView('mockbank')} role="button" tabIndex={0}>
            <span className="brand-stamp" aria-hidden="true">
              AC
            </span>
            <span className="brand-copy">
              <span className="brand-title">多旋翼与双臂空中操作证明及文献题库</span>
              <span className="brand-sub">Aerial Control Study Studio | {PDF_CATALOG.length} Docs</span>
            </span>
          </div>

          <nav className="primary-tabs" role="tablist" aria-label="主功能导航">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'mockbank'}
              className="primary-tab"
              onClick={() => switchView('mockbank')}
            >
              <BookOpenCheck size={15} aria-hidden="true" />
              <span>在线刷题</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'proofmap'}
              className="primary-tab"
              onClick={() => switchView('proofmap')}
            >
              <GitBranch size={15} aria-hidden="true" />
              <span>证明脉络</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'library'}
              className="primary-tab"
              onClick={() => switchView('library')}
            >
              <Library size={15} aria-hidden="true" />
              <span>{PDF_CATALOG.length} 份原件直读</span>
            </button>
          </nav>

          <div className="topbar__actions">
            {topbarStats.srsDue > 0 && (
              <button
                type="button"
                className="srs-due-pill mono"
                onClick={() => handleJumpMockTab('srs')}
                title="点击进入到期错题 SRS 间隔复习队列"
              >
                <Clock size={13} aria-hidden="true" />
                <span>SRS 待复 {topbarStats.srsDue}</span>
              </button>
            )}

            {dataset && (
              <button
                type="button"
                className="progress-widget"
                onClick={() => switchView('mockbank')}
                title="查看刷题总进度与正确率"
              >
                <ProgressRing value={topbarStats.done} max={Math.max(1, topbarStats.total)} />
                <span className="progress-widget__pair mono">
                  <strong>{topbarStats.done}</strong>
                  <span>/{topbarStats.total}</span>
                </span>
                {topbarStats.avgAcc !== null && (
                  <>
                    <span className="progress-widget__sep">|</span>
                    <span className="progress-widget__acc mono">均 {topbarStats.avgAcc}%</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              className="topbar-search-btn"
              onClick={() => setQuickOpen(true)}
              title={`全局检索题目、定理与 ${PDF_CATALOG.length} 份加密文献`}
            >
              <Search size={14} aria-hidden="true" />
              <span className="hide-mobile">全局检索</span>
              <kbd className="kbd mono hide-mobile">Ctrl K</kbd>
            </button>

            <button
              type="button"
              className="icon-btn topbar-help-btn"
              aria-label="查看键盘快捷键"
              title="键盘快捷键说明"
              onClick={() => setShortcutsOpen(true)}
            >
              <Keyboard size={15} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="theme-cycle-btn"
              aria-label={themeTooltip}
              title={themeTooltip}
              onClick={toggleTheme}
            >
              {theme === 'suncoast' ? (
                <Waves size={16} aria-hidden="true" />
              ) : theme === 'suncoast-dark' ? (
                <CloudMoon size={16} aria-hidden="true" />
              ) : theme === 'light' ? (
                <Sun size={16} aria-hidden="true" />
              ) : (
                <Moon size={16} aria-hidden="true" />
              )}
              <span>{THEME_META[theme].short}</span>
            </button>

            <button
              type="button"
              className="btn btn--quiet btn--sm"
              onClick={() => lockVault()}
              title="锁定加密文档库并清除内存密钥"
            >
              <Lock size={14} aria-hidden="true" />
              <span className="hide-mobile">锁定</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-stage">
        {dataError && (
          <div className="panel pdf-error-box" role="alert">
            <p className="pdf-error-title">{dataError}</p>
          </div>
        )}

        {!dataset && !dataError && (
          <div className="panel empty-state">正在加载全文献证明题库与高亮定位索引…</div>
        )}

        {dataset && view === 'mockbank' && (
          <MockExamBank
            dataset={dataset}
            practice={practice}
            onChangePractice={handleChangePractice}
            onOpenDrawer={setDrawerTarget}
            jumpQuestionId={jumpQuestionId}
            onClearJump={() => setJumpQuestionId(null)}
            initialTab={mockSeedTab}
            tabJumpNonce={mockTabJumpNonce}
            onQuizFocusChange={setMobileQuizFocus}
          />
        )}

        {dataset && view === 'proofmap' && (
          <ProofMapView
            dataset={dataset}
            practice={practice}
            onJumpQuestion={handleJumpQuestion}
            onOpenDrawer={setDrawerTarget}
          />
        )}

        {view === 'library' && <LibraryView />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" role="tablist" aria-label="移动端底部导航">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'mockbank'}
          className="mobile-bottom-nav__btn"
          onClick={() => switchView('mockbank')}
        >
          <BookOpenCheck size={17} aria-hidden="true" />
          <span>在线刷题</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'proofmap'}
          className="mobile-bottom-nav__btn"
          onClick={() => switchView('proofmap')}
        >
          <GitBranch size={17} aria-hidden="true" />
          <span>证明脉络</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'library'}
          className="mobile-bottom-nav__btn"
          onClick={() => switchView('library')}
        >
          <Library size={17} aria-hidden="true" />
          <span>原件直读</span>
        </button>
      </nav>

      <ProvenanceDrawer target={drawerTarget} onClose={() => setDrawerTarget(null)} />

      {/* Quick Search Command Palette (Ctrl+K) */}
      {quickOpen && (
        <div className="modal-scrim" onClick={() => setQuickOpen(false)} role="dialog" aria-modal="true" aria-label="全局快速检索">
          <div className="panel panel--framed quick-modal" onClick={(e) => e.stopPropagation()}>
            <div className="quick-modal__bar">
              <Search size={16} />
              <input
                autoFocus
                type="search"
                className="quick-modal__input"
                placeholder="检索题目、定理、原文句子或加密原件，例如：CT-SSM、WB-INDI、PG-SAPG、Passivity、SPD-RLS、SYN001、Slotine…"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
              />
              <button type="button" className="icon-btn icon-btn--sm" onClick={() => setQuickOpen(false)} aria-label="关闭快速检索">
                <X size={15} />
              </button>
            </div>

            <div className="quick-modal__body">
              {!quickQuery.trim() ? (
                <p className="quick-modal__hint">输入关键词即可直达对应题目或打开论文原件 PDF。</p>
              ) : (
                <>
                  {quickResults.qs.length > 0 && (
                    <div className="quick-group">
                      <div className="quick-group__title">匹配题目</div>
                      {quickResults.qs.map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          className="quick-row"
                          onClick={() => {
                            setQuickOpen(false);
                            handleJumpQuestion(q.id);
                          }}
                        >
                          <span className="mono quick-row__id">{q.id}</span>
                          <span className="quick-row__text">{q.title}</span>
                          <span className="meta-chip">{q.type}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {quickResults.docs.length > 0 && (
                    <div className="quick-group">
                      <div className="quick-group__title">匹配原件 PDF</div>
                      {quickResults.docs.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          className="quick-row"
                          onClick={() => {
                            setQuickOpen(false);
                            setDrawerTarget({
                              docId: d.id,
                              page: 1,
                              initialMode: 'full',
                            });
                          }}
                        >
                          <span className="mono quick-row__id">{d.code}</span>
                          <span className="quick-row__text">{d.shortTitle}</span>
                          <span className="meta-chip">{d.pages}p</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {quickResults.qs.length === 0 && quickResults.docs.length === 0 && (
                    <p className="quick-modal__hint">未找到匹配结果，请更换关键词重试。</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Help Modal (?) */}
      {shortcutsOpen && (
        <div
          className="modal-scrim"
          onClick={() => setShortcutsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="键盘快捷键说明"
        >
          <div className="panel panel--framed shortcuts-modal" onClick={(e) => e.stopPropagation()}>
            <div className="shortcuts-modal__head">
              <strong>键盘快捷键</strong>
              <button
                type="button"
                className="icon-btn icon-btn--sm"
                onClick={() => setShortcutsOpen(false)}
                aria-label="关闭快捷键说明"
              >
                <X size={15} />
              </button>
            </div>
            <div className="shortcuts-modal__body">
              <div className="shortcut-row">
                <kbd className="kbd mono shortcut-row__key">← / →</kbd>
                <span className="shortcut-row__desc">在刷题视图切换上一题与下一题</span>
              </div>
              <div className="shortcut-row">
                <kbd className="kbd mono shortcut-row__key">A – D / 1 – 4</kbd>
                <span className="shortcut-row__desc">快速点选选择题对应选项</span>
              </div>
              <div className="shortcut-row">
                <kbd className="kbd mono shortcut-row__key">Ctrl + K</kbd>
                <span className="shortcut-row__desc">打开全局快速检索面板</span>
              </div>
              <div className="shortcut-row">
                <kbd className="kbd mono shortcut-row__key">?</kbd>
                <span className="shortcut-row__desc">打开或关闭快捷键说明窗口</span>
              </div>
              <div className="shortcut-row">
                <kbd className="kbd mono shortcut-row__key">Esc</kbd>
                <span className="shortcut-row__desc">关闭当前抽屉、弹窗或移动端答题卡</span>
              </div>
            </div>
          </div>
        </div>
      )}
      {swWaitingWorker && (
        <div className="sw-update-toast" role="status" aria-live="polite">
          <span>发现新版本内容已就绪</span>
          <button
            type="button"
            className="btn btn--primary btn--xs"
            onClick={() => swWaitingWorker.postMessage({ type: 'SKIP_WAITING' })}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>点击刷新</span>
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            aria-label="稍后刷新"
            onClick={() => setSwWaitingWorker(null)}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
