import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Layers, X } from 'lucide-react';
import {
  computeNandDensityMetrics,
  computeRecordInvariants,
  findSimilarNandRecords,
  formatFlashIdSpaced,
  formatFullSpecClipboard,
  formatNandDescriptor,
  generateFlashIdVariants,
  NandRecord,
} from '../utils/nandParser';

interface NandDetailModalProps {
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
  record,
  allRecords,
  isLoadingDetails = false,
  onClose,
  onSelectController,
  onSelectRecord,
  onSelectPartNumber,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSimilar, setShowSimilar] = useState(false);
  const [showAllControllers, setShowAllControllers] = useState(false);

  useEffect(() => {
    setShowAllControllers(false);
    setShowSimilar(false);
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

  if (!record) return null;

  const primaryFlashId = record.flashIds[0] || '';
  const primaryFlashIdSpaced = primaryFlashId ? formatFlashIdSpaced(primaryFlashId) : '';
  const idVariants = primaryFlashId ? generateFlashIdVariants(primaryFlashId) : [];

  const allPartNumbers = Array.from(
    new Set([record.partNumber, ...(record.linkedPartNumbers || [])].filter(Boolean)),
  );

  const visibleControllers = showAllControllers
    ? record.controllers
    : record.controllers.slice(0, INITIAL_CONTROLLER_COUNT);
  const remainingControllersCount = Math.max(
    0,
    record.controllers.length - INITIAL_CONTROLLER_COUNT,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Spesifikasi ${record.partNumber}`}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <article className="relative z-10 w-full max-w-4xl max-h-[92vh] bg-[#12161F] border border-white/10 rounded-sm overflow-hidden flex flex-col text-slate-200 shadow-2xl">
        {/* Top Source & Action Bar (matching screenshot header strip) */}
        <div className="px-5 sm:px-6 pt-4 pb-5 border-b border-white/[0.08] bg-[#0E1117] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs">
              <a
                href="https://fm.itxtech.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[#22D3EE] hover:text-white transition-colors"
              >
                Kredit: iTXTech FlashMaster FDB
              </a>
              {isLoadingDetails && (
                <span className="text-[11px] text-slate-400">
                  Memuat detail geometri...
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
                    : 'bg-[#161B26] border-white/15 text-slate-200 hover:border-white/30'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Serupa ({similarRecords.length})</span>
              </button>

              <button
                type="button"
                onClick={() => void copyValue('full-spec', formatFullSpecClipboard(record))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#161B26] hover:bg-[#1F2635] text-slate-200 border border-white/15 rounded-sm transition-colors cursor-pointer"
              >
                {copiedId === 'full-spec' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup spesifikasi chip"
                className="p-1.5 rounded-sm text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            {primaryFlashIdSpaced ? (
              <div className="space-y-0.5">
                <h2 className="text-2xl sm:text-3xl font-bold font-mono text-white tracking-wider">
                  {primaryFlashIdSpaced}
                </h2>
                <div className="text-sm font-mono text-[#22D3EE]">
                  {record.partNumber}
                </div>
              </div>
            ) : (
              <h2 className="text-xl sm:text-2xl font-bold font-mono text-white tracking-tight">
                {record.partNumber}
              </h2>
            )}

            {nandDescriptor && (
              <div
                className="text-xs sm:text-sm font-mono font-semibold text-emerald-300"
                data-testid="modal-nand-descriptor"
              >
                {nandDescriptor}
              </div>
            )}

            <p className="text-xs sm:text-sm text-slate-400">
              {subtitleParts.join(' · ')}
            </p>
          </div>
        </div>

        {/* Scrollable Technical Datasheet Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Expandable Similar Chips Drawer */}
          {showSimilar && (
            <section
              aria-label="Chip NAND Serupa"
              className="bg-[#0E1117] border border-[#EC265F]/40 rounded-sm p-4 space-y-3"
              data-testid="similar-nands-panel"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#EC265F]">
                  Chip NAND Serupa ({similarRecords.length})
                </h3>
                <span className="text-[11px] text-slate-400">
                  Berdasarkan Flash ID, proses die & arsitektur sel
                </span>
              </div>

              {similarRecords.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Belum ada chip serupa lain pada indeks saat ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {similarRecords.map((sim) => (
                    <button
                      key={sim.partNumber}
                      type="button"
                      onClick={() => onSelectRecord(sim)}
                      className="text-left p-3 bg-[#141822] hover:bg-[#1A202D] border border-white/[0.08] hover:border-[#22D3EE]/50 rounded-sm transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-white truncate">
                          {sim.partNumber}
                        </span>
                        <span className="font-mono text-[11px] text-slate-300 shrink-0">
                          {sim.capacityRaw || '-'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-1">
                        {sim.brand} · {sim.cellType}
                        {sim.flashIds[0] ? ` · ${formatFlashIdSpaced(sim.flashIds[0])}` : ''}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Two-Column IDENTITY + GEOMETRY Card (matching screenshot grid) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0E1117] border border-white/[0.08] rounded-sm p-5">
            {/* IDENTITY */}
            <section className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400 border-b border-white/[0.08] pb-2">
                IDENTITY
              </h3>

              <dl className="space-y-2.5 text-xs">
                <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                  <dt className="text-slate-400">Vendor</dt>
                  <dd className="text-white font-medium">{record.brand}</dd>
                </div>

                <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                  <dt className="text-slate-400">Part Number</dt>
                  <dd className="space-y-1 font-mono">
                    {allPartNumbers.slice(0, 12).map((pn) => {
                      const isCurrent = pn.toUpperCase() === record.partNumber.toUpperCase();
                      return isCurrent ? (
                        <div key={pn} className="text-white font-semibold">
                          {pn}
                        </div>
                      ) : (
                        <button
                          key={pn}
                          type="button"
                          onClick={() => onSelectPartNumber(pn)}
                          className="block text-left text-slate-300 hover:text-[#22D3EE] transition-colors cursor-pointer"
                        >
                          {pn}
                        </button>
                      );
                    })}
                  </dd>
                </div>

                {record.micronPartNumber && (
                  <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                    <dt className="text-slate-400">Micron FBGA</dt>
                    <dd className="font-mono text-[#22D3EE]">{record.micronPartNumber}</dd>
                  </div>
                )}

                <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                  <dt className="text-slate-400">Flash ID</dt>
                  <dd className="font-mono text-white space-y-1">
                    {record.flashIds.length > 0 ? (
                      record.flashIds.map((fid) => (
                        <div key={fid} className="flex items-center justify-between gap-2">
                          <span>{formatFlashIdSpaced(fid)}</span>
                          <button
                            type="button"
                            onClick={() => void copyValue(`fid-${fid}`, fid)}
                            className="text-[11px] text-slate-400 hover:text-[#22D3EE] cursor-pointer"
                            aria-label={`Salin Flash ID ${fid}`}
                          >
                            {copiedId === `fid-${fid}` ? 'Tersalin' : 'Salin'}
                          </button>
                        </div>
                      ))
                    ) : (
                      <span className="text-slate-500">-</span>
                    )}
                  </dd>
                </div>

                <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                  <dt className="text-slate-400">Skema ID</dt>
                  <dd className="font-mono text-slate-200">
                    {primaryFlashId ? 'NAND Flash ID' : 'Part Marking'}
                  </dd>
                </div>

                {idVariants.length > 0 && (
                  <div className="grid grid-cols-[118px_1fr] gap-2 items-start">
                    <dt className="text-slate-400">Varian ID</dt>
                    <dd className="font-mono text-[11px] text-slate-300 space-y-0.5 leading-relaxed">
                      {idVariants.map((variant) => (
                        <div key={variant}>{variant}</div>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            {/* GEOMETRY */}
            <section className="space-y-3 md:border-l md:border-white/[0.08] md:pl-6">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400 border-b border-white/[0.08] pb-2">
                GEOMETRY
              </h3>

              <dl className="space-y-2 text-xs">
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Density</dt>
                  <dd className="font-mono font-semibold text-white">{record.capacityRaw || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Kapasitas / CE</dt>
                  <dd className="font-mono text-emerald-300">{densityMetrics.perCeDisplay || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Kapasitas / Die</dt>
                  <dd className="font-mono text-emerald-300">{densityMetrics.perDieDisplay || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Die density</dt>
                  <dd className="font-mono text-slate-200">{record.dieDensity || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Cell level</dt>
                  <dd className="font-mono font-semibold text-[#22D3EE]">{record.cellType}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Die / process</dt>
                  <dd className="font-mono text-slate-200">{record.processNode || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Layer count</dt>
                  <dd className="font-mono tabular-nums text-slate-200">
                    {record.layerCount ? record.layerCount : '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Generation</dt>
                  <dd className="font-mono text-slate-200">{record.generation || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Die / CE count</dt>
                  <dd className="font-mono tabular-nums text-slate-200">
                    {record.dieCount || '-'} / {record.ceCount || '-'} CE
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Plane count</dt>
                  <dd className="font-mono tabular-nums text-slate-200">
                    {record.planeCount ? record.planeCount : '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Page size</dt>
                  <dd className="font-mono text-white font-medium">
                    {record.pageSizeDisplay || '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Block size</dt>
                  <dd className="font-mono text-slate-200">
                    {record.blockSizeDisplay || '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Pages per block</dt>
                  <dd className="font-mono tabular-nums text-slate-200">
                    {record.pagesPerBlock || '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Blocks per LUN</dt>
                  <dd className="font-mono tabular-nums text-slate-200">
                    {record.blocksPerLun || '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Spare area</dt>
                  <dd className="font-mono tabular-nums text-slate-200">
                    {record.spareAreaBytes ? `${record.spareAreaBytes} B` : '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Package</dt>
                  <dd className="font-mono text-slate-200">{record.packageType}</dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Two-Column INTERFACE + TIMING Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0E1117] border border-white/[0.08] rounded-sm p-5">
            <section className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400 border-b border-white/[0.08] pb-2">
                INTERFACE
              </h3>
              <dl className="space-y-2 text-xs">
                <div className="grid grid-cols-[118px_1fr] gap-2">
                  <dt className="text-slate-400">Voltage</dt>
                  <dd className="font-mono font-semibold text-white">{record.voltage || '-'}</dd>
                </div>
                <div className="grid grid-cols-[118px_1fr] gap-2">
                  <dt className="text-slate-400">Bus width</dt>
                  <dd className="font-mono text-slate-200">{record.bitWidth || '-'}</dd>
                </div>
                <div className="grid grid-cols-[118px_1fr] gap-2">
                  <dt className="text-slate-400">Working mode</dt>
                  <dd className="font-mono text-slate-200">{record.workingMode}</dd>
                </div>
                {record.packageConfig && (
                  <div className="grid grid-cols-[118px_1fr] gap-2">
                    <dt className="text-slate-400">Package config</dt>
                    <dd className="font-mono text-slate-200">{record.packageConfig}</dd>
                  </div>
                )}
                {(record.cacheProgram !== undefined ||
                  record.interleave !== undefined ||
                  record.edo !== undefined ||
                  record.enterprise !== undefined) && (
                  <div className="grid grid-cols-[118px_1fr] gap-2">
                    <dt className="text-slate-400">Fitur NAND</dt>
                    <dd className="font-mono text-slate-200 flex flex-wrap gap-1.5">
                      {record.cacheProgram && (
                        <span className="px-1.5 py-0.5 text-[11px] bg-[#141822] border border-white/10 rounded-sm">
                          Cache Prog
                        </span>
                      )}
                      {record.interleave && (
                        <span className="px-1.5 py-0.5 text-[11px] bg-[#141822] border border-white/10 rounded-sm">
                          Interleave
                        </span>
                      )}
                      {record.edo && (
                        <span className="px-1.5 py-0.5 text-[11px] bg-[#141822] border border-white/10 rounded-sm">
                          EDO
                        </span>
                      )}
                      {record.enterprise && (
                        <span className="px-1.5 py-0.5 text-[11px] bg-[#141822] border border-[#22D3EE]/30 text-[#22D3EE] rounded-sm">
                          Enterprise
                        </span>
                      )}
                      {!record.cacheProgram &&
                        !record.interleave &&
                        !record.edo &&
                        !record.enterprise && <span className="text-slate-400">Standar</span>}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="space-y-3 md:border-l md:border-white/[0.08] md:pl-6">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400 border-b border-white/[0.08] pb-2">
                TIMING &amp; RELIABILITY
              </h3>
              <dl className="space-y-2 text-xs">
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Async timing</dt>
                  <dd className="font-mono font-semibold text-white">{record.asyncTiming || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Speed grade</dt>
                  <dd className="font-mono text-slate-200">{record.speedGrade || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">ECC level</dt>
                  <dd className="font-mono text-slate-200">{record.eccLevel || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Endurance</dt>
                  <dd className="font-mono tabular-nums text-slate-200">
                    {record.endurance ? `${record.endurance} P/E cycles` : '-'}
                  </dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Revision</dt>
                  <dd className="font-mono text-slate-200">{record.revision || '-'}</dd>
                </div>
                <div className="grid grid-cols-[125px_1fr] gap-2">
                  <dt className="text-slate-400">Product class</dt>
                  <dd className="font-mono text-slate-200">{record.productClass || '-'}</dd>
                </div>
              </dl>
            </section>
          </div>

          {/* CONTROLLERS Section with +N Expand Toggle */}
          <section className="bg-[#0E1117] border border-white/[0.08] rounded-sm p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400">
                CONTROLLERS ({record.controllers.length})
              </h3>
              <span className="text-[11px] text-slate-400">
                Klik controller untuk lihat daftar NAND kompatibel
              </span>
            </div>

            {record.controllers.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada controller terdaftar untuk chip ini.</p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2" data-testid="modal-controllers-list">
                  {visibleControllers.map((ctrl) => (
                    <button
                      key={ctrl}
                      type="button"
                      onClick={() => {
                        onSelectController(ctrl);
                        onClose();
                      }}
                      className="px-2.5 py-1.5 text-xs font-mono bg-[#141822] hover:bg-[#EC265F] text-slate-200 hover:text-white border border-white/10 hover:border-[#EC265F] rounded-sm transition-colors cursor-pointer"
                    >
                      {ctrl}
                    </button>
                  ))}
                </div>

                {remainingControllersCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllControllers((prev) => !prev)}
                    className="text-xs font-mono font-semibold text-[#22D3EE] hover:text-white transition-colors cursor-pointer"
                    data-testid="toggle-all-controllers"
                  >
                    {showAllControllers
                      ? 'Tampilkan ringkas'
                      : `+${remainingControllersCount} lainnya`}
                  </button>
                )}

                <div className="text-xs font-mono text-slate-400">
                  FlashMaster FDB indeks ({record.controllers.length} controller)
                </div>
              </div>
            )}
          </section>

          {/* INVARIANTS Verification List */}
          {invariants.length > 0 && (
            <section className="bg-[#0E1117] border border-white/[0.08] rounded-sm p-5 space-y-3" data-testid="modal-invariants">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400 border-b border-white/[0.08] pb-2">
                INVARIANTS
              </h3>
              <ul className="divide-y divide-white/[0.06] text-xs">
                {invariants.map((item) => (
                  <li key={item.label} className="py-2 flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                        item.level === 'ok' ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    <div className="min-w-0 leading-relaxed">
                      <span className="font-semibold text-white mr-2">{item.label}</span>
                      <span className="font-mono text-slate-300 break-words">{item.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Bottom Navigation Bar */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-white/[0.08] bg-[#0E1117] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#22D3EE] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke pencarian</span>
          </button>
        </div>
      </article>
    </div>
  );
};
