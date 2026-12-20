import { useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Library,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GDUT_HOLDINGS_NOTE, GDUT_TEXTBOOK_HOLDINGS } from '../data/gdutHoldings';
import { PDF_CATALOG, PDF_CATALOG_BY_ID, type PdfCatalogDoc } from '../data/pdfCatalog.generated';
import { downloadDecryptedPdf } from '../utils/cryptoVault';
import { EncryptedPdfCanvas } from './EncryptedPdfCanvas';

export function LibraryView() {
  const [activeTrack, setActiveTrack] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [activeDoc, setActiveDoc] = useState<PdfCatalogDoc>(() => PDF_CATALOG[0]);
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(activeDoc ? activeDoc.pages : 1);
  const [pageInput, setPageInput] = useState('1');
  const [zoom, setZoom] = useState(1);
  const [nativeFallback, setNativeFallback] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [showGdutPanel, setShowGdutPanel] = useState(false);

  const tracks = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of PDF_CATALOG) {
      map.set(d.subGroup, (map.get(d.subGroup) || 0) + 1);
    }
    return Array.from(map.entries());
  }, []);

  const groupedDocs = useMemo(() => {
    const kw = query.trim().toLowerCase();
    const list = PDF_CATALOG.filter((d) => {
      if (activeTrack !== 'ALL' && d.subGroup !== activeTrack) return false;
      if (!kw) return true;
      return (
        d.id.toLowerCase().includes(kw) ||
        d.shortTitle.toLowerCase().includes(kw) ||
        d.title.toLowerCase().includes(kw) ||
        d.authorOrMeta.toLowerCase().includes(kw) ||
        d.subGroup.toLowerCase().includes(kw)
      );
    });
    const map = new Map<string, PdfCatalogDoc[]>();
    for (const d of list) {
      const arr = map.get(d.subGroup) || [];
      arr.push(d);
      map.set(d.subGroup, arr);
    }
    return Array.from(map.entries());
  }, [activeTrack, query]);

  const selectDoc = (doc: PdfCatalogDoc) => {
    setActiveDoc(doc);
    setPageNum(1);
    setPageInput('1');
    setTotalPages(doc.pages);
    setZoom(1);
    setNativeFallback(false);
  };

  const goPage = (next: number) => {
    const clamped = Math.max(1, Math.min(totalPages, next));
    setPageNum(clamped);
    setPageInput(String(clamped));
  };

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoom((z) => {
      const next = e.deltaY < 0 ? z + 0.15 : z - 0.15;
      return Math.round(Math.max(0.6, Math.min(2.6, next)) * 100) / 100;
    });
  };

  const handleDownload = async () => {
    if (!activeDoc) return;
    setDownloading(true);
    try {
      await downloadDecryptedPdf(activeDoc.pdfUrl, `${activeDoc.id}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  if (!activeDoc) {
    return <div className="panel empty-state">暂无可加载的加密文献索引。</div>;
  }

  return (
    <div className="library-layout">
      <aside className="panel library-sidebar">
        <div className="library-sidebar__head">
          <Library size={16} />
          <strong>全套 {PDF_CATALOG.length} 份加密原件库</strong>
        </div>

        <div className="lib-track-pills">
          <button
            type="button"
            className={activeTrack === 'ALL' ? 'filter-chip filter-chip--active' : 'filter-chip'}
            onClick={() => setActiveTrack('ALL')}
          >
            全部 {PDF_CATALOG.length}
          </button>
          {tracks.map(([name, cnt]) => (
            <button
              key={name}
              type="button"
              className={activeTrack === name ? 'filter-chip filter-chip--active' : 'filter-chip'}
              onClick={() => setActiveTrack(name)}
            >
              {name} {cnt}
            </button>
          ))}
        </div>

        <div className="lib-search-wrap">
          <Search size={14} />
          <input
            type="search"
            className="lib-search-input"
            placeholder="筛选编号、论文标题、作者或期刊…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="lib-list">
          {groupedDocs.map(([subGroup, items]) => (
            <div key={subGroup} className="lib-group">
              <div className="lib-group__title">
                <span>{subGroup}</span>
                <span className="mono">{items.length}</span>
              </div>
              {items.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  className={doc.id === activeDoc.id ? 'lib-item lib-item--active' : 'lib-item'}
                  onClick={() => selectDoc(doc)}
                >
                  <span className="lib-item__title">
                    <span className="mono">{doc.code}</span> {doc.shortTitle}
                  </span>
                  <span className="lib-item__meta mono">
                    {doc.pages}p / {doc.sizeMb} MB
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </aside>

      <section className="panel library-reader">
        <header className="reader-head">
          <div className="reader-head__info">
            <h2 className="reader-head__title">
              <span className="mono">{activeDoc.code}</span> {activeDoc.title}
            </h2>
            <p className="reader-head__sub">{activeDoc.authorOrMeta}</p>
          </div>

          <div className="drawer-toolbar__group">
            <button
              type="button"
              className={showGdutPanel ? 'btn btn--primary btn--sm' : 'btn btn--secondary btn--sm'}
              onClick={() => setShowGdutPanel((v) => !v)}
            >
              <BookMarked size={14} />
              <span>广工馆藏与开源教材对照</span>
              {showGdutPanel ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            <button
              type="button"
              className="icon-btn icon-btn--sm"
              disabled={pageNum <= 1}
              onClick={() => goPage(pageNum - 1)}
              title="上一页"
            >
              <ChevronLeft size={15} />
            </button>
            <form
              className="page-jump-form"
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number.parseInt(pageInput, 10);
                if (Number.isFinite(parsed)) goPage(parsed);
              }}
            >
              <input
                className="page-jump-input mono"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                aria-label="跳转页码"
              />
              <span className="mono page-jump-total">/ {totalPages}</span>
            </form>
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              disabled={pageNum >= totalPages}
              onClick={() => goPage(pageNum + 1)}
              title="下一页"
            >
              <ChevronRight size={15} />
            </button>

            <button
              type="button"
              className="icon-btn icon-btn--sm"
              onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.15) * 100) / 100))}
              title="缩小"
            >
              <ZoomOut size={15} />
            </button>
            <button type="button" className="btn btn--quiet btn--sm mono" onClick={() => setZoom(1)}>
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              onClick={() => setZoom((z) => Math.min(2.6, Math.round((z + 0.15) * 100) / 100))}
              title="放大"
            >
              <ZoomIn size={15} />
            </button>

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={downloading}
              onClick={handleDownload}
            >
              <Download size={14} />
              <span>{downloading ? '解密中…' : '下载 PDF'}</span>
            </button>
          </div>
        </header>

        {showGdutPanel && (
          <section className="gdut-panel" aria-label="广工图书馆经典教材馆藏核查与开源讲义对照表">
            <p className="gdut-panel__note">{GDUT_HOLDINGS_NOTE}</p>
            <div className="gdut-table-wrap">
              <table className="gdut-table">
                <thead>
                  <tr>
                    <th>经典教材与作者</th>
                    <th>广工馆藏状态与索书号</th>
                    <th>电子书核查与站内开源讲义</th>
                    <th>直达站内原件</th>
                  </tr>
                </thead>
                <tbody>
                  {GDUT_TEXTBOOK_HOLDINGS.map((item) => {
                    const targetDoc = PDF_CATALOG_BY_ID[item.openAccessDocId];
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="gdut-book-title">{item.bookTitle}</div>
                          <div className="gdut-book-authors">{item.authors}</div>
                        </td>
                        <td>
                          <span className="gdut-status-badge">{item.gdutStatus}</span>
                          <div className="gdut-call mono">{item.callNumbers}</div>
                          <div className="gdut-loc">{item.campusLocation}</div>
                        </td>
                        <td className="gdut-ebook">{item.ebookStatus}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn--secondary btn--xs"
                            disabled={!targetDoc}
                            onClick={() => {
                              if (targetDoc) {
                                selectDoc(targetDoc);
                                setShowGdutPanel(false);
                              }
                            }}
                          >
                            <BookOpen size={12} />
                            <span>{item.openAccessLabel}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <div className="reader-body" onWheel={handleWheel}>
          <EncryptedPdfCanvas
            pdfUrl={activeDoc.pdfUrl}
            pageNum={pageNum}
            zoom={zoom}
            docTitle={activeDoc.shortTitle}
            nativeFallback={nativeFallback}
            onToggleNative={setNativeFallback}
            onLoadedPageCount={(n) => setTotalPages(n)}
          />
        </div>
      </section>
    </div>
  );
}
