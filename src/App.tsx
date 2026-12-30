import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react';
import { ControllerFinderView } from './components/ControllerFinderView';
import { NandDetailModal } from './components/NandDetailModal';
import { NandEditorialGrid } from './components/NandEditorialGrid';
import { AppLanguage, AppTheme, COPY } from './utils/i18n';
import {
  extractPackageCategories,
  filterNandRecords,
  NandFilterState,
  NandRecord,
  normalizeFlashIdInput,
  parseFlashDataRecord,
  sanitizePartNumberQuery,
  sortCellTypes,
  sortPackageCategories,
} from './utils/nandParser';
import { SEED_FLASH_RECORDS } from './utils/seedData';

type AppView = 'nand' | 'controller';

const INITIAL_RECORDS: NandRecord[] = SEED_FLASH_RECORDS.map((entry) =>
  parseFlashDataRecord(entry.raw, entry.hotScore, '2026-12-09T12:00:00.000Z'),
).filter((r): r is NandRecord => r !== null);

const STORAGE_LANG_KEY = 'blackflash-lang';
const STORAGE_THEME_KEY = 'blackflash-theme';

function readInitialLang(): AppLanguage {
  if (typeof window === 'undefined') return 'id';
  const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
  return saved === 'en' ? 'en' : 'id';
}

function readInitialTheme(): AppTheme {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
  return saved === 'light' ? 'light' : 'dark';
}

