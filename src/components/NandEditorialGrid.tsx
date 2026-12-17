import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Cpu, Layers, Search, X } from 'lucide-react';
import { AppLanguage, COPY, localizeValue } from '../utils/i18n';
import {
  formatFlashIdSpaced,
  formatNandDescriptor,
  getNandSearchSuggestions,
  NandFilterState,
  NandRecord,
  NandSearchSuggestion,
} from '../utils/nandParser';
import { VendorEmblem } from './VendorBadge';

interface NandEditorialGridProps {
  lang: AppLanguage;
  records: NandRecord[];
  allRecords: NandRecord[];
  allRecordsCount: number;
  filters: NandFilterState;
  uniqueBrands: string[];
  uniqueCellTypes: string[];
  uniquePackageCategories: string[];
  isQuerying: boolean;
  queryMessage: { type: 'success' | 'error' | 'info'; text: string } | null;
  onChangeFilters: (updater: (prev: NandFilterState) => NandFilterState) => void;
  onResetFilters: () => void;
  onExecuteQuery: (query: string) => void;
  onSelectRecord: (record: NandRecord) => void;
  onOpenControllerFinder: () => void;
}

const QUICK_SAMPLE_PNS = [
  'PF29F32B2ALCMG2',
  '89D3AC32C600',
  'TH58TEG7DCJBA4C',
  'H27Q1T8PFB',
  'SK Hynix 16nm TLC 128Gb/CE 128Gb/Die',
];

