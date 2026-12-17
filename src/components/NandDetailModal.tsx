import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Layers, X } from 'lucide-react';
import { AppLanguage, COPY, localizeValue } from '../utils/i18n';
import {
  classifyControllerSpec,
  computeNandDensityMetrics,
  computeRecordInvariants,
  ControllerInterfaceCategory,
  findNandsByController,
  findSimilarNandRecords,
  formatFlashIdSpaced,
  formatFullSpecClipboard,
  formatNandDescriptor,
  generateFlashIdVariants,
  NandRecord,
  summarizeControllerProperties,
} from '../utils/nandParser';
import { VendorEmblem } from './VendorBadge';

interface NandDetailModalProps {
  lang: AppLanguage;
  record: NandRecord | null;
  allRecords: NandRecord[];
  isLoadingDetails?: boolean;
  onClose: () => void;
  onSelectController: (controller: string) => void;
  onSelectRecord: (record: NandRecord) => void;
  onSelectPartNumber: (partNumber: string) => void;
}

const INITIAL_CONTROLLER_COUNT = 14;

export const NandDetailModal: React.FC<NandDetailModalProps> = ({
  lang,
  record,
  allRecords,
  isLoadingDetails = false,
  onClose,
  onSelectRecord,
  onSelectPartNumber,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSimilar, setShowSimilar] = useState(false);
  const [showAllControllers, setShowAllControllers] = useState(false);
  const [controllerInterfaceFilter, setControllerInterfaceFilter] = useState<
    'Semua' | ControllerInterfaceCategory
  >('Semua');
  const [showControllerPropsTable, setShowControllerPropsTable] = useState(false);
  const [selectedControllerName, setSelectedControllerName] = useState<string | null>(null);

  const t = COPY[lang].modal;

  useEffect(() => {
    setShowAllControllers(false);
    setShowSimilar(false);
    setControllerInterfaceFilter('Semua');
    setShowControllerPropsTable(false);
    setSelectedControllerName(null);
  }, [record?.partNumber]);

  useEffect(() => {
    if (!record) return;
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [record, onClose]);

  const similarRecords = useMemo(() => {
    if (!record) return [];
    return findSimilarNandRecords(record, allRecords, 8);
  }, [record, allRecords]);

  const invariants = useMemo(() => {
    if (!record) return [];
    return computeRecordInvariants(record);
  }, [record]);

  const controllerProperties = useMemo(
    () => (record ? summarizeControllerProperties(record.controllers) : null),
    [record],
  );

  const selectedControllerDetail = useMemo(() => {
    if (!selectedControllerName) return null;
    const spec = classifyControllerSpec(selectedControllerName);
    const compatibleCount = findNandsByController(allRecords, selectedControllerName).length;
    return {
      name: selectedControllerName,
      spec,
      compatibleCount,
    };
  }, [selectedControllerName, allRecords]);

  if (!record) return null;

  const primaryFlashId = record.flashIds[0] || '';
  const primaryFlashIdSpaced = primaryFlashId ? formatFlashIdSpaced(primaryFlashId) : '';
  const idVariants = primaryFlashId ? generateFlashIdVariants(primaryFlashId) : [];

  const allPartNumbers = Array.from(
    new Set([record.partNumber, ...(record.linkedPartNumbers || [])].filter(Boolean)),
  );

  const filteredControllers =
    controllerInterfaceFilter === 'Semua'
      ? record.controllers
      : record.controllers.filter(
          (ctrl) => classifyControllerSpec(ctrl).interfaceCategory === controllerInterfaceFilter,
        );

  const visibleControllers = showAllControllers
    ? filteredControllers
    : filteredControllers.slice(0, INITIAL_CONTROLLER_COUNT);
  const remainingControllersCount = Math.max(
    0,
    filteredControllers.length - INITIAL_CONTROLLER_COUNT,
  );

  const densityMetrics = computeNandDensityMetrics(record);
  const nandDescriptor = formatNandDescriptor(record);

  const subtitleParts = [
    record.brand,
    record.capacityRaw || null,
    record.dieCount > 0 ? `${record.dieCount} die` : null,
    record.ceCount > 0 ? `${record.ceCount} CE` : null,
    record.planeCount && record.planeCount > 0 ? `${record.planeCount} plane` : null,
    record.packageType !== 'Tidak Tercantum' ? record.packageType : null,
  ].filter(Boolean);

  const copyValue = async (key: string, value: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard may be blocked in restricted browser contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`${record.partNumber}`}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <article className="relative z-10 w-full max-w-4xl max-h-[92vh] bg-slate-50 dark:bg-[#12161F] border border-slate-300 dark:border-white/10 rounded-sm overflow-hidden flex flex-col text-slate-800 dark:text-slate-200 shadow-2xl">
        {/* Top Source & Action Bar */}
        <div className="px-5 sm:px-6 pt-4 pb-5 border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0E1117] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs">
              <a
                href="https://fm.itxtech.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-cyan-700 dark:text-[#22D3EE] hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                {t.credit}
              </a>
              {isLoadingDetails && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.loadingDetails}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSimilar((prev) => !prev)}
                aria-expanded={showSimilar}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-sm transition-colors cursor-pointer ${
                  showSimilar
                    ? 'bg-[#EC265F] border-[#EC265F] text-white'
                    : 'bg-slate-100 dark:bg-[#161B26] border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-white/30'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.similarBtn(similarRecords.length)}</span>
              </button>

              <button
                type="button"
                onClick={() => void copyValue('full-spec', formatFullSpecClipboard(record))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-[#161B26] hover:bg-slate-200 dark:hover:bg-[#1F2635] text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-white/15 rounded-sm transition-colors cursor-pointer"
              >
                {copiedId === 'full-spec' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>{t.copiedBtn}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.copyBtn}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label={t.closeAria}
                className="p-1.5 rounded-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <VendorEmblem vendor={record.brand} size="lg" className="mt-0.5" />
            <div className="space-y-1.5 min-w-0">
              {primaryFlashIdSpaced ? (
                <div className="space-y-0.5">
                  <h2 className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white tracking-wider">
                    {primaryFlashIdSpaced}
                  </h2>
                  <div className="text-sm font-mono text-cyan-700 dark:text-[#22D3EE]">
                    {record.partNumber}
                  </div>
                </div>
              ) : (
                <h2 className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
                  {record.partNumber}
                </h2>
              )}

              {nandDescriptor && (
                <div
                  className="text-xs sm:text-sm font-mono font-semibold text-emerald-700 dark:text-emerald-300"
                  data-testid="modal-nand-descriptor"
                >
                  {nandDescriptor}
                </div>
              )}

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {subtitleParts.join(' · ')}
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Technical Datasheet Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Expandable Similar Chips Drawer */}
          {showSimilar && (
            <section
              aria-label={t.similarTitle(similarRecords.length)}
              className="bg-white dark:bg-[#0E1117] border border-[#EC265F]/40 rounded-sm p-4 space-y-3"
              data-testid="similar-nands-panel"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#EC265F]">
                  {t.similarTitle(similarRecords.length)}
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.similarHint}
                </span>
              </div>

              {similarRecords.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.similarEmpty}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {similarRecords.map((sim) => (
                    <button
                      key={sim.partNumber}
                      type="button"
                      onClick={() => onSelectRecord(sim)}
                      className="text-left p-3 bg-slate-50 dark:bg-[#141822] hover:bg-slate-100 dark:hover:bg-[#1A202D] border border-slate-200 dark:border-white/[0.08] hover:border-cyan-600 dark:hover:border-[#22D3EE]/50 rounded-sm transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <VendorEmblem vendor={sim.brand} size="xs" />
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {sim.partNumber}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 shrink-0">
                          {sim.capacityRaw || '-'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-700 dark:text-slate-300 truncate mt-1">
                        {formatNandDescriptor(sim) || `${sim.brand} · ${localizeValue(sim.cellType, lang)}`}
                      </div>
                      {sim.flashIds[0] && (
                        <div className="text-[11px] font-mono text-cyan-700 dark:text-[#22D3EE] truncate mt-0.5">
                          {formatFlashIdSpaced(sim.flashIds[0])}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Two-Column IDENTITY + GEOMETRY Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white dark:bg-[#0E1117] border border-slate-200 dark:border-white/[0.08] rounded-sm p-5">
            {/* IDENTITY */}
            <section className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08] pb-2">
                IDENTITY
              </h3>

              <dl className="space-y-2.5 text-xs">
                <div className="grid grid-cols-[118px_1fr] gap-2 items-center">
                  <dt className="text-slate-500 dark:text-slate-400">{t.vendor}</dt>
                  <dd className="text-slate-900 dark:text-white font-medium flex items-center gap-2">
                    <VendorEmblem vendor={record.brand} size="xs" />
                    <span>{record.brand}</span>
                  </dd>
                </div>

                <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                  <dt className="text-slate-500 dark:text-slate-400">{t.partNumber}</dt>
                  <dd className="space-y-1 font-mono">
                    {allPartNumbers.slice(0, 12).map((pn) => {
                      const isCurrent = pn.toUpperCase() === record.partNumber.toUpperCase();
                      return isCurrent ? (
                        <div key={pn} className="text-slate-900 dark:text-white font-semibold">
                          {pn}
                        </div>
                      ) : (
                        <button
                          key={pn}
                          type="button"
                          onClick={() => onSelectPartNumber(pn)}
                          className="block text-left text-slate-600 dark:text-slate-300 hover:text-cyan-700 dark:hover:text-[#22D3EE] transition-colors cursor-pointer"
                        >
                          {pn}
                        </button>
                      );
                    })}
                  </dd>
                </div>

                {record.micronPartNumber && (
                  <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                    <dt className="text-slate-500 dark:text-slate-400">{t.micronFbga}</dt>
                    <dd className="font-mono text-cyan-700 dark:text-[#22D3EE]">{record.micronPartNumber}</dd>
                  </div>
                )}

                <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                  <dt className="text-slate-500 dark:text-slate-400">{t.flashId}</dt>
                  <dd className="font-mono text-slate-900 dark:text-white space-y-1">
                    {record.flashIds.length > 0 ? (
                      record.flashIds.map((fid) => (
                        <div key={fid} className="flex items-center justify-between gap-2">
                          <span>{formatFlashIdSpaced(fid)}</span>
                          <button
                            type="button"
                            onClick={() => void copyValue(`fid-${fid}`, fid)}
                            className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-cyan-700 dark:hover:text-[#22D3EE] cursor-pointer"
                            aria-label={t.copyFlashIdAria(fid)}
                          >
                            {copiedId === `fid-${fid}` ? t.copiedBtn : t.copyBtn}
                          </button>
                        </div>
                      ))
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500">-</span>
                    )}
                  </dd>
                </div>

                <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                  <dt className="text-slate-500 dark:text-slate-400">{t.idScheme}</dt>
                  <dd className="font-mono text-slate-700 dark:text-slate-200">
                    {primaryFlashId ? 'NAND Flash ID' : t.partMarking}
                  </dd>
                </div>

                {idVariants.length > 0 && (
                  <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                    <dt className="text-slate-500 dark:text-slate-400">{t.idVariants}</dt>
                    <dd className="font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5 leading-relaxed">
                      {idVariants.map((variant) => (
                        <div key={variant}>{variant}</div>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            {/* GEOMETRY */}
            <section className="space-y-3 md:border-l md:border-slate-200 dark:md:border-white/[0.08] md:pl-6">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08] pb-2">
                GEOMETRY
              </h3>

              <dl className="space-y-2 text-xs">
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.density}</dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-white">{record.capacityRaw || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.capPerCe}</dt>
                  <dd className="font-mono text-emerald-700 dark:text-emerald-300">{densityMetrics.perCeDisplay || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.capPerDie}</dt>
                  <dd className="font-mono text-emerald-700 dark:text-emerald-300">{densityMetrics.perDieDisplay || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.dieDensity}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">{record.dieDensity || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.cellLevel}</dt>
                  <dd className="font-mono font-semibold text-cyan-700 dark:text-[#22D3EE]">
                    {localizeValue(record.cellType, lang)}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.dieProcess}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">{record.processNode || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.layerCount}</dt>
                  <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {record.layerCount ? record.layerCount : '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.generation}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">{record.generation || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.dieCeCount}</dt>
                  <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {record.dieCount || '-'} / {record.ceCount || '-'} CE
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.planeCount}</dt>
                  <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {record.planeCount ? record.planeCount : '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.pageSize}</dt>
                  <dd className="font-mono text-slate-900 dark:text-white font-medium">
                    {record.pageSizeDisplay || '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.blockSize}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">
                    {record.blockSizeDisplay || '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.pagesPerBlock}</dt>
                  <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {record.pagesPerBlock || '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.blocksPerLun}</dt>
                  <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {record.blocksPerLun || '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.spareArea}</dt>
                  <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {record.spareAreaBytes ? `${record.spareAreaBytes} B` : '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.package}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">
                    {localizeValue(record.packageType, lang)}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Two-Column INTERFACE + TIMING Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white dark:bg-[#0E1117] border border-slate-200 dark:border-white/[0.08] rounded-sm p-5">
            <section className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08] pb-2">
                INTERFACE
              </h3>
              <dl className="space-y-2 text-xs">
                <div className="grid grid-cols-[118px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.voltage}</dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-white">{record.voltage || '-'}</dd>
                </div>
                <div className="grid grid-cols-[118px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.busWidth}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">{record.bitWidth || '-'}</dd>
                </div>
                <div className="grid grid-cols-[118px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.workingMode}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">
                    {localizeValue(record.workingMode, lang)}
                  </dd>
                </div>
                {record.packageConfig && (
                  <div className="grid grid-cols-[118px_1fr] gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">{t.packageConfig}</dt>
                    <dd className="font-mono text-slate-800 dark:text-slate-200">{record.packageConfig}</dd>
                  </div>
                )}
                {(record.cacheProgram !== undefined ||
                  record.interleave !== undefined ||
                  record.edo !== undefined ||
                  record.enterprise !== undefined) && (
                  <div className="grid grid-cols-[118px_1fr] gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">{t.nandFeatures}</dt>
                    <dd className="font-mono text-slate-800 dark:text-slate-200 flex flex-wrap gap-1.5">
                      {record.cacheProgram && (
                        <span className="px-1.5 py-0.5 text-[11px] bg-slate-100 dark:bg-[#141822] border border-slate-200 dark:border-white/10 rounded-sm">
                          Cache Prog
                        </span>
                      )}
                      {record.interleave && (
                        <span className="px-1.5 py-0.5 text-[11px] bg-slate-100 dark:bg-[#141822] border border-slate-200 dark:border-white/10 rounded-sm">
                          Interleave
                        </span>
                      )}
                      {record.edo && (
                        <span className="px-1.5 py-0.5 text-[11px] bg-slate-100 dark:bg-[#141822] border border-slate-200 dark:border-white/10 rounded-sm">
                          EDO
                        </span>
                      )}
                      {record.enterprise && (
                        <span className="px-1.5 py-0.5 text-[11px] bg-slate-100 dark:bg-[#141822] border border-cyan-600/30 dark:border-[#22D3EE]/30 text-cyan-700 dark:text-[#22D3EE] rounded-sm">
                          Enterprise
                        </span>
                      )}
                      {!record.cacheProgram &&
                        !record.interleave &&
                        !record.edo &&
                        !record.enterprise && (
                          <span className="text-slate-500 dark:text-slate-400">
                            {localizeValue('Standar', lang)}
                          </span>
                        )}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="space-y-3 md:border-l md:border-slate-200 dark:md:border-white/[0.08] md:pl-6">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08] pb-2">
                TIMING &amp; RELIABILITY
              </h3>
              <dl className="space-y-2 text-xs">
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.asyncTiming}</dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-white">{record.asyncTiming || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.speedGrade}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">{record.speedGrade || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.eccLevel}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">{record.eccLevel || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.endurance}</dt>
                  <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {record.endurance ? `${record.endurance} P/E cycles` : '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.revision}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">{record.revision || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">{t.productClass}</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">{record.productClass || '-'}</dd>
                </div>
              </dl>
            </section>
          </div>

          {/* CONTROLLERS & Controller Properties Section */}
          <section className="bg-white dark:bg-[#0E1117] border border-slate-200 dark:border-white/[0.08] rounded-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/[0.08] pb-2">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                CONTROLLERS ({record.controllers.length})
              </h3>
              <div className="flex items-center gap-3">
                {record.controllers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowControllerPropsTable((prev) => !prev)}
                    data-testid="toggle-controller-table"
                    className="text-[11px] font-mono text-cyan-700 dark:text-[#22D3EE] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {showControllerPropsTable ? t.cardView : t.tableView}
                  </button>
                )}
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.clickControllerHint}
                </span>
              </div>
            </div>

            {record.controllers.length === 0 ? (
              <p className="text-xs text-slate-500">{t.noControllers}</p>
            ) : (
              <div className="space-y-4">
                {controllerProperties && (
                  <div
                    className="bg-slate-50 dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.07] rounded-sm p-4 space-y-2.5"
                    data-testid="modal-controller-properties"
                  >
                    <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      {t.compatPropsTitle}
                    </div>
                    <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                      <div className="grid grid-cols-[120px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.ifaceLabel}</dt>
                        <dd className="font-mono text-slate-900 dark:text-white">
                          {controllerProperties.interfaceCounts
                            .map((i) => `${localizeValue(i.category, lang)} (${i.count})`)
                            .join(' · ') || '-'}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.busGenLabel}</dt>
                        <dd className="font-mono text-cyan-700 dark:text-[#22D3EE]">
                          {controllerProperties.generations.join(', ') || localizeValue('Standar', lang)}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.vendor}</dt>
                        <dd className="text-slate-800 dark:text-slate-200">
                          {controllerProperties.vendors.map((v) => localizeValue(v, lang)).join(', ') || '-'}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.cacheArchLabel}</dt>
                        <dd className="font-mono text-slate-800 dark:text-slate-200">
                          {controllerProperties.cacheTypes.join(', ') || localizeValue('Standar', lang)}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.formFactorLabel}</dt>
                        <dd className="font-mono text-slate-600 dark:text-slate-300">
                          {controllerProperties.formFactors.join(' · ') || '-'}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.maxNandSizeLabel}</dt>
                        <dd className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                          {controllerProperties.nandSizeRange}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}

                {controllerProperties && controllerProperties.interfaceCounts.length > 1 && (
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    data-testid="modal-controller-interface-filter"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setControllerInterfaceFilter('Semua');
                        setShowAllControllers(false);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded-xs transition-colors cursor-pointer ${
                        controllerInterfaceFilter === 'Semua'
                          ? 'bg-[#22D3EE] text-[#0E1117] font-semibold'
                          : 'bg-slate-100 dark:bg-[#141822] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {t.allCount(record.controllers.length)}
                    </button>
                    {controllerProperties.interfaceCounts.map((item) => {
                      const active = controllerInterfaceFilter === item.category;
                      return (
                        <button
                          key={item.category}
                          type="button"
                          onClick={() => {
                            setControllerInterfaceFilter(item.category);
                            setShowAllControllers(false);
                          }}
                          className={`px-2.5 py-1 text-[11px] font-mono rounded-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#22D3EE] text-[#0E1117] font-semibold'
                              : 'bg-slate-100 dark:bg-[#141822] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {localizeValue(item.category, lang)} ({item.count})
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedControllerDetail && (
                  <div
                    className="bg-cyan-50/70 dark:bg-[#141925] border border-cyan-500/40 dark:border-[#22D3EE]/40 rounded-sm p-4 space-y-3"
                    data-testid="selected-controller-properties"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-white/[0.08] pb-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <VendorEmblem vendor={selectedControllerDetail.spec.vendor} size="md" />
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-cyan-700 dark:text-[#22D3EE]">
                            {t.selectedCtrlProps}
                          </span>
                          <span className="font-mono text-sm font-bold text-slate-900 dark:text-white truncate">
                            {selectedControllerDetail.name}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedControllerName(null)}
                        aria-label={t.closeCtrlPropsAria}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                      <div className="grid grid-cols-[125px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.ctrlSeries}</dt>
                        <dd className="font-mono font-semibold text-slate-900 dark:text-white">
                          {selectedControllerDetail.name}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[125px_1fr] gap-2 items-center">
                        <dt className="text-slate-500 dark:text-slate-400">{t.vendor}</dt>
                        <dd className="text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          <VendorEmblem vendor={selectedControllerDetail.spec.vendor} size="xs" />
                          <span>{localizeValue(selectedControllerDetail.spec.vendor, lang)}</span>
                        </dd>
                      </div>
                      <div className="grid grid-cols-[125px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.ifaceLabel}</dt>
                        <dd className="font-mono text-cyan-700 dark:text-[#22D3EE]">
                          {localizeValue(selectedControllerDetail.spec.interfaceDetail, lang)}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[125px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.busGenLabel}</dt>
                        <dd className="font-mono text-slate-900 dark:text-white">
                          {localizeValue(selectedControllerDetail.spec.generation, lang)}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[125px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.cacheArchLabel}</dt>
                        <dd className="font-mono text-slate-800 dark:text-slate-200">
                          {localizeValue(selectedControllerDetail.spec.cacheType, lang)}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[125px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.formFactorLabel}</dt>
                        <dd className="font-mono text-slate-600 dark:text-slate-300">
                          {selectedControllerDetail.spec.formFactor}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[125px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.maxNandSizeLabel}</dt>
                        <dd className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                          Max {selectedControllerDetail.spec.maxNandSize}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[125px_1fr] gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">{t.indexedNands}</dt>
                        <dd className="font-mono text-emerald-700 dark:text-emerald-300">
                          {t.compatNandCount(selectedControllerDetail.compatibleCount)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}

                {showControllerPropsTable ? (
                  <div className="overflow-x-auto border border-slate-200 dark:border-white/[0.08] rounded-sm" data-testid="modal-controller-properties-table">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-100 dark:bg-[#141822] text-[11px] font-mono uppercase text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08]">
                        <tr>
                          <th className="px-3 py-2">{t.colController}</th>
                          <th className="px-3 py-2">{t.colVendor}</th>
                          <th className="px-3 py-2">{t.colInterface}</th>
                          <th className="px-3 py-2">{t.colGeneration}</th>
                          <th className="px-3 py-2">{t.colCache}</th>
                          <th className="px-3 py-2">{t.colMaxNand}</th>
                          <th className="px-3 py-2">{t.colFormFactor}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                        {visibleControllers.map((ctrl) => {
                          const spec = classifyControllerSpec(ctrl);
                          const isSelected = selectedControllerName === ctrl;
                          return (
                            <tr
                              key={ctrl}
                              onClick={() =>
                                setSelectedControllerName((prev) => (prev === ctrl ? null : ctrl))
                              }
                              className={`transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#EC265F]/15 dark:bg-[#EC265F]/25'
                                  : 'hover:bg-slate-50 dark:hover:bg-[#EC265F]/15'
                              }`}
                            >
                              <td className="px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                {ctrl}
                              </td>
                              <td className="px-3 py-2 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                <span className="inline-flex items-center gap-2">
                                  <VendorEmblem vendor={spec.vendor} size="xs" />
                                  <span>{localizeValue(spec.vendor, lang)}</span>
                                </span>
                              </td>
                              <td className="px-3 py-2 font-mono text-cyan-700 dark:text-[#22D3EE] whitespace-nowrap">
                                {localizeValue(spec.interfaceCategory, lang)}
                              </td>
                              <td className="px-3 py-2 font-mono text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                {localizeValue(spec.generation, lang)}
                              </td>
                              <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                {localizeValue(spec.cacheType, lang)}
                              </td>
                              <td className="px-3 py-2 font-mono font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                                Max {spec.maxNandSize}
                              </td>
                              <td className="px-3 py-2 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                {spec.formFactor}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2" data-testid="modal-controllers-list">
                    {visibleControllers.map((ctrl) => {
                      const spec = classifyControllerSpec(ctrl);
                      const isSelected = selectedControllerName === ctrl;
                      return (
                        <button
                          key={ctrl}
                          type="button"
                          aria-pressed={isSelected}
                          title={`${ctrl} · ${spec.vendor} · ${spec.interfaceDetail} · ${spec.generation} · ${spec.cacheType} · Max ${spec.maxNandSize}`}
                          onClick={() =>
                            setSelectedControllerName((prev) => (prev === ctrl ? null : ctrl))
                          }
                          className={`px-3 py-2 text-left text-xs font-mono border rounded-sm transition-colors cursor-pointer group ${
                            isSelected
                              ? 'bg-[#EC265F] border-[#EC265F] text-white'
                              : 'bg-slate-50 dark:bg-[#141822] hover:bg-slate-100 dark:hover:bg-[#1A2130] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-white/10 hover:border-cyan-600 dark:hover:border-[#22D3EE]/50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <VendorEmblem vendor={spec.vendor} size="xs" inverted={isSelected} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className={`font-semibold ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                                  {ctrl}
                                </span>
                                <span
                                  className={`text-[10px] truncate ${
                                    isSelected ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {localizeValue(spec.vendor, lang)}
                                </span>
                              </div>
                              <div
                                className={`text-[10px] mt-0.5 truncate ${
                                  isSelected ? 'text-white/95' : 'text-cyan-700 dark:text-[#22D3EE]'
                                }`}
                              >
                                {localizeValue(spec.shortLabel, lang)} · {localizeValue(spec.cacheType, lang)} · Max {spec.maxNandSize}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {remainingControllersCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllControllers((prev) => !prev)}
                    className="text-xs font-mono font-semibold text-cyan-700 dark:text-[#22D3EE] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    data-testid="toggle-all-controllers"
                  >
                    {showAllControllers ? t.showLess : t.moreCount(remainingControllersCount)}
                  </button>
                )}

                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {t.fdbIndexFooter(record.controllers.length)}
                </div>
              </div>
            )}
          </section>

          {/* INVARIANTS Verification List */}
          {invariants.length > 0 && (
            <section className="bg-white dark:bg-[#0E1117] border border-slate-200 dark:border-white/[0.08] rounded-sm p-5 space-y-3" data-testid="modal-invariants">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08] pb-2">
                INVARIANTS
              </h3>
              <ul className="divide-y divide-slate-100 dark:divide-white/[0.06] text-xs">
                {invariants.map((item) => (
                  <li key={item.label} className="py-2 flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                        item.level === 'ok' ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-amber-500 dark:bg-amber-400'
                      }`}
                    />
                    <div className="min-w-0 leading-relaxed">
                      <span className="font-semibold text-slate-900 dark:text-white mr-2">{item.label}</span>
                      <span className="font-mono text-slate-700 dark:text-slate-300 break-words">{item.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Bottom Navigation Bar */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0E1117] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-xs font-medium text-cyan-700 dark:text-[#22D3EE] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.backToSearch}</span>
          </button>
        </div>
      </article>
    </div>
  );
};
