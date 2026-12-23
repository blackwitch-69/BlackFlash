import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { AppLanguage, COPY, localizeValue } from '../utils/i18n';
import {
  buildControllerCompatibilityIndex,
  classifyControllerSpec,
  classifyControllerVendor,
  ControllerCompatibilitySummary,
  ControllerInterfaceCategory,
  ControllerVendorFamily,
  extractPackageCategories,
  findNandsByController,
  formatFlashIdSpaced,
  formatNandDescriptor,
  getControllerSearchSuggestions,
  NandRecord,
  sortCellTypes,
  sortPackageCategories,
} from '../utils/nandParser';
import { VendorEmblem } from './VendorBadge';

interface ControllerFinderViewProps {
  lang: AppLanguage;
  records: NandRecord[];
  initialController: string;
  onSelectNand: (record: NandRecord) => void;
}

const POPULAR_CONTROLLERS = ['SM2258XT', 'SM2259XT2', 'MAP1202', 'YS9082HC', 'PS3111', 'CBM2199E', 'IS917'];

export const ControllerFinderView: React.FC<ControllerFinderViewProps> = ({
  lang,
  records,
  initialController,
  onSelectNand,
}) => {
  const [selectedController, setSelectedController] = useState(initialController || 'SM2258XT');
  const [searchFilter, setSearchFilter] = useState('');
  const [vendorTab, setVendorTab] = useState<'Semua' | ControllerVendorFamily>('Semua');
  const [interfaceTab, setInterfaceTab] = useState<'Semua' | ControllerInterfaceCategory>('Semua');
  const [brandFilter, setBrandFilter] = useState('all');
  const [cellFilter, setCellFilter] = useState('all');
  const [packageFilter, setPackageFilter] = useState('all');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [visibleCount, setVisibleCount] = useState(24);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const t = COPY[lang].ctrl;

  useEffect(() => {
    if (initialController) {
      setSelectedController(initialController);
      setSearchFilter('');
      setBrandFilter('all');
      setCellFilter('all');
      setPackageFilter('all');
      setVisibleCount(24);
    }
  }, [initialController]);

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

  const controllerIndex = useMemo(() => buildControllerCompatibilityIndex(records), [records]);

  const vendorTabs = useMemo(() => {
    const counts = new Map<ControllerVendorFamily, number>();
    for (const c of controllerIndex) {
      counts.set(c.vendor, (counts.get(c.vendor) || 0) + 1);
    }
    const orderedVendors = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([vendor]) => vendor);
    return ['Semua', ...orderedVendors] as ('Semua' | ControllerVendorFamily)[];
  }, [controllerIndex]);

  const interfaceTabs = useMemo(() => {
    const preferredOrder: ControllerInterfaceCategory[] = [
      'M.2 NVMe',
      'SATA',
      'USB Flash',
      'USB-SATA Bridge',
      'PATA / IDE',
    ];
    const present = new Set(controllerIndex.map((c) => c.interfaceCategory));
    const ordered = preferredOrder.filter((cat) => present.has(cat));
    return ['Semua', ...ordered] as ('Semua' | ControllerInterfaceCategory)[];
  }, [controllerIndex]);

  const controllerSuggestions = useMemo(
    () => getControllerSearchSuggestions(controllerIndex, searchFilter, 7),
    [controllerIndex, searchFilter],
  );

  const filteredControllers = useMemo(() => {
    const q = searchFilter.trim().toUpperCase();
    return controllerIndex.filter((ctrl) => {
      if (vendorTab !== 'Semua' && ctrl.vendor !== vendorTab) return false;
      if (interfaceTab !== 'Semua' && ctrl.interfaceCategory !== interfaceTab) return false;
      if (
        q &&
        !ctrl.name.toUpperCase().includes(q) &&
        !ctrl.vendor.toUpperCase().includes(q) &&
        !ctrl.interfaceCategory.toUpperCase().includes(q) &&
        !ctrl.interfaceDetail.toUpperCase().includes(q) &&
        !ctrl.generation.toUpperCase().includes(q) &&
        !ctrl.maxNandSize.toUpperCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [controllerIndex, vendorTab, interfaceTab, searchFilter]);

  const activeControllerName = selectedController.trim();
  const activeControllerSummary = useMemo(
    () => controllerIndex.find((c) => c.name.toUpperCase() === activeControllerName.toUpperCase()) || null,
    [controllerIndex, activeControllerName],
  );
  const activeControllerSpec = useMemo(
    () => (activeControllerName ? classifyControllerSpec(activeControllerName) : null),
    [activeControllerName],
  );
  const matchedNandsRaw = useMemo(() => {
    if (!activeControllerName) return [];
    return findNandsByController(records, activeControllerName);
  }, [records, activeControllerName]);

  const availableBrands = useMemo(
    () => Array.from(new Set(matchedNandsRaw.map((n) => n.brand))).sort(),
    [matchedNandsRaw],
  );
  const availableCells = useMemo(
    () => sortCellTypes(Array.from(new Set(matchedNandsRaw.map((n) => n.cellType)))),
    [matchedNandsRaw],
  );
  const availablePackages = useMemo(
    () =>
      sortPackageCategories(
        Array.from(new Set(matchedNandsRaw.flatMap((n) => extractPackageCategories(n.packageType)))),
      ),
    [matchedNandsRaw],
  );

  const matchedNands = useMemo(() => {
    return matchedNandsRaw.filter((rec) => {
      if (brandFilter !== 'all' && rec.brand !== brandFilter) return false;
      if (cellFilter !== 'all' && rec.cellType !== cellFilter) return false;
      if (packageFilter !== 'all') {
        const cats = extractPackageCategories(rec.packageType);
        const matchesPkg =
          packageFilter === 'BGA'
            ? cats.some((c) => c === 'BGA' || c.startsWith('BGA-'))
            : packageFilter === 'LGA'
              ? cats.some((c) => c === 'LGA' || c.startsWith('LGA-'))
              : packageFilter === 'TSOP'
                ? cats.some((c) => c === 'TSOP' || c.startsWith('TSOP-'))
                : cats.includes(packageFilter) ||
                  rec.packageType.toUpperCase() === packageFilter.toUpperCase();
        if (!matchesPkg) return false;
      }
      return true;
    });
  }, [matchedNandsRaw, brandFilter, cellFilter, packageFilter]);

  const handleSelectController = (name: string, clearSearch = false): void => {
    setSelectedController(name);
    if (clearSearch) {
      setSearchFilter('');
      setVendorTab('Semua');
      setInterfaceTab('Semua');
    }
    setBrandFilter('all');
    setCellFilter('all');
    setPackageFilter('all');
    setVisibleCount(24);
  };

  const handleSelectSuggestion = (ctrl: ControllerCompatibilitySummary): void => {
    setSearchFilter(ctrl.name);
    setSelectedController(ctrl.name);
    setVendorTab('Semua');
    setInterfaceTab('Semua');
    setSuggestionsOpen(false);
    setHighlightedIdx(-1);
    setBrandFilter('all');
    setCellFilter('all');
    setPackageFilter('all');
    setVisibleCount(24);
  };

  const handleSearchSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (suggestionsOpen && highlightedIdx >= 0 && controllerSuggestions[highlightedIdx]) {
      handleSelectSuggestion(controllerSuggestions[highlightedIdx]);
      return;
    }
    const trimmed = searchFilter.trim();
    if (trimmed) {
      const exactMatch = controllerIndex.find(
        (c) => c.name.toUpperCase() === trimmed.toUpperCase(),
      );
      if (exactMatch) {
        handleSelectSuggestion(exactMatch);
        return;
      }
      if (controllerSuggestions[0]) {
        handleSelectSuggestion(controllerSuggestions[0]);
        return;
      }
      setSelectedController(trimmed);
      setVendorTab('Semua');
      setInterfaceTab('Semua');
    }
    setSuggestionsOpen(false);
    setHighlightedIdx(-1);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (!suggestionsOpen || controllerSuggestions.length === 0) {
      if (e.key === 'Escape') setSuggestionsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % controllerSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        prev <= 0 ? controllerSuggestions.length - 1 : prev - 1,
      );
    } else if (e.key === 'Enter' && highlightedIdx >= 0 && controllerSuggestions[highlightedIdx]) {
      e.preventDefault();
      handleSelectSuggestion(controllerSuggestions[highlightedIdx]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSuggestionsOpen(false);
      setHighlightedIdx(-1);
    }
  };

  const showDropdown =
    suggestionsOpen && searchFilter.trim().length > 0 && controllerSuggestions.length > 0;

  return (
    <div className="space-y-8">
      {/* Top Controller Search Banner */}
      <section className="bg-white dark:bg-[#141822] border border-slate-200 dark:border-white/[0.08] rounded-sm p-6 sm:p-8 space-y-5 shadow-xs dark:shadow-none">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-[#22D3EE]">
              {t.kicker}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">
              {t.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {t.desc}
            </p>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3" ref={searchBoxRef as unknown as React.RefObject<HTMLFormElement>}>
          <div className="relative flex-1">
            <label htmlFor="controller-search-input" className="sr-only">
              {t.inputLabel}
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="controller-search-input"
              type="text"
              autoComplete="off"
              role="combobox"
              aria-expanded={showDropdown}
              aria-controls="controller-search-suggestions"
              aria-autocomplete="list"
              value={searchFilter}
              onFocus={() => {
                if (searchFilter.trim()) setSuggestionsOpen(true);
              }}
              onChange={(e) => {
                const next = e.target.value;
                setSearchFilter(next);
                setSuggestionsOpen(next.trim().length > 0);
                setHighlightedIdx(-1);
                if (next.trim()) {
                  const qUpper = next.trim().toUpperCase();
                  setSelectedController(next.trim());
                  if (vendorTab !== 'Semua') {
                    const hasInCurrentVendor = controllerIndex.some(
                      (c) =>
                        c.vendor === vendorTab &&
                        (c.name.toUpperCase().includes(qUpper) ||
                          c.vendor.toUpperCase().includes(qUpper)),
                    );
                    if (!hasInCurrentVendor) {
                      setVendorTab('Semua');
                    }
                  }
                  if (interfaceTab !== 'Semua') {
                    const hasInCurrentInterface = controllerIndex.some(
                      (c) =>
                        c.interfaceCategory === interfaceTab &&
                        (c.name.toUpperCase().includes(qUpper) ||
                          c.interfaceCategory.toUpperCase().includes(qUpper) ||
                          c.generation.toUpperCase().includes(qUpper)),
                    );
                    if (!hasInCurrentInterface) {
                      setInterfaceTab('Semua');
                    }
                  }
                }
                setBrandFilter('all');
                setCellFilter('all');
                setPackageFilter('all');
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={t.placeholder}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0E14] border border-slate-300 dark:border-white/15 rounded-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#EC265F] focus:outline-none"
            />

            {showDropdown && (
              <div
                id="controller-search-suggestions"
                role="listbox"
                aria-label={t.inputLabel}
                className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/15 rounded-sm shadow-2xl divide-y divide-slate-100 dark:divide-white/[0.06] max-h-72 overflow-y-auto"
              >
                {controllerSuggestions.map((ctrl, idx) => {
                  const isActive = idx === highlightedIdx;
                  return (
                    <button
                      key={ctrl.name}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelectSuggestion(ctrl)}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#EC265F]/15 dark:bg-[#EC265F]/25'
                          : 'hover:bg-slate-50 dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <VendorEmblem vendor={ctrl.vendor} size="sm" />
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {ctrl.name}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                            {localizeValue(ctrl.vendor, lang)} · {localizeValue(ctrl.shortLabel, lang)} · Max {ctrl.maxNandSize}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-xs text-cyan-700 dark:text-[#22D3EE] shrink-0">
                        {ctrl.compatibleCount} NAND
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#EC265F] hover:bg-[#d81e53] text-white rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.searchBtn}
            </button>
            {searchFilter && (
              <button
                type="button"
                onClick={() => {
                  setSearchFilter('');
                  setSuggestionsOpen(false);
                  setHighlightedIdx(-1);
                }}
                className="px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#1A202E] hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.clearBtn}
              </button>
            )}
          </div>
        </form>

        {/* Quick Controller Buttons, Interface Tabs & Vendor Tabs */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5" data-testid="controller-interface-tabs">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mr-1.5">
              {t.interfaceLabel}
            </span>
            {interfaceTabs.map((iface) => {
              const active = interfaceTab === iface;
              return (
                <button
                  key={iface}
                  type="button"
                  onClick={() => setInterfaceTab(iface)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#22D3EE] text-[#0E1117] font-semibold'
                      : 'bg-slate-100 dark:bg-[#0E1117] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/[0.08]'
                  }`}
                >
                  {iface === 'Semua' ? t.allInterfaces : localizeValue(iface, lang)}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {vendorTabs.map((vendor) => {
                const active = vendorTab === vendor;
                return (
                  <button
                    key={vendor}
                    type="button"
                    onClick={() => setVendorTab(vendor)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#EC265F] text-white'
                        : 'bg-slate-100 dark:bg-[#0E1117] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/[0.07]'
                    }`}
                  >
                    {localizeValue(vendor, lang)}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="text-slate-500">{t.popularLabel}</span>
              {POPULAR_CONTROLLERS.map((ctrl) => (
                <button
                  key={ctrl}
                  type="button"
                  onClick={() => handleSelectController(ctrl, true)}
                  className={`font-mono transition-colors cursor-pointer ${
                    activeControllerName.toUpperCase() === ctrl
                      ? 'text-cyan-700 dark:text-[#22D3EE] underline underline-offset-4'
                      : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {ctrl}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Left Controller Catalog List + Right Compatible NAND Pairings */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 4 Columns: Selectable Controller Directory */}
        <aside
          aria-label={t.seriesHeading}
          className="lg:col-span-4 bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-sm overflow-hidden shadow-xs dark:shadow-none"
        >
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.07] flex items-center justify-between">
            <h2 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-600 dark:text-slate-300">
              {t.seriesHeading}
            </h2>
            <span className="font-mono tabular-nums text-xs text-slate-500">
              {t.seriesCount(filteredControllers.length)}
            </span>
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.06]" data-testid="controller-list">
            {filteredControllers.length === 0 ? (
              <div className="p-6 text-center space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
                <p>{t.emptySeries}</p>
                {(vendorTab !== 'Semua' || interfaceTab !== 'Semua') && (
                  <button
                    type="button"
                    onClick={() => {
                      setVendorTab('Semua');
                      setInterfaceTab('Semua');
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-[#1A202E] hover:bg-[#EC265F] text-slate-900 dark:text-white hover:text-white border border-slate-300 dark:border-white/10 rounded-sm transition-colors cursor-pointer"
                  >
                    {t.showAllVendorIface}
                  </button>
                )}
              </div>
            ) : (
              filteredControllers.map((ctrl) => {
                const isSelected = ctrl.name.toUpperCase() === activeControllerName.toUpperCase();
                return (
                  <button
                    key={ctrl.name}
                    type="button"
                    onClick={() => handleSelectController(ctrl.name)}
                    className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EC265F] text-white'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.03] text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <VendorEmblem vendor={ctrl.vendor} size="sm" inverted={isSelected} />
                      <div className="min-w-0">
                        <div className="font-mono text-sm font-semibold truncate">{ctrl.name}</div>
                        <div
                          className={`text-[11px] truncate mt-0.5 ${
                            isSelected ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {localizeValue(ctrl.vendor, lang)} · {localizeValue(ctrl.shortLabel, lang)} · Max {ctrl.maxNandSize}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`font-mono tabular-nums text-xs shrink-0 ${
                        isSelected ? 'text-white font-semibold' : 'text-cyan-700 dark:text-[#22D3EE]'
                      }`}
                    >
                      {ctrl.compatibleCount} NAND
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right 8 Columns: Compatible NAND Chips for Selected Controller */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white dark:bg-[#141822] border border-slate-200 dark:border-white/[0.08] rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs dark:shadow-none">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-3.5 min-w-0">
              <VendorEmblem
                vendor={
                  activeControllerName
                    ? activeControllerSummary?.vendor || classifyControllerVendor(activeControllerName)
                    : 'Lainnya'
                }
                size="lg"
              />
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white break-words">
                  {activeControllerName
                    ? t.compatibleHeader(activeControllerName)
                    : t.selectPrompt}
                </h2>
                {activeControllerName && activeControllerSpec && (
                  <div
                    className="text-xs font-mono text-cyan-700 dark:text-[#22D3EE] mt-0.5 leading-relaxed break-words"
                    data-testid="active-controller-interface"
                  >
                    {localizeValue(
                      activeControllerSummary?.vendor || classifyControllerVendor(activeControllerName),
                      lang,
                    )}{' '}
                    · {localizeValue(activeControllerSpec.interfaceDetail, lang)} ·{' '}
                    {localizeValue(activeControllerSpec.generation, lang)} ·{' '}
                    {t.maxNandLabel}: {activeControllerSpec.maxNandSize}
                  </div>
                )}
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {activeControllerName
                    ? t.foundCompatible(matchedNands.length)
                    : t.selectHint}
                </p>
              </div>
            </div>

            {matchedNandsRaw.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  aria-label={t.filterMatchBrand}
                  value={brandFilter}
                  onChange={(e) => setBrandFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#0B0E14] border border-slate-300 dark:border-white/10 rounded-sm text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="all">{t.allBrands}</option>
                  {availableBrands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={t.filterMatchCell}
                  value={cellFilter}
                  onChange={(e) => setCellFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#0B0E14] border border-slate-300 dark:border-white/10 rounded-sm text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="all">{t.allCells}</option>
                  {availableCells.map((c) => (
                    <option key={c} value={c}>
                      {localizeValue(c, lang)}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={t.filterMatchPkg}
                  value={packageFilter}
                  onChange={(e) => setPackageFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#0B0E14] border border-slate-300 dark:border-white/10 rounded-sm text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="all">{t.allPkgs}</option>
                  {availablePackages.map((p) => (
                    <option key={p} value={p}>
                      {p === 'BGA' || p === 'LGA' || p === 'TSOP' ? `${p} ${t.allSuffix}` : p}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {!activeControllerName ? (
            <div className="bg-white dark:bg-[#141822] border border-slate-200 dark:border-white/[0.08] rounded-sm p-10 text-center text-sm text-slate-600 dark:text-slate-400">
              {t.noSelectedBody}
            </div>
          ) : matchedNands.length === 0 ? (
            <div className="bg-white dark:bg-[#141822] border border-slate-200 dark:border-white/[0.08] rounded-sm p-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {t.noMatchedTitle(activeControllerName)}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t.noMatchedHintPrefix}
                <span className="font-mono text-cyan-700 dark:text-[#22D3EE]">SM2258</span>,{' '}
                <span className="font-mono text-cyan-700 dark:text-[#22D3EE]">SM3281</span>
                {t.noMatchedHintOr}
                <span className="font-mono text-cyan-700 dark:text-[#22D3EE]">CBM2099</span>.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-testid="matched-nands-grid">
                {matchedNands.slice(0, visibleCount).map((nand) => {
                  const fullDescriptor = formatNandDescriptor(nand);
                  return (
                    <button
                      key={nand.partNumber}
                      type="button"
                      onClick={() => onSelectNand(nand)}
                      className="text-left bg-white dark:bg-[#141822] border border-slate-200 dark:border-white/[0.08] hover:border-cyan-600 dark:hover:border-[#22D3EE]/60 rounded-sm p-5 flex flex-col justify-between transition-colors cursor-pointer group shadow-xs dark:shadow-none"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <VendorEmblem vendor={nand.brand} size="sm" />
                          <div className="min-w-0">
                            <span className="text-xs font-mono text-slate-600 dark:text-slate-300 block truncate">
                              {fullDescriptor || nand.brand}
                            </span>
                            <h3 className="font-mono text-base font-bold text-slate-900 dark:text-white mt-0.5 group-hover:text-cyan-700 dark:group-hover:text-[#22D3EE] transition-colors">
                              {nand.partNumber}
                            </h3>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white shrink-0">
                          {nand.capacityRaw || '-'}
                        </span>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-mono truncate">
                          {localizeValue(nand.packageType, lang)} ·{' '}
                          {nand.flashIds[0]
                            ? formatFlashIdSpaced(nand.flashIds[0])
                            : `CE ${nand.ceCount || '-'}`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#EC265F] font-medium shrink-0 ml-2">
                          <span>{t.detailAction}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {matchedNands.length > visibleCount && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 24)}
                    className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-white dark:bg-[#161B26] hover:bg-[#EC265F] text-slate-800 dark:text-slate-200 hover:text-white border border-slate-300 dark:border-white/15 hover:border-[#EC265F] rounded-sm transition-colors cursor-pointer"
                    data-testid="load-more-matched-nands"
                  >
                    {t.loadMoreNands(matchedNands.length - visibleCount)}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