export const NandEditorialGrid: React.FC<NandEditorialGridProps> = ({
  lang,
  records,
  allRecords,
  allRecordsCount,
  filters,
  uniqueBrands,
  uniqueCellTypes,
  uniquePackageCategories,
  isQuerying,
  queryMessage,
  onChangeFilters,
  onResetFilters,
  onExecuteQuery,
  onSelectRecord,
  onOpenControllerFinder,
}) => {
  const [bentoVisibleCount, setBentoVisibleCount] = useState(6);
  const [carouselOffset, setCarouselOffset] = useState(0);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const t = COPY[lang].grid;

  const suggestions = useMemo(
    () => getNandSearchSuggestions(allRecords, filters.query, 6),
    [allRecords, filters.query],
  );

  useEffect(() => {
    setCarouselOffset(0);
  }, [filters.query, filters.brand, filters.cellType, filters.packageType]);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent): void => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSuggestionsOpen(false);
        setHighlightedIdx(-1);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const bentoRecords = useMemo(
    () => records.slice(0, bentoVisibleCount),
    [records, bentoVisibleCount],
  );

  const sidebarRecords = useMemo(() => records.slice(0, 6), [records]);

  const carouselPageSize = 4;
  const maxCarouselOffset = Math.max(0, records.length - carouselPageSize);
  const safeOffset = Math.min(carouselOffset, maxCarouselOffset);
  const carouselRecords = useMemo(
    () => records.slice(safeOffset, safeOffset + carouselPageSize),
    [records, safeOffset],
  );

  const handleSelectSuggestion = (item: NandSearchSuggestion): void => {
    onChangeFilters((prev) => ({ ...prev, query: item.record.partNumber }));
    setSuggestionsOpen(false);
    setHighlightedIdx(-1);
    onSelectRecord(item.record);
  };

  const handleSearchSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (suggestionsOpen && highlightedIdx >= 0 && suggestions[highlightedIdx]) {
      handleSelectSuggestion(suggestions[highlightedIdx]);
      return;
    }
    setSuggestionsOpen(false);
    setHighlightedIdx(-1);
    onExecuteQuery(filters.query);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (!suggestionsOpen || suggestions.length === 0) {
      if (e.key === 'Escape') setSuggestionsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSuggestionsOpen(false);
      setHighlightedIdx(-1);
    }
  };

  const showDropdown =
    suggestionsOpen && filters.query.trim().length > 0 && suggestions.length > 0;

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.brand !== 'all' ||
    filters.cellType !== 'all' ||
    filters.packageType !== 'all';

  return (
    <div className="space-y-10">
      {/* Top 2-Column Featured Spotlight Split */}
      <section aria-label={t.spotlightTitle} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left Featured Card: Direct NAND Query */}
        <div className="relative bg-white dark:bg-[#141822] border border-slate-200 dark:border-white/[0.08] rounded-sm p-6 sm:p-8 flex flex-col justify-between min-h-[250px] shadow-xs dark:shadow-none">
          <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
            <svg
              viewBox="0 0 360 220"
              className="absolute right-0 top-0 h-full w-auto opacity-10 sm:opacity-15"
            >
              <g stroke="#94A3B8" strokeWidth="1" fill="none">
                <rect x="130" y="30" width="160" height="160" rx="4" />
                <rect x="155" y="55" width="110" height="110" rx="2" />
                <line x1="100" y1="60" x2="130" y2="60" />
                <line x1="100" y1="90" x2="130" y2="90" />
                <line x1="100" y1="120" x2="130" y2="120" />
                <line x1="100" y1="150" x2="130" y2="150" />
                <line x1="290" y1="60" x2="320" y2="60" />
                <line x1="290" y1="90" x2="320" y2="90" />
                <line x1="290" y1="120" x2="320" y2="120" />
                <line x1="290" y1="150" x2="320" y2="150" />
              </g>
            </svg>
          </div>

          <div className="relative z-10 space-y-2">
            <div className="text-xs font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              {t.spotlightKicker}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">
              {t.spotlightTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md">
              {t.spotlightDesc}
            </p>
          </div>

          <div className="relative z-20 mt-6 space-y-3" ref={searchBoxRef}>
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <label htmlFor="editorial-nand-query" className="sr-only">
                  {t.spotlightTitle}
                </label>
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="editorial-nand-query"
                  type="text"
                  autoComplete="off"
                  role="combobox"
                  aria-expanded={showDropdown}
                  aria-controls="nand-search-suggestions"
                  aria-autocomplete="list"
                  value={filters.query}
                  onFocus={() => {
                    if (filters.query.trim()) setSuggestionsOpen(true);
                  }}
                  onChange={(e) => {
                    const nextQuery = e.target.value;
                    onChangeFilters((prev) => ({ ...prev, query: nextQuery }));
                    setSuggestionsOpen(nextQuery.trim().length > 0);
                    setHighlightedIdx(-1);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={t.searchPlaceholder}
                  className="w-full pl-10 pr-9 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0E14] border border-slate-300 dark:border-white/15 rounded-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-cyan-600 dark:focus:border-[#22D3EE] focus:outline-none"
                />

                {filters.query && (
                  <button
                    type="button"
                    aria-label={t.clearSearch}
                    onClick={() => {
                      onChangeFilters((prev) => ({ ...prev, query: '' }));
                      setSuggestionsOpen(false);
                      setHighlightedIdx(-1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}

                {showDropdown && (
                  <div
                    id="nand-search-suggestions"
                    role="listbox"
                    aria-label={t.spotlightTitle}
                    className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/15 rounded-sm shadow-2xl divide-y divide-slate-100 dark:divide-white/[0.06] max-h-72 overflow-y-auto"
                  >
                    {suggestions.map((item, idx) => {
                      const isActive = idx === highlightedIdx;
                      const fullDescriptor = formatNandDescriptor(item.record);
                      return (
                        <button
                          key={item.record.partNumber}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onClick={() => handleSelectSuggestion(item)}
                          onMouseEnter={() => setHighlightedIdx(idx)}
                          className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#EC265F]/15 dark:bg-[#EC265F]/25'
                              : 'hover:bg-slate-50 dark:hover:bg-white/[0.05]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <VendorEmblem vendor={item.record.brand} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white truncate">
                                  {item.record.partNumber}
                                </span>
                                {item.matchType !== 'Part Number' && (
                                  <span className="font-mono text-[11px] text-cyan-700 dark:text-[#22D3EE] truncate">
                                    {item.matchType}:{' '}
                                    {item.matchType === 'NAND ID'
                                      ? formatFlashIdSpaced(item.matchValue)
                                      : item.matchValue}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                                {fullDescriptor || item.record.brand} · {item.record.capacityRaw || '-'} ·{' '}
                                {localizeValue(item.record.packageType, lang)}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                            {item.record.controllers.length} Ctrl
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={isQuerying}
                className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-slate-900 dark:bg-white text-white dark:text-[#0E1117] hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-60 rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isQuerying ? t.searchingBtn : t.searchBtn}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="text-slate-500">{t.examples}</span>
              {QUICK_SAMPLE_PNS.map((pn) => (
                <button
                  key={pn}
                  type="button"
                  onClick={() => {
                    onChangeFilters((prev) => ({ ...prev, query: pn }));
                    setSuggestionsOpen(false);
                    onExecuteQuery(pn);
                  }}
                  className="font-mono text-slate-700 dark:text-slate-300 hover:text-cyan-700 dark:hover:text-[#22D3EE] underline decoration-slate-300 dark:decoration-white/20 underline-offset-4 cursor-pointer"
                >
                  {pn}
                </button>
              ))}
            </div>

            {queryMessage && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  queryMessage.type === 'error'
                    ? 'text-rose-600 dark:text-rose-400'
                    : queryMessage.type === 'success'
                      ? 'text-cyan-700 dark:text-[#22D3EE]'
                      : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {queryMessage.text}
              </p>
            )}
          </div>
        </div>

        {/* Right Featured Card: Controller Matcher Spotlight */}
        <div className="relative overflow-hidden bg-white dark:bg-[#141822] border border-slate-200 dark:border-white/[0.08] rounded-sm p-6 sm:p-8 flex flex-col justify-between min-h-[250px] shadow-xs dark:shadow-none">
          <svg
            aria-hidden="true"
            viewBox="0 0 280 200"
            className="absolute right-3 bottom-3 w-52 h-36 opacity-15 sm:opacity-25 pointer-events-none"
          >
            <g stroke="#22D3EE" strokeWidth="1.2" fill="none">
              <rect x="55" y="30" width="170" height="125" rx="6" stroke="#64748B" />
              <circle cx="95" cy="70" r="14" />
              <circle cx="140" cy="70" r="14" stroke="#EC265F" />
              <circle cx="185" cy="70" r="14" />
              <rect x="80" y="106" width="120" height="24" rx="2" stroke="#64748B" />
              <line x1="92" y1="118" x2="188" y2="118" stroke="#22D3EE" />
            </g>
          </svg>

          <div className="relative z-10 space-y-2.5 max-w-md">
            <div className="text-xs font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-[#22D3EE]">
              {t.ctrlSpotlightKicker}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">
              {t.ctrlSpotlightTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.ctrlSpotlightDescPrefix}
              <span className="font-mono text-slate-900 dark:text-slate-200">SM2258XT</span>,{' '}
              <span className="font-mono text-slate-900 dark:text-slate-200">MAP1202</span>,{' '}
              <span className="font-mono text-slate-900 dark:text-slate-200">YS9082HC</span>
              {t.ctrlSpotlightDescMid}
              <span className="font-mono text-slate-900 dark:text-slate-200">PS3111</span>
              {t.ctrlSpotlightDescSuffix}
            </p>
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenControllerFinder}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#EC265F] hover:bg-[#d81e53] text-white rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.openCtrlFinder}</span>
            </button>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {t.indexedParts(allRecordsCount)}
            </span>
          </div>
        </div>
      </section>

      {/* Middle Editorial Bento Grid + Right Sidebar Feed */}
      <section aria-label={t.catalogTitle} className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Layers className="w-4 h-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <h2 className="text-lg font-semibold font-display text-slate-900 dark:text-white">
              {t.catalogTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label={t.filterBrand}
              value={filters.brand}
              onChange={(e) =>
                onChangeFilters((prev) => ({ ...prev, brand: e.target.value }))
              }
              className="px-3 py-1.5 text-xs bg-white dark:bg-[#141822] border border-slate-300 dark:border-white/10 rounded-sm text-slate-800 dark:text-slate-200 focus:border-[#EC265F] focus:outline-none"
            >
              <option value="all">{t.allBrands(uniqueBrands.length)}</option>
              {uniqueBrands.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </select>

            <select
              aria-label={t.filterCell}
              value={filters.cellType}
              onChange={(e) =>
                onChangeFilters((prev) => ({ ...prev, cellType: e.target.value }))
              }
              className="px-3 py-1.5 text-xs bg-white dark:bg-[#141822] border border-slate-300 dark:border-white/10 rounded-sm text-slate-800 dark:text-slate-200 focus:border-[#EC265F] focus:outline-none"
            >
              <option value="all">{t.allCells}</option>
              {uniqueCellTypes.map((cell) => (
                <option key={cell} value={cell}>
                  {localizeValue(cell, lang)}
                </option>
              ))}
            </select>

            <select
              aria-label={t.filterPkg}
              value={filters.packageType}
              onChange={(e) =>
                onChangeFilters((prev) => ({ ...prev, packageType: e.target.value }))
              }
              className="px-3 py-1.5 text-xs bg-white dark:bg-[#141822] border border-slate-300 dark:border-white/10 rounded-sm text-slate-800 dark:text-slate-200 focus:border-[#EC265F] focus:outline-none"
            >
              <option value="all">{t.allPkgs(uniquePackageCategories.length)}</option>
              {uniquePackageCategories.map((pkg) => (
                <option key={pkg} value={pkg}>
                  {pkg === 'BGA' || pkg === 'LGA' || pkg === 'TSOP'
                    ? `${pkg} ${t.allPkgTypeSuffix}`
                    : pkg}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-3 py-1.5 text-xs font-medium text-cyan-700 dark:text-[#22D3EE] hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.resetFilters}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 Columns: Asymmetric Bento Grid of Light/Dark + Crimson-Pink Highlight Cards */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            {bentoRecords.length === 0 ? (
              <div className="bg-white dark:bg-[#141822] border border-slate-200 dark:border-white/[0.08] rounded-sm p-12 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t.emptyFilterTitle}
                </p>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="mt-4 px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-[#EC265F] text-white rounded-sm hover:bg-[#d81e53] cursor-pointer"
                >
                  {t.showAllNands}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" data-testid="nand-bento-grid">
                {bentoRecords.map((rec, idx) => {
                  const isCrimson = idx === 1 || idx === 2 || idx === 5;
                  const isTall = idx === 2;
                  const fullDescriptor = formatNandDescriptor(rec);

                  return (
                    <button
                      key={rec.partNumber}
                      type="button"
                      onClick={() => onSelectRecord(rec)}
                      className={`group text-left rounded-sm p-5 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer border ${
                        isTall ? 'sm:row-span-2 min-h-[260px]' : 'min-h-[210px]'
                      } ${
                        isCrimson
                          ? 'bg-[#EC265F] border-[#EC265F] text-white shadow-sm'
                          : 'bg-white dark:bg-[#141822] border-slate-200 dark:border-white/[0.08] hover:border-slate-400 dark:hover:border-white/25 text-slate-900 dark:text-slate-100 shadow-xs dark:shadow-none'
                      }`}
                    >
                      {/* Card Top Metadata */}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <VendorEmblem vendor={rec.brand} size="sm" inverted={isCrimson} />
                          <span className={isCrimson ? 'text-white/90 font-medium truncate' : 'text-slate-600 dark:text-slate-400 truncate'}>
                            {rec.capacityRaw || '-'} · {localizeValue(rec.cellType, lang)}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 font-mono tabular-nums px-1.5 py-0.5 border text-[11px] rounded-xs shrink-0 ${
                            isCrimson
                              ? 'border-white/40 text-white'
                              : 'border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {rec.controllers.length}
                        </span>
                      </div>

                      {/* Subtle Center Visual Line / Chip Footprint for Neutral Cards */}
                      {!isCrimson && (
                        <div className="my-4 flex items-center gap-2 opacity-75">
                          <div className="h-[1px] flex-1 bg-slate-200 dark:bg-white/10" />
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {localizeValue(rec.packageType, lang)}
                          </span>
                          <div className="h-[1px] flex-1 bg-slate-200 dark:bg-white/10" />
                        </div>
                      )}

                      {/* Card Bottom Title & ID */}
                      <div className="mt-auto space-y-1.5 pt-4">
                        <div
                          className={`text-xs truncate font-mono ${
                            isCrimson ? 'text-white/90' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {fullDescriptor || rec.brand}
                        </div>
                        <h3 className="text-base sm:text-lg font-bold font-mono tracking-tight leading-snug break-all">
                          {rec.partNumber}
                        </h3>
                        <p
                          className={`font-mono text-xs truncate ${
                            isCrimson ? 'text-white/85' : 'text-cyan-700 dark:text-[#22D3EE]'
                          }`}
                        >
                          {rec.flashIds[0]
                            ? formatFlashIdSpaced(rec.flashIds[0])
                            : `${rec.ceCount || '-'} CE / ${rec.dieCount || '-'} Die`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Subtle pagination indicator dots below Bento Grid */}
            {records.length > 6 && (
              <div className="flex items-center justify-center gap-2 pt-1">
                {[6, 12, 18].map((step) => (
                  <button
                    key={step}
                    type="button"
                    aria-label={t.showCardsCount(step)}
                    onClick={() => setBentoVisibleCount(step)}
                    className={`w-1.5 h-1.5 rounded-full transition-colors cursor-pointer ${
                      bentoVisibleCount >= step
                        ? 'bg-[#EC265F]'
                        : 'bg-slate-300 dark:bg-white/20 hover:bg-slate-400 dark:hover:bg-white/40'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right 4 Columns: Vertical Feed Sidebar */}
          <aside
            aria-label={t.popularChips}
            className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-sm overflow-hidden shadow-xs dark:shadow-none"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.07] flex items-center justify-between">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-600 dark:text-slate-300">
                {t.popularChips}
              </h3>
              <span className="font-mono tabular-nums text-xs text-slate-500">
                {records.length}
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {sidebarRecords.map((rec, idx) => {
                const isHighlightedRow = idx === 1;
                return (
                  <button
                    key={rec.partNumber}
                    type="button"
                    onClick={() => onSelectRecord(rec)}
                    className={`w-full text-left px-5 py-3.5 transition-colors flex items-center gap-3 cursor-pointer ${
                      isHighlightedRow
                        ? 'bg-[#EC265F]/10 dark:bg-[#EC265F]/15 hover:bg-[#EC265F]/20 dark:hover:bg-[#EC265F]/25'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <VendorEmblem vendor={rec.brand} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {rec.partNumber}
                      </div>
                      <div className="text-[11px] text-slate-700 dark:text-slate-300 truncate mt-0.5 font-mono">
                        {formatNandDescriptor(rec) || rec.brand}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {rec.capacityRaw || '-'} · {rec.controllers.length} Ctrl
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-white/[0.07]">
              <button
                type="button"
                onClick={() =>
                  setBentoVisibleCount((prev) =>
                    prev >= records.length ? 6 : Math.min(records.length, prev + 6),
                  )
                }
                className="w-full py-2.5 px-4 text-xs font-semibold uppercase tracking-wider bg-[#EC265F] hover:bg-[#d81e53] text-white rounded-sm transition-colors cursor-pointer"
              >
                {bentoVisibleCount >= records.length ? t.showLess : t.loadMore}
              </button>
            </div>
          </aside>
        </div>
      </section>

      {/* Bottom 4-Card Horizontal Carousel Strip */}
      <section aria-label={t.quickExplore} className="relative pt-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-mono uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400">
            {t.quickExplore}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCarouselOffset((prev) => Math.max(0, prev - 4))}
              disabled={safeOffset === 0}
              aria-label={t.prevCards}
              className="w-8 h-8 rounded-full bg-white dark:bg-[#161B26] border border-slate-300 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-white/25 disabled:opacity-35 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setCarouselOffset((prev) => Math.min(maxCarouselOffset, prev + 4))}
              disabled={safeOffset >= maxCarouselOffset}
              aria-label={t.nextCards}
              className="w-8 h-8 rounded-full bg-white dark:bg-[#161B26] border border-slate-300 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-white/25 disabled:opacity-35 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="nand-carousel-strip">
          {carouselRecords.map((rec, idx) => {
            const isPinkStrip = idx === 1;
            return (
              <button
                key={rec.partNumber}
                type="button"
                onClick={() => onSelectRecord(rec)}
                className="text-left bg-white dark:bg-[#141822] border border-slate-200 dark:border-white/[0.08] hover:border-slate-400 dark:hover:border-white/20 rounded-sm overflow-hidden flex flex-col justify-between transition-colors cursor-pointer shadow-xs dark:shadow-none"
              >
                <div
                  className={`h-[68px] px-4 py-3 flex items-center justify-between gap-2 ${
                    isPinkStrip
                      ? 'bg-gradient-to-br from-[#EC265F] to-[#9D174D] text-white'
                      : 'bg-slate-100 dark:bg-[#191F2C] text-slate-800 dark:text-white/95'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <VendorEmblem vendor={rec.brand} size="md" inverted={isPinkStrip} />
                    <span className="text-xs font-medium truncate">
                      {rec.brand}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[11px] shrink-0 ${
                      isPinkStrip ? 'text-white/85' : 'text-slate-600 dark:text-white/75'
                    }`}
                  >
                    {localizeValue(rec.workingMode, lang)}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-mono text-sm font-bold text-slate-900 dark:text-white truncate">
                      {rec.partNumber}
                    </h3>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed font-mono">
                      {formatNandDescriptor(rec) || `${rec.brand} ${localizeValue(rec.cellType, lang)}`}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {rec.capacityRaw || '-'} · {localizeValue(rec.packageType, lang)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <span>
                      CE {rec.ceCount || '-'} · Die {rec.dieCount || '-'}
                    </span>
                    <span className="text-cyan-700 dark:text-[#22D3EE]">{rec.controllers.length} Ctrl</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
