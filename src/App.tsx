import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { ControllerFinderView } from './components/ControllerFinderView';
import { NandDetailModal } from './components/NandDetailModal';
import { NandEditorialGrid } from './components/NandEditorialGrid';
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

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('nand');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  // Silent background data sync from backend or static GitHub Pages catalog
  useEffect(() => {
    let active = true;
    let source: EventSource | null = null;
    const isGitHubPages =
      typeof window !== 'undefined' && window.location.hostname.toLowerCase().endsWith('github.io');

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
      if (isGitHubPages) {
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

  const executeLiveQuery = useCallback(async (rawInput: string): Promise<void> => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setQueryMessage({
        type: 'error',
        text: 'Masukkan kode Part Number, Flash ID, atau kata kunci NAND terlebih dahulu.',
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

    const isGitHubPages =
      typeof window !== 'undefined' && window.location.hostname.toLowerCase().endsWith('github.io');
    const canQueryBackend = !isGitHubPages && Boolean(fidNorm || sanitizePartNumberQuery(trimmed));

    if (!canQueryBackend) {
      if (exactLocal) {
        setSelectedRecord(exactLocal);
        setQueryMessage({
          type: 'success',
          text: `Menampilkan ${exactLocal.partNumber} (${exactLocal.brand} · ${exactLocal.capacityRaw || '-'}).`,
        });
      } else if (localMatches.length > 0) {
        setFilters((prev) => ({ ...prev, query: trimmed }));
        if (localMatches.length === 1) {
          setSelectedRecord(localMatches[0]);
        }
        setQueryMessage({
          type: 'success',
          text: `Menampilkan ${localMatches.length} chip NAND yang cocok dengan "${trimmed}".`,
        });
      } else {
        setQueryMessage({
          type: 'error',
          text: `Tidak ditemukan chip NAND untuk kata kunci "${trimmed}".`,
        });
      }
      return;
    }

    setIsQuerying(true);
    setQueryMessage({
      type: 'info',
      text: `Mencari spesifikasi ${trimmed}...`,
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
          text: `Menampilkan ${found.partNumber} (${found.brand} · ${found.capacityRaw || '-'}).`,
        });
        return;
      }

      if (exactLocal) {
        setSelectedRecord(exactLocal);
        setQueryMessage({
          type: 'success',
          text: `Menampilkan ${exactLocal.partNumber} (${exactLocal.brand} · ${exactLocal.capacityRaw || '-'}).`,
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
          text: `Menampilkan ${localMatches.length} chip NAND yang cocok dengan "${trimmed}".`,
        });
        return;
      }

      setQueryMessage({
        type: 'error',
        text: data.error || `Part number atau kata kunci "${trimmed}" tidak ditemukan.`,
      });
    } catch {
      if (exactLocal) {
        setSelectedRecord(exactLocal);
        setQueryMessage({
          type: 'success',
          text: `Menampilkan ${exactLocal.partNumber} (${exactLocal.brand} · ${exactLocal.capacityRaw || '-'}).`,
        });
      } else if (localMatches.length > 0) {
        setFilters((prev) => ({ ...prev, query: trimmed }));
        if (localMatches.length === 1) {
          setSelectedRecord(localMatches[0]);
        }
        setQueryMessage({
          type: 'success',
          text: `Menampilkan ${localMatches.length} chip NAND yang cocok dengan "${trimmed}".`,
        });
      } else {
        setQueryMessage({
          type: 'error',
          text: `Part number atau kata kunci "${trimmed}" tidak ditemukan di katalog.`,
        });
      }
    } finally {
      setIsQuerying(false);
    }
  }, [records, filters]);

  const handleInspectRecord = useCallback(async (record: NandRecord): Promise<void> => {
    setSelectedRecord(record);

    const needsHydration = !record.pageSizeDisplay && !record.pagesPerBlock && !record.asyncTiming;
    if (!needsHydration) {
      setIsModalLoadingDetails(false);
      return;
    }

    const isGitHubPages =
      typeof window !== 'undefined' && window.location.hostname.toLowerCase().endsWith('github.io');
    if (isGitHubPages) {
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
    <div className="min-h-screen flex flex-col bg-[#0E1117] text-slate-100">
      {/* Editorial Top Bar: 3 Zones (Wordmark — Nav Links — Primary Action) */}
      <header className="sticky top-0 z-30 h-16 bg-[#0E1117]/95 backdrop-blur-xs border-b border-white/[0.06]">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('nand');
            }}
            className="text-lg font-bold font-display tracking-tight text-white whitespace-nowrap shrink-0"
          >
            BlackFlash
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium" aria-label="Navigasi Utama">
            <button
              type="button"
              onClick={() => setActiveView('nand')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeView === 'nand'
                  ? 'text-white border-[#EC265F]'
                  : 'text-slate-400 hover:text-white border-transparent'
              }`}
            >
              Kueri NAND
            </button>
            <button
              type="button"
              onClick={() => setActiveView('controller')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeView === 'controller'
                  ? 'text-white border-[#EC265F]'
                  : 'text-slate-400 hover:text-white border-transparent'
              }`}
            >
              Cari Controller
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu navigasi"
              className="md:hidden p-2 rounded-sm text-slate-300 hover:text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#12161F] border-b border-white/10 px-4 py-3 space-y-2">
            <button
              type="button"
              onClick={() => {
                setActiveView('nand');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2 rounded-sm text-sm font-medium ${
                activeView === 'nand' ? 'bg-[#EC265F] text-white' : 'text-slate-300'
              }`}
            >
              Kueri NAND
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('controller');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2 rounded-sm text-sm font-medium ${
                activeView === 'controller' ? 'bg-[#EC265F] text-white' : 'text-slate-300'
              }`}
            >
              Cari Controller
            </button>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main id="top" className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeView === 'nand' ? (
          <NandEditorialGrid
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
            records={records}
            initialController={selectedController}
            onSelectNand={(rec) => void handleInspectRecord(rec)}
          />
        )}
      </main>

      {/* Dark Editorial Footer */}
      <footer className="bg-[#090B10] border-t border-white/[0.06] mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-8 text-xs">
          <div className="space-y-2.5">
            <h3 className="font-mono uppercase tracking-[0.14em] text-slate-500 text-[11px]">
              Navigasi
            </h3>
            <ul className="space-y-1.5 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => setActiveView('nand')}
                  className="hover:text-white cursor-pointer"
                >
                  Kueri NAND
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveView('controller')}
                  className="hover:text-white cursor-pointer"
                >
                  Cari Controller
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono uppercase tracking-[0.14em] text-slate-500 text-[11px]">
              Produsen
            </h3>
            <ul className="space-y-1.5 text-slate-400">
              {['Intel', 'Toshiba / Kioxia', 'Samsung', 'SK Hynix', 'Micron', 'YMTC'].map((brand) => (
                <li key={brand}>
                  <button
                    type="button"
                    onClick={() => {
                      setFilters((prev) => ({ ...prev, brand }));
                      setActiveView('nand');
                    }}
                    className="hover:text-white cursor-pointer"
                  >
                    {brand}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono uppercase tracking-[0.14em] text-slate-500 text-[11px]">
              Controller Populer
            </h3>
            <ul className="space-y-1.5 text-slate-400 font-mono">
              {['SM2258XT', 'MAP1202', 'YS9082HC', 'PS3111', 'CBM2199E'].map((ctrl) => (
                <li key={ctrl}>
                  <button
                    type="button"
                    onClick={() => handleJumpToController(ctrl)}
                    className="hover:text-[#22D3EE] cursor-pointer"
                  >
                    {ctrl}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 sm:col-span-4 lg:col-span-2 space-y-3">
            <h3 className="font-mono uppercase tracking-[0.14em] text-slate-500 text-[11px]">
              Lompat ke Part Number
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!footerPn.trim()) return;
                setActiveView('nand');
                void executeLiveQuery(footerPn);
              }}
              className="flex items-center border-b border-white/15 pb-1.5"
            >
              <label htmlFor="footer-pn-input" className="sr-only">
                Masukkan Part Number
              </label>
              <input
                id="footer-pn-input"
                type="text"
                value={footerPn}
                onChange={(e) => setFooterPn(e.target.value)}
                placeholder="Masukkan Part Number atau Flash ID..."
                className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Cari Part Number dari footer"
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-white/[0.06] py-5 px-4 sm:px-6 lg:px-8 max-w-[1280px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
          <div>
            BlackFlash · Referensi Spesifikasi NAND &amp; Kompatibilitas Controller
          </div>
          <div data-testid="flashmaster-credit">
            Kredit Data &amp; Dekoder:{' '}
            <a
              href="https://fm.itxtech.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#22D3EE] hover:text-white underline decoration-white/20 underline-offset-4"
            >
              iTXTech FlashMaster
            </a>{' '}
            (
            <a
              href="https://github.com/iTXTech/fdfdb"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:text-white underline decoration-white/20 underline-offset-4"
            >
              fdfdb
            </a>
            {' & '}
            <a
              href="https://github.com/iTXTech/fdnext"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:text-white underline decoration-white/20 underline-offset-4"
            >
              fdnext
            </a>
            )
          </div>
        </div>
      </footer>

      {/* Technical Editorial Detail Modal */}
      <NandDetailModal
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
