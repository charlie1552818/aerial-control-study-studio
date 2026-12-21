import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, HelpCircle, Search, X } from 'lucide-react';
import type { StudyPaper } from '../types/study';

/** Compact circular progress ring for top bar status widget */
export function ProgressRing({
  value,
  max,
  size = 22,
  strokeWidth = 2.6,
  ariaLabel,
}: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  ariaLabel?: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct);
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="progress-ring"
      aria-label={ariaLabel}
      role={ariaLabel ? 'img' : undefined}
      aria-hidden={ariaLabel ? undefined : true}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--color-border-strong)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

/** Shared usage tip + content-role color legend popover */
export function UsageTipPopover({
  label = '使用说明',
  summary,
}: {
  label?: string;
  summary: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="tip-popover-wrap" ref={wrapRef}>
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
      >
        <HelpCircle size={15} aria-hidden="true" />
        <span>{label}</span>
      </button>

      {open && (
        <div className="tip-popover" role="dialog" aria-label={label}>
          <div className="tip-popover__head">
            <strong>快速上手</strong>
            <button
              type="button"
              className="icon-btn icon-btn--xs"
              aria-label="关闭使用说明"
              onClick={() => setOpen(false)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
          <p className="tip-popover__body">{summary}</p>
          <div className="role-legend" aria-label="内容区块样式图例">
            <div className="role-legend__title">界面色块图例</div>
            <div className="role-legend__grid">
              <span className="role-swatch role-swatch--question">题目卡片：暖白强边框与方角投影</span>
              <span className="role-swatch role-swatch--answer">标准解答：松绿左竖条与分步公式</span>
              <span className="role-swatch role-swatch--textbook">原件溯源：金橙上边框与页内高亮截图</span>
              <span className="role-swatch role-swatch--pitfall">实验诊断：赭石色标记待补测缺口</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Single-row horizontally scrollable chip strip with soft edge fades and arrow buttons */
export function ScrollStrip({
  children,
  className = '',
  role,
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  role?: string;
  ariaLabel?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [fadeLeft, setFadeLeft] = useState(false);
  const [fadeRight, setFadeRight] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const update = () => {
      setFadeLeft(el.scrollLeft > 4);
      setFadeRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    update();
    const raf = window.requestAnimationFrame(update);
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      if (el.scrollWidth <= el.clientWidth + 4) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const atStart = el.scrollLeft <= 1 && e.deltaY < 0;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;
      if (atStart || atEnd) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.cancelAnimationFrame(raf);
      el.removeEventListener('scroll', update);
      el.removeEventListener('wheel', onWheel);
      ro.disconnect();
    };
  }, [children]);

  const scrollByStep = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(220, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div
      className={`scroll-strip ${fadeLeft ? 'scroll-strip--fade-l' : ''} ${fadeRight ? 'scroll-strip--fade-r' : ''} ${className}`}
    >
      {fadeLeft && (
        <button
          type="button"
          className="scroll-strip__arrow scroll-strip__arrow--left"
          aria-label="向左滚动更多选项"
          title="向左滚动"
          onClick={() => scrollByStep(-1)}
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
      )}
      <div ref={scrollerRef} className="scroll-strip__inner" role={role} aria-label={ariaLabel}>
        {children}
      </div>
      {fadeRight && (
        <button
          type="button"
          className="scroll-strip__arrow scroll-strip__arrow--right"
          aria-label="向右滚动更多选项"
          title="向右滚动"
          onClick={() => scrollByStep(1)}
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Empty state block with icon, short message, and optional action button */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon" aria-hidden="true">
        {icon}
      </div>
      <h3 className="empty-state__title">{title}</h3>
      {description && <p className="empty-state__desc">{description}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}

/** Searchable grouped paper combobox matching ds-exam-studio */
export function PaperCombobox({
  papers,
  selectedPaperId,
  paperRounds,
  onSelectPaper,
}: {
  papers: StudyPaper[];
  selectedPaperId: number;
  paperRounds: Record<number, number>;
  onSelectPaper: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedPaper = papers.find((p) => p.id === selectedPaperId) ?? papers[0];
  const selectedRound = selectedPaper ? paperRounds[selectedPaper.id] ?? 1 : 1;

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, StudyPaper[]>();
    for (const p of papers) {
      if (
        q &&
        !p.code.toLowerCase().includes(q) &&
        !p.titleZh.toLowerCase().includes(q) &&
        !p.titleEn.toLowerCase().includes(q) &&
        !p.authors.toLowerCase().includes(q) &&
        !p.venue.toLowerCase().includes(q) &&
        !p.track.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = map.get(p.track) ?? [];
      list.push(p);
      map.set(p.track, list);
    }
    return Array.from(map.entries()).map(([label, items]) => ({ label, items }));
  }, [papers, query]);

  return (
    <div className="combobox" ref={wrapRef}>
      <button
        type="button"
        className="combobox__trigger"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="选择刷题论文或文献"
        onClick={() => setOpen((v) => !v)}
      >
        <div className="combobox__value">
          <span className="combobox__title">
            {selectedPaper ? `${selectedPaper.code} ${selectedPaper.titleZh}` : '选择刷题论文'}
          </span>
          {selectedPaper && (
            <span className="combobox__meta mono">
              {selectedPaper.questionCount} 题 | 选 {selectedPaper.mcqCount} / 解 {selectedPaper.openCount} | 第{' '}
              {selectedRound} 轮
            </span>
          )}
        </div>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={open ? 'combobox__chev combobox__chev--open' : 'combobox__chev'}
        />
      </button>

      {open && (
        <div className="combobox__panel" role="listbox" aria-label={`全部 ${papers.length} 篇刷题目录`}>
          <div className="combobox__search">
            <Search size={14} aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              className="combobox__input"
              placeholder="搜索编号、中文标题、英文名或作者…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="icon-btn icon-btn--xs"
                aria-label="清空搜索"
                onClick={() => setQuery('')}
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="combobox__list">
            {grouped.length === 0 ? (
              <div className="combobox__empty">未找到匹配的论文或文献</div>
            ) : (
              grouped.map((g) => (
                <div key={g.label} className="combobox__group">
                  <div className="combobox__group-label">
                    <span>{g.label}</span>
                    <span className="mono">{g.items.length} 篇</span>
                  </div>
                  {g.items.map((p) => {
                    const active = p.id === selectedPaperId;
                    const round = paperRounds[p.id] ?? 1;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        className={active ? 'combobox__opt combobox__opt--active' : 'combobox__opt'}
                        onClick={() => {
                          onSelectPaper(p.id);
                          setOpen(false);
                          setQuery('');
                        }}
                      >
                        <div className="combobox__opt-main">
                          <span className="combobox__opt-title">
                            <span className="combobox__opt-id mono">{p.code}</span>
                            {p.titleZh}
                          </span>
                          <span className="combobox__opt-sub mono">
                            {p.questionCount} 题 | {p.venue} {p.year} | 第 {round} 轮
                          </span>
                        </div>
                        {active && <Check size={15} className="combobox__opt-check" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Accessible toggle switch matching ds-exam-studio */
export function ToggleSwitch({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  id?: string;
}) {
  return (
    <label className="switch-field" htmlFor={id}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        className={checked ? 'switch switch--on' : 'switch'}
        onClick={() => onChange(!checked)}
      >
        <span className="switch__thumb" />
      </button>
      <span className="switch-field__label">{label}</span>
    </label>
  );
}

/** Responsive mobile drawer / bottom sheet for Answer Sheet on < 1024px */
export function MobileSheet({
  open,
  title,
  onClose,
  variant = 'sheet',
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  variant?: 'drawer' | 'sheet';
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={variant === 'sheet' ? 'sheet-panel sheet-panel--bottom' : 'sheet-panel sheet-panel--left'}>
        <header className="sheet-panel__head">
          <strong>{title}</strong>
          <button type="button" className="icon-btn" aria-label={`关闭${title}`} onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="sheet-panel__body">{children}</div>
      </div>
    </div>
  );
}

/** Lightweight toast banner */
export function ToastNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="toast-notice" role="status" aria-live="polite">
      <Check size={15} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

/** ds-exam-studio style monochrome geometric quadrotor mark */
export function BrandMarkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="5.5" cy="5.5" r="2.9" stroke="currentColor" strokeWidth="2" />
      <circle cx="18.5" cy="5.5" r="2.9" stroke="currentColor" strokeWidth="2" />
      <circle cx="5.5" cy="18.5" r="2.9" stroke="currentColor" strokeWidth="2" />
      <circle cx="18.5" cy="18.5" r="2.9" stroke="currentColor" strokeWidth="2" />
      <path
        d="M7.6 7.6L16.4 16.4M16.4 7.6L7.6 16.4"
        stroke="currentColor"
        strokeWidth="2"
      />
      <rect x="9.5" y="9.5" width="5" height="5" fill="currentColor" />
    </svg>
  );
}