function isStaticOfflineHost(): boolean {
  if (typeof window === 'undefined') return false;
  if (
    window.location.protocol === 'file:' ||
    window.location.protocol === 'app:' ||
    window.location.protocol === 'capacitor:'
  ) {
    return true;
  }
  const win = window as Window & {
    __BLACKFLASH_OFFLINE__?: boolean;
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (win.__BLACKFLASH_OFFLINE__) return true;
  if (win.Capacitor?.isNativePlatform?.()) return true;
  return window.location.hostname.toLowerCase().endsWith('github.io');
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('nand');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lang, setLang] = useState<AppLanguage>(readInitialLang);
  const [theme, setTheme] = useState<AppTheme>(readInitialTheme);

  const [records, setRecords] = useState<NandRecord[]>(INITIAL_RECORDS);
  const [selectedRecord, setSelectedRecord] = useState<NandRecord | null>(null);
  const [isModalLoadingDetails, setIsModalLoadingDetails] = useState(false);
  const [selectedController, setSelectedController] = useState<string>('SM2258XT');

  const [filters, setFilters] = useState<NandFilterState>({
    query: '',
    brand: 'all',
    cellType: 'all',
    packageType: 'all',
    controller: 'all',
  });

  const [isQuerying, setIsQuerying] = useState(false);
  const [queryMessage, setQueryMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const [footerPn, setFooterPn] = useState('');

  const t = COPY[lang];

  // Sync theme (.dark class on <html>) & lang attribute
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage access restrictions
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // Ignore storage access restrictions
    }
  }, [lang]);

  // Silent background data sync from backend or static GitHub Pages catalog
  useEffect(() => {
    let active = true;
    let source: EventSource | null = null;
    const isStaticOffline = isStaticOfflineHost();

    const loadStaticCatalog = async (): Promise<void> => {
      try {
        const res = await fetch('./data/nand-catalog.json');
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) return;
        const data = (await res.json()) as { records?: NandRecord[] };
        if (active && Array.isArray(data.records) && data.records.length > 0) {
          setRecords(data.records);
        }
      } catch {
        // Keep seeded records if static catalog is absent
      }
    };

    const loadFromBackend = async (): Promise<void> => {
      if (isStaticOffline) {
        await loadStaticCatalog();
        return;
      }

      try {
        const res = await fetch('/api/nand');
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('Backend API unavailable');
        }
        const data = (await res.json()) as { records?: NandRecord[] };
        if (active && Array.isArray(data.records) && data.records.length > 0) {
          setRecords(data.records);
        }
        if (active) {
          source = new EventSource('/api/stream');
          source.onmessage = (event) => {
            if (!active) return;
            try {
              const payload = JSON.parse(event.data) as { records?: NandRecord[] };
              if (Array.isArray(payload.records) && payload.records.length > 0) {
                setRecords(payload.records);
              }
            } catch {
              // Ignore malformed event
            }
          };
        }
      } catch {
        await loadStaticCatalog();
      }
    };

    void loadFromBackend();

    return () => {
      active = false;
      source?.close();
    };
  }, []);

  const filteredRecords = useMemo(() => filterNandRecords(records, filters), [records, filters]);

  const uniqueBrands = useMemo(
    () => Array.from(new Set(records.map((r) => r.brand))).sort(),
    [records],
  );
  const uniqueCellTypes = useMemo(
    () => sortCellTypes(Array.from(new Set(records.map((r) => r.cellType)))),
    [records],
  );
  const uniquePackageCategories = useMemo(
    () =>
      sortPackageCategories(
        Array.from(new Set(records.flatMap((r) => extractPackageCategories(r.packageType)))),
      ),
    [records],
  );

  const resetFilters = useCallback(() => {
    setFilters({
      query: '',
      brand: 'all',
      cellType: 'all',
      packageType: 'all',
      controller: 'all',
    });
    setQueryMessage(null);
  }, []);

  const executeLiveQuery = useCallback(
    async (rawInput: string): Promise<void> => {
      const trimmed = rawInput.trim();
      if (!trimmed) {
        setQueryMessage({
          type: 'error',
          text: t.query.emptyError,
        });
        return;
      }

      const qUpper = trimmed.toUpperCase();
      const fidNorm = normalizeFlashIdInput(trimmed);
      const localMatches = filterNandRecords(records, {
        ...filters,
        query: trimmed,
      });

      const exactLocal = records.find(
        (r) =>
          r.partNumber.toUpperCase() === qUpper ||
          (fidNorm !== null && r.flashIds.includes(fidNorm)),
      );

      const isStaticOffline = isStaticOfflineHost();
      const canQueryBackend = !isStaticOffline && Boolean(fidNorm || sanitizePartNumberQuery(trimmed));

      if (!canQueryBackend) {
        if (exactLocal) {
          setSelectedRecord(exactLocal);
          setQueryMessage({
            type: 'success',
            text: t.query.showing(exactLocal.partNumber, exactLocal.brand, exactLocal.capacityRaw),
          });
        } else if (localMatches.length > 0) {
          setFilters((prev) => ({ ...prev, query: trimmed }));
          if (localMatches.length === 1) {
            setSelectedRecord(localMatches[0]);
          }
          setQueryMessage({
            type: 'success',
            text: t.query.foundCount(localMatches.length, trimmed),
          });
        } else {
          setQueryMessage({
            type: 'error',
            text: t.query.notFound(trimmed),
          });
        }
        return;
      }

      setIsQuerying(true);
      setQueryMessage({
        type: 'info',
        text: t.query.searching(trimmed),
      });

      try {
        const res = await fetch(`/api/nand/query?pn=${encodeURIComponent(trimmed)}`);
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('Static hosting mode');
        }
        const data = (await res.json()) as {
          record?: NandRecord | null;
          error?: string;
        };

        if (res.ok && data.record) {
          const found = data.record;
          setRecords((prev) => {
            const exists = prev.some(
              (r) => r.partNumber.toUpperCase() === found.partNumber.toUpperCase(),
            );
            return exists
              ? prev.map((r) =>
                  r.partNumber.toUpperCase() === found.partNumber.toUpperCase() ? found : r,
                )
              : [found, ...prev];
          });
          setSelectedRecord(found);
          setQueryMessage({
            type: 'success',
            text: t.query.showing(found.partNumber, found.brand, found.capacityRaw),
          });
          return;
        }

        if (exactLocal) {
          setSelectedRecord(exactLocal);
          setQueryMessage({
            type: 'success',
            text: t.query.showing(exactLocal.partNumber, exactLocal.brand, exactLocal.capacityRaw),
          });
          return;
        }

        if (localMatches.length > 0) {
          setFilters((prev) => ({ ...prev, query: trimmed }));
          if (localMatches.length === 1) {
            setSelectedRecord(localMatches[0]);
          }
          setQueryMessage({
            type: 'success',
            text: t.query.foundCount(localMatches.length, trimmed),
          });
          return;
        }

        setQueryMessage({
          type: 'error',
          text: data.error || t.query.notFoundCatalog(trimmed),
        });
      } catch {
        if (exactLocal) {
          setSelectedRecord(exactLocal);
          setQueryMessage({
            type: 'success',
            text: t.query.showing(exactLocal.partNumber, exactLocal.brand, exactLocal.capacityRaw),
          });
        } else if (localMatches.length > 0) {
          setFilters((prev) => ({ ...prev, query: trimmed }));
          if (localMatches.length === 1) {
            setSelectedRecord(localMatches[0]);
          }
          setQueryMessage({
            type: 'success',
            text: t.query.foundCount(localMatches.length, trimmed),
          });
        } else {
          setQueryMessage({
            type: 'error',
            text: t.query.notFoundCatalog(trimmed),
          });
        }
      } finally {
        setIsQuerying(false);
      }
    },
    [records, filters, t],
  );

  const handleInspectRecord = useCallback(async (record: NandRecord): Promise<void> => {
    setSelectedRecord(record);

    const needsHydration = !record.pageSizeDisplay && !record.pagesPerBlock && !record.asyncTiming;
    if (!needsHydration) {
      setIsModalLoadingDetails(false);
      return;
    }

    if (isStaticOfflineHost()) {
      setIsModalLoadingDetails(false);
      return;
    }

    setIsModalLoadingDetails(true);
    try {
      const res = await fetch(`/api/nand/query?pn=${encodeURIComponent(record.partNumber)}`);
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) return;
      const data = (await res.json()) as { record?: NandRecord | null };
      if (data.record) {
        const hydrated = data.record;
        setRecords((prev) =>
          prev.map((r) =>
            r.partNumber.toUpperCase() === hydrated.partNumber.toUpperCase() ? hydrated : r,
          ),
        );
        setSelectedRecord((curr) =>
          curr && curr.partNumber.toUpperCase() === record.partNumber.toUpperCase()
            ? hydrated
            : curr,
        );
      }
    } catch {
      // Retain basic record when hydration fails transiently or in static mode
    } finally {
      setIsModalLoadingDetails(false);
    }
  }, []);

  const handleSelectPartNumber = useCallback(
    (partNumber: string): void => {
      const existing = records.find(
        (r) => r.partNumber.toUpperCase() === partNumber.trim().toUpperCase(),
      );
      if (existing) {
        void handleInspectRecord(existing);
      } else {
        void executeLiveQuery(partNumber);
      }
    },
    [records, handleInspectRecord, executeLiveQuery],
  );

  const handleJumpToController = (ctrlName: string): void => {
    setSelectedController(ctrlName);
    setActiveView('controller');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0E1117] text-slate-900 dark:text-slate-100 transition-colors duration-150">
      {/* Editorial Top Bar: 3 Zones (Wordmark — Nav Links — Utilities) */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0E1117]/95 backdrop-blur-xs border-b border-slate-200 dark:border-white/[0.06]">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('nand');
            }}
            className="text-lg font-bold font-display tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            BlackFlash
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium" aria-label={t.footer.navigation}>
            <button
              type="button"
              onClick={() => setActiveView('nand')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeView === 'nand'
                  ? 'text-slate-900 dark:text-white border-[#EC265F]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border-transparent'
              }`}
            >
              {t.nav.nandQuery}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('controller')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeView === 'controller'
                  ? 'text-slate-900 dark:text-white border-[#EC265F]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border-transparent'
              }`}
            >
              {t.nav.controllerFinder}
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Language Switcher (ID / EN) */}
            <div
              role="group"
              aria-label={t.nav.langLabel}
              className="inline-flex items-center p-0.5 rounded-sm bg-slate-100 dark:bg-[#141822] border border-slate-200 dark:border-white/10"
              data-testid="language-switcher"
            >
              <button
                type="button"
                onClick={() => setLang('id')}
                aria-pressed={lang === 'id'}
                className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'id'
                    ? 'bg-[#EC265F] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#EC265F] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            {/* Light / Dark Mode Switcher */}
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark}
              data-testid="theme-toggle"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-sm bg-slate-100 dark:bg-[#141822] hover:bg-slate-200 dark:hover:bg-[#1D2332] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.nav.lightLabel}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.nav.darkLabel}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={t.nav.toggleMenu}
              className="md:hidden p-2 rounded-sm text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white dark:bg-[#12161F] border-b border-slate-200 dark:border-white/10 px-4 py-3 space-y-2 shadow-lg">
            <button
              type="button"
              onClick={() => {
                setActiveView('nand');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2 rounded-sm text-sm font-medium ${
                activeView === 'nand'
                  ? 'bg-[#EC265F] text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {t.nav.nandQuery}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('controller');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2 rounded-sm text-sm font-medium ${
                activeView === 'controller'
                  ? 'bg-[#EC265F] text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {t.nav.controllerFinder}
            </button>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main id="top" className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeView === 'nand' ? (
          <NandEditorialGrid
            lang={lang}
            records={filteredRecords}
            allRecords={records}
            allRecordsCount={records.length}
            filters={filters}
            uniqueBrands={uniqueBrands}
            uniqueCellTypes={uniqueCellTypes}
            uniquePackageCategories={uniquePackageCategories}
            isQuerying={isQuerying}
            queryMessage={queryMessage}
            onChangeFilters={setFilters}
            onResetFilters={resetFilters}
            onExecuteQuery={(q) => void executeLiveQuery(q)}
            onSelectRecord={(rec) => void handleInspectRecord(rec)}
            onOpenControllerFinder={() => setActiveView('controller')}
          />
        ) : (
          <ControllerFinderView
            lang={lang}
            records={records}
            initialController={selectedController}
            onSelectNand={(rec) => void handleInspectRecord(rec)}
          />
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="bg-slate-100 dark:bg-[#090B10] border-t border-slate-200 dark:border-white/[0.06] mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-8 text-xs">
          <div className="space-y-2.5">
            <h3 className="font-mono uppercase tracking-[0.14em] text-slate-500 text-[11px]">
              {t.footer.navigation}
            </h3>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => setActiveView('nand')}
                  className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  {t.nav.nandQuery}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveView('controller')}
                  className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  {t.nav.controllerFinder}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono uppercase tracking-[0.14em] text-slate-500 text-[11px]">
              {t.footer.manufacturers}
            </h3>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
              {['Intel', 'Toshiba / Kioxia', 'Samsung', 'SK Hynix', 'Micron', 'YMTC'].map((brand) => (
                <li key={brand}>
                  <button
                    type="button"
                    onClick={() => {
                      setFilters((prev) => ({ ...prev, brand }));
                      setActiveView('nand');
                    }}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {brand}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono uppercase tracking-[0.14em] text-slate-500 text-[11px]">
              {t.footer.popularControllers}
            </h3>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-400 font-mono">
              {['SM2258XT', 'MAP1202', 'YS9082HC', 'PS3111', 'CBM2199E'].map((ctrl) => (
                <li key={ctrl}>
                  <button
                    type="button"
                    onClick={() => handleJumpToController(ctrl)}
                    className="hover:text-cyan-700 dark:hover:text-[#22D3EE] cursor-pointer"
                  >
                    {ctrl}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 sm:col-span-4 lg:col-span-2 space-y-3">
            <h3 className="font-mono uppercase tracking-[0.14em] text-slate-500 text-[11px]">
              {t.footer.jumpPn}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!footerPn.trim()) return;
                setActiveView('nand');
                void executeLiveQuery(footerPn);
              }}
              className="flex items-center border-b border-slate-300 dark:border-white/15 pb-1.5"
            >
              <label htmlFor="footer-pn-input" className="sr-only">
                {t.footer.jumpPn}
              </label>
              <input
                id="footer-pn-input"
                type="text"
                value={footerPn}
                onChange={(e) => setFooterPn(e.target.value)}
                placeholder={t.footer.jumpPlaceholder}
                className="flex-1 bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label={t.footer.jumpAria}
                className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-slate-200 dark:border-white/[0.06] py-5 px-4 sm:px-6 lg:px-8 max-w-[1280px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div>{t.footer.tagline}</div>
          <div data-testid="flashmaster-credit">
            {t.footer.creditLabel}{' '}
            <a
              href="https://fm.itxtech.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-700 dark:text-[#22D3EE] hover:text-slate-900 dark:hover:text-white underline decoration-slate-300 dark:decoration-white/20 underline-offset-4"
            >
              iTXTech FlashMaster
            </a>{' '}
            (
            <a
              href="https://github.com/iTXTech/fdfdb"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-800 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline decoration-slate-300 dark:decoration-white/20 underline-offset-4"
            >
              fdfdb
            </a>
            {' & '}
            <a
              href="https://github.com/iTXTech/fdnext"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-800 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline decoration-slate-300 dark:decoration-white/20 underline-offset-4"
            >
              fdnext
            </a>
            )
          </div>
        </div>
      </footer>

      {/* Technical Editorial Detail Modal */}
      <NandDetailModal
        lang={lang}
        record={selectedRecord}
        allRecords={records}
        isLoadingDetails={isModalLoadingDetails}
        onClose={() => setSelectedRecord(null)}
        onSelectController={handleJumpToController}
        onSelectRecord={(rec) => void handleInspectRecord(rec)}
        onSelectPartNumber={handleSelectPartNumber}
      />
    </div>
  );
}
