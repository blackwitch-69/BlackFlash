import { EventEmitter } from 'node:events';
import {
  createEngine,
  FdnextEngine,
  getDefaultPreparedCatalog,
  IdentifierDecodeResult,
  PartDecodeResult,
  ResultBlock,
} from '@itxtech/fdnext-core';
import { nandDieProfileTable, NandDieProfile } from '@itxtech/fdnext-core/decodepack';
import {
  enrichControllersWithRayMx,
  enrichControllersWithRealtek,
  formatBusWidth,
  formatDieDensityLabel,
  inferNandGeneration,
  NandRecord,
  normalizeBrand,
  normalizeCellType,
  normalizeControllerName,
  normalizeFlashIdInput,
  normalizeWorkingMode,
  parseCapacityToGb,
  parseFlashDataRecord,
  parseSpareAreaBytes,
  sanitizePartNumberQuery,
  ScrapeLogEntry,
  ScraperStatus,
} from '../src/utils/nandParser';
import { SEED_FLASH_RECORDS } from '../src/utils/seedData';

const FLASHMASTER_ORIGIN = 'https://raw.githubusercontent.com';
const FDB_RESOURCE_PATH = '/iTXTech/fdnext/master/packages/core/resources/fdb.json';
const USER_AGENT = 'BlackFlash-FlashMaster-Sync/1.0 (+https://github.com/iTXTech/fdfdb)';
const EXTRA_GEOM_TTL_MS = 6 * 60 * 60 * 1000;

const FDFDB_EXTRA_PATHS = {
  ma: [
    '/iTXTech/fdfdb/master/ma/map1602_44.ini',
    '/iTXTech/fdfdb/master/ma/map1202_43.ini',
    '/iTXTech/fdfdb/master/ma/map1002_29.ini',
    '/iTXTech/fdfdb/master/ma/mas1102_16.ini',
    '/iTXTech/fdfdb/master/ma/mas0902_61.ini',
  ],
  ys: [
    '/iTXTech/fdfdb/master/ys/YS9085N_85.558.ini',
    '/iTXTech/fdfdb/master/ys/YS9205_17.648.ini',
    '/iTXTech/fdfdb/master/ys/YS9082HT_85.538.ini',
    '/iTXTech/fdfdb/master/ys/YS9082HP_01.033.ini',
    '/iTXTech/fdfdb/master/ys/YS9082HC_19.008.ini',
    '/iTXTech/fdfdb/master/ys/YS9083XT_17.647.ini',
  ],
  is: [
    '/iTXTech/fdfdb/master/is/917_106M79.ini',
    '/iTXTech/fdfdb/master/is/916EN_203.ini',
    '/iTXTech/fdfdb/master/is/903_123EXT.ini',
    '/iTXTech/fdfdb/master/is/902E_209.ini',
  ],
  smssd: [
    '/iTXTech/fdfdb/master/smssd/2322_Y0407.SET',
    '/iTXTech/fdfdb/master/smssd/2269XT_V0728.SET',
    '/iTXTech/fdfdb/master/smssd/2268XT2_Z0323.SET',
    '/iTXTech/fdfdb/master/smssd/2267XT_V0309.SET',
    '/iTXTech/fdfdb/master/smssd/2263XT_X0304.SET',
    '/iTXTech/fdfdb/master/smssd/2259XT3_Y1226.SET',
    '/iTXTech/fdfdb/master/smssd/2259XT2_Y0321.SET',
    '/iTXTech/fdfdb/master/smssd/2258XT_V0531.SET',
    '/iTXTech/fdfdb/master/smssd/2246EN_R0508A.SET',
  ],
  cbm: ['/iTXTech/fdfdb/master/cbm/200821.csv'],
  extraBase: ['/iTXTech/fdfdb/master/extra/base.json'],
} as const;

function normalizeExtraPkgLabel(raw: string): string {
  const clean = raw.trim();
  const ballMatch = clean.match(/^(\d{2,4})-ball\s+(BGA|FBGA|VBGA|LBGA|TBGA)\s*(.*)$/i);
  if (ballMatch) {
    const dims = ballMatch[3].trim().replace(/mm$/i, '');
    return dims ? `${ballMatch[2].toUpperCase()}-${ballMatch[1]}, ${dims}` : `${ballMatch[2].toUpperCase()}-${ballMatch[1]}`;
  }
  return clean;
}

function isSpecificPackageLabel(pkg: string | undefined | null): boolean {
  const clean = (pkg || '').trim();
  if (!clean || clean === 'Tidak Tercantum') return false;
  return /\d{2,4}/.test(clean);
}

function pickMoreSpecificPackage(primary: string | undefined | null, fallback: string | undefined | null): string {
  const p = (primary || '').trim();
  const f = (fallback || '').trim();
  const pValid = Boolean(p && p !== 'Tidak Tercantum');
  const fValid = Boolean(f && f !== 'Tidak Tercantum');
  if (pValid && fValid) {
    if (isSpecificPackageLabel(p) && !isSpecificPackageLabel(f)) return p;
    if (isSpecificPackageLabel(f) && !isSpecificPackageLabel(p)) return f;
    return p.length >= f.length ? p : f;
  }
  if (pValid) return p;
  if (fValid) return f;
  return 'Tidak Tercantum';
}

interface FdfdbExtraGeometryEntry {
  spare?: number;
  pageKb?: number;
  pagesPerBlock?: number;
  blocksPerLun?: number;
  planeCount?: number;
  ecc?: string;
  endurance?: number;
  bitWidth?: string;
}

interface ParsedIdFieldSummary {
  pageSizeBytes?: number;
  pageSizeDisplay?: string;
  blockSizeDisplay?: string;
  pagesPerBlock?: string;
  blocksPerLun?: string;
  spareAreaBytes?: number;
  asyncTiming?: string;
  revision?: string;
  eccLevel?: string;
  speedGrade?: string;
  dieDensity?: string;
  generation?: string;
  bitWidth?: string;
  planeCount?: number;
  layerCount?: number;
  processNode?: string;
  processAlias?: string;
  edo?: boolean;
  cacheProgram?: boolean;
  interleave?: boolean;
  enterprise?: boolean;
  simultaneouslyProgrammedPages?: number;
}

interface FdbPartJson {
  id?: string[];
  l?: string;
  c?: string;
  t?: string[];
  m?: string;
  pkg?: string;
  sg?: string;
  pc?: string;
  vol?: string;
  so?: string;
  d?: number;
  e?: number;
  r?: number;
  n?: number;
  pl?: number;
  f?: string[];
  a?: string[];
}

interface FdbIddbEntry {
  s?: number;
  p?: number;
  b?: number;
  t?: string[];
  n?: string[];
}

interface FdbFileJson {
  schemaVersion?: string;
  info?: {
    name?: string;
    version?: string;
    time?: string;
    controllers?: string[];
  };
  iddb?: Record<string, FdbIddbEntry>;
  [vendor: string]: unknown;
}

function buildAllowedGithubRawUrl(resourcePath: string): URL {
  const url = new URL(resourcePath, FLASHMASTER_ORIGIN);
  if (
    url.origin !== FLASHMASTER_ORIGIN ||
    url.protocol !== 'https:' ||
    !url.pathname.startsWith('/iTXTech/')
  ) {
    throw new Error('Blocked disallowed FlashMaster source origin');
  }
  return url;
}

function buildAllowedFdbUrl(): URL {
  return buildAllowedGithubRawUrl(FDB_RESOURCE_PATH);
}

interface ExtendedDieProfile extends NandDieProfile {
  page_size?: number;
  pages_per_block?: string;
  redundant_area_size?: string;
  speed_grade?: string;
}

function resolveNandDieProfile(
  processNode?: string,
  processAlias?: string,
): ExtendedDieProfile | undefined {
  for (const key of [processNode, processAlias]) {
    const clean = (key || '').trim();
    if (!clean) continue;
    if (nandDieProfileTable[clean]) return nandDieProfileTable[clean] as ExtendedDieProfile;
    const upper = clean.toUpperCase();
    if (nandDieProfileTable[upper]) return nandDieProfileTable[upper] as ExtendedDieProfile;
  }
  return undefined;
}

function formatBlockSizeFromField(
  field: { value: unknown; display?: string } | undefined,
  pageSizeBytes?: number,
  pagesPerBlock?: string,
): string | undefined {
  if (field?.display && field.display.trim()) {
    return field.display.trim();
  }
  if (typeof field?.value === 'number' && Number.isFinite(field.value) && field.value > 0) {
    const bytes = field.value;
    if (bytes >= 1024 * 1024) {
      return `${Number((bytes / (1024 * 1024)).toFixed(2))} MiB`;
    }
    if (bytes >= 1024) {
      return `${Math.round(bytes / 1024)} KiB`;
    }
    return `${bytes} B`;
  }
  if (typeof field?.value === 'string' && field.value.trim()) {
    return field.value.trim();
  }
  if (pageSizeBytes && pagesPerBlock) {
    const ppbNum = Number(String(pagesPerBlock).split(/[/~\s]+/)[0]);
    if (Number.isFinite(ppbNum) && ppbNum > 0) {
      const mib = (pageSizeBytes * ppbNum) / (1024 * 1024);
      if (mib >= 1) return `${Number(mib.toFixed(1))} MiB`;
      return `${Math.round((pageSizeBytes * ppbNum) / 1024)} KiB`;
    }
  }
  return undefined;
}

function parsePageSizeBytesFromField(
  field: { value: unknown; display?: string } | undefined,
): number | undefined {
  if (!field) return undefined;
  if (typeof field.value === 'number' && Number.isFinite(field.value) && field.value > 0) {
    return field.value;
  }
  if (field.display) {
    const m = field.display.trim().match(/^(\d+(?:\.\d+)?)\s*KiB$/i);
    if (m) return Math.round(Number(m[1]) * 1024);
  }
  return undefined;
}

function extractFieldMap(blocks: readonly ResultBlock[] | undefined): Map<string, {
  value: unknown;
  display?: string;
  unit?: string;
}> {
  const map = new Map<string, { value: unknown; display?: string; unit?: string }>();
  if (!blocks) return map;
  for (const block of blocks) {
    for (const field of block.fields) {
      map.set(field.key, {
        value: field.value,
        display: field.display,
        unit: field.unit,
      });
    }
  }
  return map;
}

function formatCapacityFromMbit(mbitRaw: unknown, display?: string): {
  raw: string;
  gb: number | null;
} {
  if (display && /^[0-9.]+\s*(TB|GB|MB|Gb|Mb)$/i.test(display.trim())) {
    const cleanDisplay = display.trim();
    return { raw: cleanDisplay, gb: parseCapacityToGb(cleanDisplay) };
  }
  const mbit = typeof mbitRaw === 'number' ? mbitRaw : Number(mbitRaw);
  if (!Number.isFinite(mbit) || mbit <= 0) return { raw: '', gb: null };
  const mb = mbit / 8;
  if (mb >= 1024 * 1024) {
    const tb = Number((mb / (1024 * 1024)).toFixed(2));
    return { raw: `${tb}TB`, gb: Number((tb * 1024).toFixed(2)) };
  }
  if (mb >= 1024) {
    const gb = Number((mb / 1024).toFixed(2));
    return { raw: `${gb}GB`, gb };
  }
  const roundedMb = Math.round(mb);
  return { raw: `${roundedMb}MB`, gb: Number((roundedMb / 1024).toFixed(4)) };
}

function formatCapacityFromGeometry(
  pageSizeKb?: number,
  pagesPerBlock?: number,
  blocksPerLun?: number,
  dieCount = 1,
): { raw: string; gb: number | null } {
  if (!pageSizeKb || !pagesPerBlock || !blocksPerLun) return { raw: '', gb: null };
  const totalBytes = pageSizeKb * 1024 * pagesPerBlock * blocksPerLun * Math.max(1, dieCount);
  const rawGb = totalBytes / (1024 * 1024 * 1024);
  if (!Number.isFinite(rawGb) || rawGb <= 0) return { raw: '', gb: null };

  // Snap strictly to standard NAND power-of-2 density sizes (with ~24% overprovisioning/spare tolerance)
  const candidatesGb = [
    0.125, 0.25, 0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096,
  ];
  let best: number | null = null;
  for (const cand of candidatesGb) {
    if (Math.abs(rawGb - cand) / cand < 0.24) {
      best = cand;
      break;
    }
  }
  if (best === null) return { raw: '', gb: null };
  if (best < 1) {
    const mb = Math.round(best * 1024);
    return { raw: `${mb}MB`, gb: Number((mb / 1024).toFixed(4)) };
  }
  if (best >= 1024) {
    const tb = Number((best / 1024).toFixed(2));
    return { raw: `${tb}TB`, gb: best };
  }
  return { raw: `${best}GB`, gb: best };
}

function stripVendorPrefix(partRef: string): string {
  const trimmed = partRef.trim();
  const spaceIdx = trimmed.indexOf(' ');
  return spaceIdx !== -1 ? trimmed.slice(spaceIdx + 1).trim() : trimmed;
}

function inferHotScore(pn: string, hasControllers: boolean, hasFlashId: boolean, hasCell: boolean): number {
  let score = 10;
  if (hasFlashId) score += 80;
  if (hasControllers) score += 120;
  if (hasCell) score += 30;
  if (/^(PF29F|MT29F|TH58|K9|H27|SDTN|YMN)/i.test(pn)) score += 60;
  return score;
}

export class FlashInfoScraperService extends EventEmitter {
  private recordsMap = new Map<string, NandRecord>();
  private flashIdIndex = new Map<string, NandRecord[]>();
  private extraGeomMap = new Map<string, FdfdbExtraGeometryEntry>();
  private extraBasePkgMap = new Map<string, string>();
  private extraGeomLoadedAt = 0;
  private fdbControllers: string[] = [];
  private fdbVersion: string = '86';
  private engine: FdnextEngine | null = null;
  private logs: ScrapeLogEntry[] = [];

  private autoEnabled = true;
  private intervalSec = 60;
  private isScraping = false;
  private totalScrapes = 0;
  private lastScrapeAt: string | null = null;
  private nextScrapeAt: string | null = null;
  private lastLatencyMs: number | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private bootTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    const bootTime = new Date().toISOString();

    for (const seed of SEED_FLASH_RECORDS) {
      const parsed = parseFlashDataRecord(seed.raw, seed.hotScore, bootTime);
      if (parsed) {
        this.upsertRecord(parsed);
      }
    }

    this.addLog({
      id: `boot-${Date.now()}`,
      timestamp: bootTime,
      mode: 'auto',
      target: 'FlashMaster (iTXTech/fdfdb)',
      status: 'ok',
      recordsFetched: this.recordsMap.size,
      newRecords: this.recordsMap.size,
      latencyMs: 0,
      message: `Inisialisasi indeks awal FlashMaster dengan ${this.recordsMap.size} part NAND.`,
    });

    this.scheduleNextTimer();
    this.bootTimer = setTimeout(() => {
      this.ensureEngine();
      void this.runScrapeBatch({ mode: 'auto', batchSize: 12 });
    }, 400);
  }

  private ensureEngine(): FdnextEngine {
    if (!this.engine) {
      const catalog = getDefaultPreparedCatalog();
      this.engine = createEngine({ catalog });
      const caps = this.engine.getCapabilities();
      this.fdbVersion = caps.fdb.version || this.fdbVersion;
      if (Array.isArray(caps.inventory?.controllers?.items)) {
        this.fdbControllers = caps.inventory.controllers.items;
      }

      // Immediately enrich seeded entries using FlashMaster fdnext-core
      const nowIso = new Date().toISOString();
      for (const rec of Array.from(this.recordsMap.values())) {
        const enriched = this.decodeUsingEngine(rec.partNumber, rec, nowIso);
        if (enriched) {
          this.upsertRecord({
            ...enriched,
            hotScore: Math.max(rec.hotScore, enriched.hotScore),
          });
        }
      }
    }
    return this.engine;
  }

  private upsertRecord(record: NandRecord): void {
    const key = record.partNumber.toUpperCase();
    const existing = this.recordsMap.get(key);
    const merged: NandRecord = existing
      ? {
          ...existing,
          ...record,
          capacityRaw: record.capacityRaw || existing.capacityRaw,
          capacityGb: record.capacityGb ?? existing.capacityGb,
          cellType:
            record.cellType !== 'Tidak Tercantum' ? record.cellType : existing.cellType,
          processNode: record.processNode || existing.processNode,
          packageType: pickMoreSpecificPackage(record.packageType, existing.packageType),
          voltage: record.voltage || existing.voltage,
          workingMode:
            record.workingMode !== 'Standar' ? record.workingMode : existing.workingMode,
          flashIds: Array.from(new Set([...record.flashIds, ...existing.flashIds])),
          controllers: Array.from(
            new Set([
              ...record.controllers.map(normalizeControllerName),
              ...existing.controllers.map(normalizeControllerName),
            ]),
          ).filter(Boolean),
          linkedPartNumbers: Array.from(
            new Set([...(record.linkedPartNumbers || []), ...(existing.linkedPartNumbers || [])]),
          ),
          hotScore: Math.max(record.hotScore, existing.hotScore),
          dieDensity: record.dieDensity || existing.dieDensity,
          layerCount: record.layerCount ?? existing.layerCount,
          generation: record.generation || existing.generation,
          planeCount: record.planeCount ?? existing.planeCount,
          rbCount: record.rbCount ?? existing.rbCount,
          channelCount: record.channelCount ?? existing.channelCount,
          pageSizeBytes: record.pageSizeBytes ?? existing.pageSizeBytes,
          pageSizeDisplay: record.pageSizeDisplay || existing.pageSizeDisplay,
          blockSizeDisplay: record.blockSizeDisplay || existing.blockSizeDisplay,
          pagesPerBlock: record.pagesPerBlock || existing.pagesPerBlock,
          blocksPerLun: record.blocksPerLun || existing.blocksPerLun,
          spareAreaBytes: record.spareAreaBytes ?? existing.spareAreaBytes,
          asyncTiming: record.asyncTiming || existing.asyncTiming,
          revision: record.revision || existing.revision,
          packageConfig: record.packageConfig || existing.packageConfig,
          productClass: record.productClass || existing.productClass,
          eccLevel: record.eccLevel || existing.eccLevel,
          speedGrade: record.speedGrade || existing.speedGrade,
          endurance: record.endurance ?? existing.endurance,
          edo: record.edo ?? existing.edo,
          cacheProgram: record.cacheProgram ?? existing.cacheProgram,
          interleave: record.interleave ?? existing.interleave,
          enterprise: record.enterprise ?? existing.enterprise,
          simultaneouslyProgrammedPages:
            record.simultaneouslyProgrammedPages ?? existing.simultaneouslyProgrammedPages,
        }
      : record;

    const enrichedRecord = enrichControllersWithRayMx(enrichControllersWithRealtek(merged));
    this.recordsMap.set(key, enrichedRecord);
    for (const fid of enrichedRecord.flashIds) {
      const list = this.flashIdIndex.get(fid) || [];
      if (!list.some((item) => item.partNumber.toUpperCase() === key)) {
        list.push(enrichedRecord);
        this.flashIdIndex.set(fid, list);
      }
    }
  }

  public stop(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.bootTimer) clearTimeout(this.bootTimer);
    this.timer = null;
    this.bootTimer = null;
  }

  public getStatus(): ScraperStatus {
    return {
      autoEnabled: this.autoEnabled,
      intervalSec: this.intervalSec,
      isScraping: this.isScraping,
      totalScrapes: this.totalScrapes,
      lastScrapeAt: this.lastScrapeAt,
      nextScrapeAt: this.nextScrapeAt,
      lastLatencyMs: this.lastLatencyMs,
      totalRecords: this.recordsMap.size,
      liveCatalogQueueSize: this.fdbControllers.length,
      sourceOrigin: 'https://fm.itxtech.org/',
    };
  }

  public getAllRecords(): NandRecord[] {
    return Array.from(this.recordsMap.values()).sort((a, b) => {
      if (b.hotScore !== a.hotScore) return b.hotScore - a.hotScore;
      return a.partNumber.localeCompare(b.partNumber);
    });
  }

  public getLogs(): ScrapeLogEntry[] {
    return this.logs;
  }

  public updateConfig(opts: { autoEnabled?: boolean; intervalSec?: number }): ScraperStatus {
    if (typeof opts.autoEnabled === 'boolean') {
      this.autoEnabled = opts.autoEnabled;
    }
    if (typeof opts.intervalSec === 'number' && Number.isFinite(opts.intervalSec)) {
      this.intervalSec = Math.min(600, Math.max(15, Math.round(opts.intervalSec)));
    }
    this.scheduleNextTimer();
    this.emit('update', { type: 'status', status: this.getStatus() });
    return this.getStatus();
  }

  private scheduleNextTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (!this.autoEnabled) {
      this.nextScrapeAt = null;
      return;
    }
    this.nextScrapeAt = new Date(Date.now() + this.intervalSec * 1000).toISOString();
    this.timer = setInterval(() => {
      if (!this.isScraping) {
        void this.runScrapeBatch({ mode: 'auto', batchSize: 12 });
      }
    }, this.intervalSec * 1000);
  }

  private addLog(entry: ScrapeLogEntry): void {
    this.logs = [entry, ...this.logs].slice(0, 80);
  }

  private mergeExtraGeomEntry(fidRaw: string, data: FdfdbExtraGeometryEntry): void {
    const clean = fidRaw.toUpperCase().replace(/[^0-9A-F]/g, '');
    if (clean.length < 4) return;
    const prev = this.extraGeomMap.get(clean) || {};
    this.extraGeomMap.set(clean, {
      spare: prev.spare || data.spare,
      pageKb: prev.pageKb || data.pageKb,
      pagesPerBlock: prev.pagesPerBlock || data.pagesPerBlock,
      blocksPerLun: prev.blocksPerLun || data.blocksPerLun,
      planeCount: prev.planeCount || data.planeCount,
      ecc: prev.ecc || data.ecc,
      endurance: prev.endurance || data.endurance,
      bitWidth: prev.bitWidth || data.bitWidth,
    });
  }

  private lookupExtraGeom(flashIds: readonly string[]): FdfdbExtraGeometryEntry | undefined {
    for (const rawFid of flashIds) {
      const fid = rawFid.trim().toUpperCase();
      if (!fid) continue;
      const candidates = [
        fid,
        fid.padEnd(12, '0').slice(0, 12),
        fid.length >= 10 ? `${fid.slice(0, 10)}00` : '',
        fid.length >= 8 ? `${fid.slice(0, 8)}0000` : '',
      ].filter(Boolean);
      for (const cand of candidates) {
        const hit = this.extraGeomMap.get(cand);
        if (hit) return hit;
      }
    }
    return undefined;
  }

  private async loadExtraGeomCacheIfNeeded(): Promise<void> {
    if (this.extraGeomMap.size > 0 && Date.now() - this.extraGeomLoadedAt < EXTRA_GEOM_TTL_MS) {
      return;
    }

    const allTasks: Array<{ group: keyof typeof FDFDB_EXTRA_PATHS; path: string }> = [];
    for (const path of FDFDB_EXTRA_PATHS.ma) allTasks.push({ group: 'ma', path });
    for (const path of FDFDB_EXTRA_PATHS.ys) allTasks.push({ group: 'ys', path });
    for (const path of FDFDB_EXTRA_PATHS.is) allTasks.push({ group: 'is', path });
    for (const path of FDFDB_EXTRA_PATHS.smssd) allTasks.push({ group: 'smssd', path });
    for (const path of FDFDB_EXTRA_PATHS.cbm) allTasks.push({ group: 'cbm', path });
    for (const path of FDFDB_EXTRA_PATHS.extraBase) allTasks.push({ group: 'extraBase', path });

    const results = await Promise.allSettled(
      allTasks.map(async ({ group, path }) => {
        const url = buildAllowedGithubRawUrl(path);
        const res = await fetch(url.toString(), {
          method: 'GET',
          signal: AbortSignal.timeout(10000),
          headers: { 'User-Agent': USER_AGENT },
        });
        if (!res.ok) return { group, path, text: '' };
        return { group, path, text: await res.text() };
      }),
    );

    for (const settled of results) {
      if (settled.status !== 'fulfilled' || !settled.value.text) continue;
      const { group, path, text } = settled.value;

      if (group === 'ma') {
        const isMas0902 = path.includes('mas0902');
        const isMas1102 = path.includes('mas1102');
        for (const line of text.split(/\r?\n/)) {
          if (!line.startsWith('Name')) continue;
          const eq = line.indexOf('=');
          if (eq === -1) continue;
          const parts = line.slice(eq + 1).trim().split(/\s+/);
          const idIdx = parts.findIndex((p) => /^0x[0-9a-f]{2}$/i.test(p));
          if (idIdx < 6) continue;
          const fid = parts
            .slice(idIdx, idIdx + 6)
            .map((h) => h.replace(/^0x/i, '').toUpperCase())
            .join('');
          const blocks = Number(parts[idIdx - 5]);
          const pages = Number(parts[idIdx - 4]);
          const pageKb = Number(parts[idIdx - 3]);
          const plane = Number(parts[idIdx + 10]);
          const endurance = Number(parts[idIdx + 11]);
          let spare = 0;
          if (isMas1102 && parts.length > idIdx + 15) spare = Number(parts[idIdx + 15]);
          else if (!isMas0902 && parts.length > idIdx + 13) spare = Number(parts[idIdx + 13]);
          this.mergeExtraGeomEntry(fid, {
            spare: spare > 16 && spare < 16384 ? spare : undefined,
            pageKb: pageKb > 0 ? pageKb : undefined,
            pagesPerBlock: pages > 0 ? pages : undefined,
            blocksPerLun: blocks > 0 ? blocks : undefined,
            planeCount: plane > 0 && plane <= 16 ? plane : undefined,
            endurance: endurance >= 100 && endurance <= 200000 ? endurance : undefined,
          });
        }
      } else if (group === 'ys') {
        for (const sec of text.split(/^\[/m)) {
          const m = sec.match(/^([0-9A-Fa-f]{8,16})\]/);
          if (!m) continue;
          const fid = m[1].toUpperCase();
          const maxByteMatch = sec.match(/MAX_BYTE_PERPAGE\s*=\s*(\d+)/);
          const ppbMatch = sec.match(/PAGE_OF_BLOCK\s*=\s*(\d+)/);
          const blocksMatch = sec.match(/BLOCK_OF_LUN\s*=\s*(\d+)/);
          const planeMatch = sec.match(/PLANE_NUM\s*=\s*(\d+)/);
          let spare: number | undefined;
          let pageKb: number | undefined;
          if (maxByteMatch) {
            const total = Number(maxByteMatch[1]);
            const data =
              total >= 32768
                ? 32768
                : total >= 16384
                  ? 16384
                  : total >= 8192
                    ? 8192
                    : total >= 4096
                      ? 4096
                      : total >= 2048
                        ? 2048
                        : 0;
            if (data > 0 && total > data && total - data < 8192) {
              spare = total - data;
              pageKb = data / 1024;
            }
          }
          this.mergeExtraGeomEntry(fid, {
            spare,
            pageKb,
            pagesPerBlock: ppbMatch ? Number(ppbMatch[1]) : undefined,
            blocksPerLun: blocksMatch ? Number(blocksMatch[1]) : undefined,
            planeCount: planeMatch ? Number(planeMatch[1]) : undefined,
          });
        }
      } else if (group === 'is') {
        for (const sec of text.split(/^\[/m)) {
          const fidM = sec.match(/FlashID\s*=\s*([0-9A-Fa-f]+)/);
          if (!fidM) continue;
          const pageM = sec.match(/PageSize\s*=\s*(\d+)/);
          const spareM = sec.match(/Sparesize\s*=\s*(\d+)/);
          const blocksM = sec.match(/Blocks\s*=\s*(\d+)/);
          const ppbM = sec.match(/Pagesperblock\s*=\s*(\d+)/);
          const planesM = sec.match(/Planes\s*=\s*(\d+)/);
          this.mergeExtraGeomEntry(fidM[1], {
            spare: spareM ? Number(spareM[1]) : undefined,
            pageKb: pageM ? Number(pageM[1]) / 1024 : undefined,
            pagesPerBlock: ppbM ? Number(ppbM[1]) : undefined,
            blocksPerLun: blocksM ? Number(blocksM[1]) : undefined,
            planeCount: planesM ? Number(planesM[1]) : undefined,
          });
        }
      } else if (group === 'smssd') {
        for (const line of text.split(/\r?\n/)) {
          const eq = line.lastIndexOf('=');
          if (eq === -1) continue;
          const cols = line.slice(eq + 1).trim().split(',');
          if (cols.length < 16) continue;
          if (!cols.slice(0, 6).every((c) => /^[0-9A-Fa-f]{2}$/.test(c))) continue;
          const fid = cols.slice(0, 6).join('').toUpperCase();
          const pageKb = Number(cols[7]);
          const col8 = Number(cols[8]);
          const totalPageWithSpare = Number(cols[9]);
          const ppb = Number(cols[10]);
          const blocks = Number(cols[11]);
          const plane = Number(cols[14]);
          const spare =
            col8 > 16 && col8 <= 8192
              ? col8
              : pageKb > 0 && totalPageWithSpare > pageKb * 1024
                ? totalPageWithSpare - pageKb * 1024
                : undefined;
          this.mergeExtraGeomEntry(fid, {
            spare,
            pageKb: pageKb > 0 ? pageKb : undefined,
            pagesPerBlock: ppb > 0 ? ppb : undefined,
            blocksPerLun: blocks > 0 ? blocks : undefined,
            planeCount: plane > 0 && plane <= 16 ? plane : undefined,
          });
        }
      } else if (group === 'cbm') {
        for (const line of text.split(/\r?\n/)) {
          const cols = line.split(',');
          if (cols.length < 9) continue;
          const fid = (cols[4] || '').trim().toUpperCase();
          if (!/^[0-9A-F]{6,16}$/.test(fid)) continue;
          const ecc = (cols[6] || '').trim();
          const bw = (cols[8] || '').trim();
          this.mergeExtraGeomEntry(fid, {
            ecc: ecc && /\d/.test(ecc) ? ecc : undefined,
            bitWidth: bw === '8Bit' ? 'x8' : bw === '16Bit' ? 'x16' : undefined,
          });
        }
      } else if (group === 'extraBase') {
        try {
          const parsed = JSON.parse(text) as {
            vendors?: Record<string, Record<string, { pkg?: string }>>;
          };
          for (const parts of Object.values(parsed.vendors || {})) {
            if (!parts || typeof parts !== 'object') continue;
            for (const [pn, info] of Object.entries(parts)) {
              const rawPkg = typeof info?.pkg === 'string' ? info.pkg.trim() : '';
              if (pn && rawPkg) {
                this.extraBasePkgMap.set(pn.toUpperCase(), normalizeExtraPkgLabel(rawPkg));
              }
            }
          }
        } catch {
          // Ignore malformed optional extra/base.json payload
        }
      }
    }

    if (this.extraGeomMap.size > 0 || this.extraBasePkgMap.size > 0) {
      this.extraGeomLoadedAt = Date.now();
    }
  }

  private extractParsedIdSummary(idRes: IdentifierDecodeResult | null): ParsedIdFieldSummary {
    if (!idRes || idRes.status !== 'ok') return {};
    const fields = extractFieldMap(idRes.blocks);
    const pageField = fields.get('page_size');
    const pageSizeBytes = parsePageSizeBytesFromField(pageField);
    const pageSizeDisplay =
      pageField?.display ||
      (pageSizeBytes ? `${Math.round(pageSizeBytes / 1024)} KiB` : undefined);
    const ppbVal = fields.get('pages_per_block')?.value;
    const pagesPerBlock =
      ppbVal !== undefined && ppbVal !== null && String(ppbVal).trim()
        ? String(ppbVal).trim()
        : undefined;
    const bplVal = fields.get('blocks_per_lun')?.value;
    const blocksPerLun =
      bplVal !== undefined && bplVal !== null && String(bplVal).trim()
        ? String(bplVal).trim()
        : undefined;
    const blockSizeDisplay = formatBlockSizeFromField(
      fields.get('block_size'),
      pageSizeBytes,
      pagesPerBlock,
    );
    const spareField = fields.get('redundant_area_size');
    const spareAreaBytes = parseSpareAreaBytes(spareField?.display ?? spareField?.value);
    const widthField = fields.get('device_width') ?? fields.get('storage_interface');
    const bitWidth = formatBusWidth(widthField?.value, widthField?.display) || undefined;
    const dieDensityField = fields.get('die_density');
    const dieDensityRaw =
      dieDensityField?.display ||
      (typeof dieDensityField?.value === 'number'
        ? formatCapacityFromMbit(dieDensityField.value).raw
        : typeof dieDensityField?.value === 'string'
          ? dieDensityField.value
          : '');
    const dieDensity = dieDensityRaw ? formatDieDensityLabel(dieDensityRaw) : undefined;
    const processNode =
      typeof fields.get('die_codename')?.value === 'string'
        ? String(fields.get('die_codename')?.value).trim()
        : undefined;
    const processAlias =
      typeof fields.get('process_alias')?.value === 'string'
        ? String(fields.get('process_alias')?.value).trim()
        : undefined;
    const profile = resolveNandDieProfile(processNode, processAlias);
    const genField = fields.get('generation_info')?.value ?? fields.get('nand_technology')?.value;
    const generation = inferNandGeneration({
      explicitGen: genField !== undefined && genField !== null ? String(genField) : undefined,
      profileGen: profile?.generation_info,
      processNode,
      processAlias,
    });

    const asyncTimingVal = fields.get('timing_mode_async')?.value;
    const revVal = fields.get('revision')?.value;
    const eccVal = fields.get('ecc_level')?.value;
    const speedVal = fields.get('speed_grade')?.value;
    const planeVal = Number(fields.get('plane_count')?.value ?? 0) || undefined;
    const layerVal = Number(fields.get('layer_count')?.value ?? profile?.layer_count ?? 0) || undefined;
    const simProgVal = Number(fields.get('simultaneously_programmed_pages')?.value ?? 0) || undefined;

    return {
      pageSizeBytes,
      pageSizeDisplay,
      blockSizeDisplay,
      pagesPerBlock,
      blocksPerLun,
      spareAreaBytes,
      asyncTiming:
        asyncTimingVal !== undefined && asyncTimingVal !== null ? String(asyncTimingVal).trim() : undefined,
      revision: revVal !== undefined && revVal !== null ? String(revVal).trim() : undefined,
      eccLevel: eccVal !== undefined && eccVal !== null ? String(eccVal).trim() : undefined,
      speedGrade: speedVal !== undefined && speedVal !== null ? String(speedVal).trim() : undefined,
      dieDensity,
      generation,
      bitWidth,
      planeCount: planeVal,
      layerCount: layerVal,
      processNode,
      processAlias,
      edo: typeof fields.get('edo')?.value === 'boolean' ? (fields.get('edo')?.value as boolean) : undefined,
      cacheProgram:
        typeof fields.get('cache')?.value === 'boolean' ? (fields.get('cache')?.value as boolean) : undefined,
      interleave:
        typeof fields.get('interleave')?.value === 'boolean'
          ? (fields.get('interleave')?.value as boolean)
          : undefined,
      enterprise:
        typeof fields.get('enterprise')?.value === 'boolean'
          ? (fields.get('enterprise')?.value as boolean)
          : undefined,
      simultaneouslyProgrammedPages: simProgVal,
    };
  }

  private buildRecordFromResults(opts: {
    partNumber: string;
    partResult?: PartDecodeResult | null;
    idResult?: IdentifierDecodeResult | null;
    fallback?: NandRecord | null;
    timestamp: string;
  }): NandRecord | null {
    const { partNumber, partResult, idResult, fallback, timestamp } = opts;
    const partFields = extractFieldMap(partResult?.blocks);
    const idFields = extractFieldMap(idResult?.blocks);

    const getField = (key: string) => partFields.get(key) ?? idFields.get(key);

    const vendorRaw =
      partResult?.device?.vendor?.id ||
      idResult?.device?.vendor?.id ||
      fallback?.brandRaw ||
      '';
    const brand = vendorRaw ? normalizeBrand(vendorRaw) : fallback?.brand || 'Lainnya';

    const densityField = getField('density') ?? getField('storage_density');
    const capParsed = densityField
      ? formatCapacityFromMbit(densityField.value, densityField.display)
      : { raw: fallback?.capacityRaw || '', gb: fallback?.capacityGb ?? null };

    const cellRaw = getField('cell_level')?.value;
    const cellType =
      typeof cellRaw === 'string' && cellRaw.trim()
        ? normalizeCellType(cellRaw)
        : fallback?.cellType || 'Tidak Tercantum';

    const dieCodenameVal = getField('die_codename')?.value;
    const processAliasVal = getField('process_alias')?.value;
    const processNode =
      typeof dieCodenameVal === 'string' && dieCodenameVal.trim()
        ? dieCodenameVal.trim()
        : typeof processAliasVal === 'string' && processAliasVal.trim()
          ? processAliasVal.trim()
          : fallback?.processNode || '';
    const processAlias =
      typeof processAliasVal === 'string' && processAliasVal.trim()
        ? processAliasVal.trim()
        : undefined;
    const profile = resolveNandDieProfile(processNode, processAlias);

    // Gather all Flash IDs first so extraGeom lookup works reliably
    const fidSet = new Set<string>(fallback?.flashIds || []);
    if (idResult?.device?.identifier) fidSet.add(idResult.device.identifier.toUpperCase());
    for (const rel of partResult?.relations || []) {
      if (rel.kind === 'identifier_for' && rel.target?.identifier) {
        fidSet.add(rel.target.identifier.toUpperCase());
      }
    }
    const flashIds = Array.from(fidSet);
    const extraGeom = this.lookupExtraGeom(flashIds);

    const pkgRaw = getField('package')?.value;
    const basePkgFallback = this.extraBasePkgMap.get(partNumber.toUpperCase());
    const packageType = pickMoreSpecificPackage(
      typeof pkgRaw === 'string' ? pkgRaw : undefined,
      fallback?.packageType && fallback.packageType !== 'Tidak Tercantum'
        ? fallback.packageType
        : basePkgFallback,
    );

    const widthField = getField('device_width') ?? getField('storage_interface');
    const bitWidth =
      formatBusWidth(widthField?.value, widthField?.display) ||
      extraGeom?.bitWidth ||
      fallback?.bitWidth ||
      '';

    const voltageRaw = getField('voltage')?.value ?? getField('component_voltage')?.value;
    const voltage =
      typeof voltageRaw === 'string' && voltageRaw.trim()
        ? voltageRaw.trim()
        : fallback?.voltage || '';

    const dieCount = Number(getField('die_count')?.value ?? fallback?.dieCount ?? 0) || 0;
    const ceCount = Number(getField('ce_count')?.value ?? fallback?.ceCount ?? 0) || 0;
    const planeCount =
      Number(
        getField('plane_count')?.value ??
          profile?.plane_count ??
          extraGeom?.planeCount ??
          fallback?.planeCount ??
          0,
      ) || undefined;
    const rbCount = Number(getField('rb_count')?.value ?? fallback?.rbCount ?? 0) || undefined;
    const channelCount =
      Number(getField('channel_count')?.value ?? fallback?.channelCount ?? 0) || undefined;
    const layerCount =
      Number(getField('layer_count')?.value ?? profile?.layer_count ?? fallback?.layerCount ?? 0) ||
      undefined;

    const dieDensityField = getField('die_density');
    const dieDensityRaw =
      dieDensityField?.display ||
      (typeof dieDensityField?.value === 'number'
        ? formatCapacityFromMbit(dieDensityField.value).raw
        : typeof dieDensityField?.value === 'string'
          ? dieDensityField.value
          : profile?.die_density || '');
    const computedDieDensityGb =
      capParsed.gb && dieCount > 0 ? capParsed.gb / dieCount : undefined;
    const dieDensity =
      formatDieDensityLabel(dieDensityRaw) ||
      (computedDieDensityGb ? formatDieDensityLabel(computedDieDensityGb) : '') ||
      fallback?.dieDensity;

    const genRaw = getField('generation_info')?.value ?? getField('nand_technology')?.value;
    const generation =
      inferNandGeneration({
        explicitGen: genRaw !== undefined && genRaw !== null ? String(genRaw) : undefined,
        profileGen: profile?.generation_info,
        processNode,
        processAlias,
      }) || fallback?.generation;

    const pageSizeField = getField('page_size');
    const pageSizeBytes =
      parsePageSizeBytesFromField(pageSizeField) ??
      profile?.page_size ??
      (extraGeom?.pageKb ? extraGeom.pageKb * 1024 : undefined) ??
      fallback?.pageSizeBytes;
    const pageSizeDisplay =
      pageSizeField?.display ||
      (pageSizeBytes ? `${Math.round(pageSizeBytes / 1024)} KiB` : fallback?.pageSizeDisplay);

    const pagesPerBlockVal = getField('pages_per_block')?.value ?? profile?.pages_per_block;
    const pagesPerBlock =
      pagesPerBlockVal !== undefined && pagesPerBlockVal !== null && String(pagesPerBlockVal).trim()
        ? String(pagesPerBlockVal).trim()
        : extraGeom?.pagesPerBlock
          ? String(extraGeom.pagesPerBlock)
          : fallback?.pagesPerBlock;

    const blocksPerLunVal = getField('blocks_per_lun')?.value;
    const blocksPerLun =
      blocksPerLunVal !== undefined && blocksPerLunVal !== null && String(blocksPerLunVal).trim()
        ? String(blocksPerLunVal).trim()
        : extraGeom?.blocksPerLun
          ? String(extraGeom.blocksPerLun)
          : fallback?.blocksPerLun;

    const blockSizeDisplay =
      formatBlockSizeFromField(getField('block_size'), pageSizeBytes, pagesPerBlock) ||
      fallback?.blockSizeDisplay;

    const spareField = getField('redundant_area_size') ?? getField('spare_area');
    const spareAreaBytes =
      parseSpareAreaBytes(spareField?.display ?? spareField?.value) ??
      parseSpareAreaBytes(profile?.redundant_area_size) ??
      extraGeom?.spare ??
      fallback?.spareAreaBytes;

    const asyncTimingVal = getField('timing_mode_async')?.value;
    const asyncTiming =
      asyncTimingVal !== undefined && asyncTimingVal !== null
        ? String(asyncTimingVal).trim()
        : fallback?.asyncTiming;

    const revisionVal = getField('revision')?.value;
    const revision =
      revisionVal !== undefined && revisionVal !== null
        ? String(revisionVal).trim()
        : fallback?.revision;

    const pkgConfigVal = getField('package_configuration')?.value;
    const packageConfig =
      typeof pkgConfigVal === 'string' && pkgConfigVal.trim()
        ? pkgConfigVal.trim()
        : fallback?.packageConfig;

    const productClassVal = getField('product_class')?.value;
    const productClass =
      typeof productClassVal === 'string' && productClassVal.trim()
        ? productClassVal.trim()
        : fallback?.productClass;

    const eccVal = getField('ecc_level')?.value;
    const eccLevel =
      eccVal !== undefined && eccVal !== null && String(eccVal).trim()
        ? String(eccVal).trim()
        : extraGeom?.ecc || fallback?.eccLevel;

    const speedVal = getField('speed_grade')?.value ?? profile?.speed_grade;
    const speedGrade =
      speedVal !== undefined && speedVal !== null && String(speedVal).trim()
        ? String(speedVal).trim()
        : fallback?.speedGrade;

    const endurance = extraGeom?.endurance ?? fallback?.endurance;

    const edoVal = getField('edo')?.value;
    const edo = typeof edoVal === 'boolean' ? edoVal : fallback?.edo;

    const cacheVal = getField('cache')?.value;
    const cacheProgram = typeof cacheVal === 'boolean' ? cacheVal : fallback?.cacheProgram;

    const interleaveVal = getField('interleave')?.value;
    const interleave = typeof interleaveVal === 'boolean' ? interleaveVal : fallback?.interleave;

    const enterpriseVal = getField('enterprise')?.value;
    const enterprise = typeof enterpriseVal === 'boolean' ? enterpriseVal : fallback?.enterprise;

    const simProgVal = Number(getField('simultaneously_programmed_pages')?.value ?? 0) || undefined;
    const simultaneouslyProgrammedPages = simProgVal ?? fallback?.simultaneouslyProgrammedPages;

    const workingRaw = getField('interface_type')?.value;
    const workingMode =
      typeof workingRaw === 'string' && workingRaw.trim()
        ? normalizeWorkingMode(workingRaw)
        : fallback?.workingMode || 'Standar';

    // Gather all Controllers
    const ctrlSet = new Set<string>(fallback?.controllers || []);
    for (const fieldMap of [partFields, idFields]) {
      const ctrlVal = fieldMap.get('controller')?.value;
      if (Array.isArray(ctrlVal)) {
        for (const c of ctrlVal) {
          const clean = normalizeControllerName(String(c));
          if (clean) ctrlSet.add(clean);
        }
      }
    }

    // Gather linked equivalent Part Numbers
    const linkedSet = new Set<string>(fallback?.linkedPartNumbers || []);
    for (const rel of [...(idResult?.relations || []), ...(partResult?.relations || [])]) {
      if (
        (rel.kind === 'identifier_for' || rel.kind === 'alternate_part') &&
        rel.target?.partNumber
      ) {
        linkedSet.add(rel.target.partNumber);
      }
    }

    const controllers = Array.from(ctrlSet).sort();
    const linkedPartNumbers = Array.from(linkedSet);

    return {
      id: fallback?.id || 0,
      partNumber,
      brandRaw: vendorRaw,
      brand,
      flashType: 'NAND',
      capacityRaw: capParsed.raw,
      capacityGb: capParsed.gb,
      cellType,
      bitWidth,
      processNode,
      ceCount,
      dieCount,
      voltage,
      packageType,
      flashIds,
      workingMode,
      micronPartNumber: fallback?.micronPartNumber || '',
      controllers,
      hotScore: Math.max(
        fallback?.hotScore || 0,
        inferHotScore(partNumber, controllers.length > 0, flashIds.length > 0, cellType !== 'Tidak Tercantum'),
      ),
      sourceUrl: 'https://fm.itxtech.org/',
      scrapedAt: timestamp,
      linkedPartNumbers,
      dieDensity,
      layerCount,
      generation,
      planeCount,
      rbCount,
      channelCount,
      pageSizeBytes,
      pageSizeDisplay,
      blockSizeDisplay,
      pagesPerBlock,
      blocksPerLun,
      spareAreaBytes,
      asyncTiming,
      revision,
      packageConfig,
      productClass,
      eccLevel,
      speedGrade,
      endurance,
      edo,
      cacheProgram,
      interleave,
      enterprise,
      simultaneouslyProgrammedPages,
    };
  }

  private decodeUsingEngine(
    query: string,
    fallback: NandRecord | null,
    timestamp: string,
  ): NandRecord | null {
    const engine = this.ensureEngine();
    const partRes = engine.decodePart({ query, lang: 'en' });
    if (partRes.status !== 'ok' || !partRes.device?.partNumber) {
      return null;
    }

    const firstFid =
      partRes.relations.find((r) => r.kind === 'identifier_for' && r.target?.identifier)?.target
        ?.identifier || fallback?.flashIds[0];

    let idRes: IdentifierDecodeResult | null = null;
    if (firstFid) {
      const decodedId = engine.decodeIdentifier({ query: firstFid, lang: 'en' });
      if (decodedId.status === 'ok') idRes = decodedId;
    }

    return this.buildRecordFromResults({
      partNumber: partRes.device.partNumber,
      partResult: partRes,
      idResult: idRes,
      fallback,
      timestamp,
    });
  }

  private ingestFdbJson(fdb: FdbFileJson, timestamp: string): { total: number; newCount: number } {
    if (fdb.info?.version) {
      this.fdbVersion = String(fdb.info.version);
    }
    if (Array.isArray(fdb.info?.controllers)) {
      this.fdbControllers = fdb.info.controllers;
    }

    const engine = this.ensureEngine();

    // Replace boot seed data cleanly so 100% of catalog originates from FlashMaster FDB
    this.recordsMap.clear();
    this.flashIdIndex.clear();

    const iddb = fdb.iddb || {};

    // Pre-decode all Flash IDs in iddb once (~250ms) so every part inherits FlashID geometry, spare area, ECC, async timing & speed grade
    const decodedIdCache = new Map<string, ParsedIdFieldSummary>();
    for (const fidKey of Object.keys(iddb)) {
      const fidClean = fidKey.trim().toUpperCase();
      if (!fidClean || decodedIdCache.has(fidClean)) continue;
      const idRes = engine.decodeIdentifier({ query: fidClean, lang: 'en' });
      if (idRes.status === 'ok') {
        decodedIdCache.set(fidClean, this.extractParsedIdSummary(idRes));
      }
    }

    const skipKeys = new Set(['schemaVersion', 'info', 'iddb']);
    let total = 0;
    let newCount = 0;

    for (const [vendorKey, vendorVal] of Object.entries(fdb)) {
      if (skipKeys.has(vendorKey) || !vendorVal || typeof vendorVal !== 'object') continue;
      const brand = normalizeBrand(vendorKey);

      for (const [partNumber, rawObj] of Object.entries(vendorVal as Record<string, FdbPartJson>)) {
        if (!partNumber || !rawObj || typeof rawObj !== 'object') continue;
        total += 1;
        const existed = this.recordsMap.has(partNumber.toUpperCase());

        const flashIds = Array.from(
          new Set((rawObj.id || []).map((id) => id.trim().toUpperCase()).filter((id) => id.length >= 4)),
        );
        const primaryFid = flashIds[0];
        const primaryIddb = primaryFid ? iddb[primaryFid] : undefined;
        const idSummary = primaryFid ? decodedIdCache.get(primaryFid) : undefined;
        const extraGeom = this.lookupExtraGeom(flashIds);

        const ctrlSet = new Set<string>();
        for (const c of rawObj.t || []) ctrlSet.add(normalizeControllerName(c));
        for (const c of primaryIddb?.t || []) ctrlSet.add(normalizeControllerName(c));
        const controllers = Array.from(ctrlSet).filter(Boolean).sort();

        const linkedPartNumbers = (primaryIddb?.n || [])
          .map(stripVendorPrefix)
          .filter((pn) => pn && pn.toUpperCase() !== partNumber.toUpperCase());

        const dieCount = typeof rawObj.d === 'number' ? rawObj.d : 0;
        const ceCount = typeof rawObj.e === 'number' ? rawObj.e : 0;
        const rbCount = typeof rawObj.r === 'number' ? rawObj.r : undefined;
        const channelCount = typeof rawObj.n === 'number' ? rawObj.n : undefined;
        const planeCount =
          typeof rawObj.pl === 'number'
            ? rawObj.pl
            : idSummary?.planeCount ?? extraGeom?.planeCount;

        const pageSizeKb = primaryIddb?.s ?? extraGeom?.pageKb;
        const pageSizeBytes =
          idSummary?.pageSizeBytes ?? (pageSizeKb ? Math.round(pageSizeKb * 1024) : undefined);
        const pageSizeDisplay =
          idSummary?.pageSizeDisplay ??
          (pageSizeKb ? `${pageSizeKb} KiB` : undefined);
        const pagesPerBlock =
          idSummary?.pagesPerBlock ??
          (primaryIddb?.p ? String(primaryIddb.p) : extraGeom?.pagesPerBlock ? String(extraGeom.pagesPerBlock) : undefined);
        const blocksPerLun =
          idSummary?.blocksPerLun ??
          (primaryIddb?.b ? String(primaryIddb.b) : extraGeom?.blocksPerLun ? String(extraGeom.blocksPerLun) : undefined);
        const blockSizeDisplay =
          idSummary?.blockSizeDisplay ??
          formatBlockSizeFromField(undefined, pageSizeBytes, pagesPerBlock);

        const explicitCap = (rawObj.sg || '').trim();
        const capParsed = explicitCap
          ? { raw: explicitCap, gb: parseCapacityToGb(explicitCap) }
          : formatCapacityFromGeometry(
              pageSizeKb,
              primaryIddb?.p ?? extraGeom?.pagesPerBlock,
              primaryIddb?.b ?? extraGeom?.blocksPerLun,
              dieCount || 1,
            );

        const cellType = normalizeCellType(rawObj.c);
        const processNode = (rawObj.l || '').trim() || idSummary?.processNode || '';
        const profile = resolveNandDieProfile(processNode, idSummary?.processAlias);
        const voltage = (rawObj.vol || '').trim();
        const packageType = pickMoreSpecificPackage(
          rawObj.pkg,
          this.extraBasePkgMap.get(partNumber.toUpperCase()),
        );
        const workingMode = normalizeWorkingMode(rawObj.m);

        const spareAreaBytes =
          idSummary?.spareAreaBytes ??
          parseSpareAreaBytes(profile?.redundant_area_size) ??
          extraGeom?.spare;

        const dieDensity =
          idSummary?.dieDensity ||
          (profile?.die_density ? formatDieDensityLabel(profile.die_density) : '') ||
          (capParsed.gb && dieCount > 0 ? formatDieDensityLabel(capParsed.gb / dieCount) : '') ||
          undefined;

        const generation = inferNandGeneration({
          explicitGen: idSummary?.generation,
          profileGen: profile?.generation_info,
          processNode,
          processAlias: idSummary?.processAlias,
        });

        const existing = this.recordsMap.get(partNumber.toUpperCase());
        const hotScore = Math.max(
          existing?.hotScore || 0,
          inferHotScore(
            partNumber,
            controllers.length > 0,
            flashIds.length > 0,
            cellType !== 'Tidak Tercantum',
          ),
        );

        const rec: NandRecord = {
          id: existing?.id || total,
          partNumber,
          brandRaw: vendorKey,
          brand,
          flashType: 'NAND',
          capacityRaw: capParsed.raw || existing?.capacityRaw || '',
          capacityGb: capParsed.gb ?? existing?.capacityGb ?? null,
          cellType: cellType !== 'Tidak Tercantum' ? cellType : existing?.cellType || 'Tidak Tercantum',
          bitWidth: idSummary?.bitWidth || extraGeom?.bitWidth || existing?.bitWidth || '',
          processNode: processNode || existing?.processNode || '',
          ceCount: ceCount || existing?.ceCount || 0,
          dieCount: dieCount || existing?.dieCount || 0,
          voltage: voltage || existing?.voltage || '',
          packageType:
            packageType !== 'Tidak Tercantum' ? packageType : existing?.packageType || 'Tidak Tercantum',
          flashIds,
          workingMode: workingMode !== 'Standar' ? workingMode : existing?.workingMode || 'Standar',
          micronPartNumber: existing?.micronPartNumber || '',
          controllers,
          hotScore,
          sourceUrl: 'https://fm.itxtech.org/',
          scrapedAt: timestamp,
          linkedPartNumbers,
          planeCount: planeCount ?? existing?.planeCount,
          rbCount: rbCount ?? existing?.rbCount,
          channelCount: channelCount ?? existing?.channelCount,
          pageSizeBytes: pageSizeBytes ?? existing?.pageSizeBytes,
          pageSizeDisplay: pageSizeDisplay ?? existing?.pageSizeDisplay,
          blockSizeDisplay: blockSizeDisplay ?? existing?.blockSizeDisplay,
          pagesPerBlock: pagesPerBlock ?? existing?.pagesPerBlock,
          blocksPerLun: blocksPerLun ?? existing?.blocksPerLun,
          dieDensity: dieDensity || existing?.dieDensity,
          layerCount: idSummary?.layerCount ?? profile?.layer_count ?? existing?.layerCount,
          generation: generation || existing?.generation,
          spareAreaBytes: spareAreaBytes ?? existing?.spareAreaBytes,
          asyncTiming: idSummary?.asyncTiming || existing?.asyncTiming,
          revision: idSummary?.revision || existing?.revision,
          packageConfig: existing?.packageConfig,
          productClass: existing?.productClass,
          eccLevel: idSummary?.eccLevel || extraGeom?.ecc || existing?.eccLevel,
          speedGrade: idSummary?.speedGrade || profile?.speed_grade || existing?.speedGrade,
          endurance: extraGeom?.endurance ?? existing?.endurance,
          edo: idSummary?.edo ?? existing?.edo,
          cacheProgram: idSummary?.cacheProgram ?? existing?.cacheProgram,
          interleave: idSummary?.interleave ?? existing?.interleave,
          enterprise: idSummary?.enterprise ?? existing?.enterprise,
          simultaneouslyProgrammedPages:
            idSummary?.simultaneouslyProgrammedPages ?? existing?.simultaneouslyProgrammedPages,
        };

        this.upsertRecord(rec);
        if (!existed) newCount += 1;
      }
    }

    // Enrich all FDB parts via fdnext-core decodePart + nandDieProfileTable + fdfdb extra tables
    const allSorted = Array.from(this.recordsMap.values()).sort((a, b) => b.hotScore - a.hotScore);

    for (const item of allSorted) {
      const partRes = engine.decodePart({ query: item.partNumber, lang: 'en' });
      if (partRes.status !== 'ok') continue;

      const partFields = extractFieldMap(partRes.blocks);
      const densityField = partFields.get('density') ?? partFields.get('storage_density');
      const cellVal = partFields.get('cell_level')?.value;
      const pkgVal = partFields.get('package')?.value;
      const dieCodenameVal = partFields.get('die_codename')?.value;
      const processAliasVal = partFields.get('process_alias')?.value;
      const layerVal = partFields.get('layer_count')?.value;
      const dieVal = partFields.get('die_count')?.value;
      const ceVal = partFields.get('ce_count')?.value;
      const planeVal = partFields.get('plane_count')?.value;
      const voltageVal = partFields.get('voltage')?.value ?? partFields.get('component_voltage')?.value;
      const widthField = partFields.get('device_width') ?? partFields.get('storage_interface');
      const dieDensityField = partFields.get('die_density');
      const genVal = partFields.get('generation_info')?.value ?? partFields.get('nand_technology')?.value;
      const speedVal = partFields.get('speed_grade')?.value;
      const eccVal = partFields.get('ecc_level')?.value;
      const pkgConfigVal = partFields.get('package_configuration')?.value;
      const prodClassVal = partFields.get('product_class')?.value;
      const enterpriseVal = partFields.get('enterprise')?.value;
      const pageSizeField = partFields.get('page_size');
      const spareField = partFields.get('redundant_area_size');
      const ppbVal = partFields.get('pages_per_block')?.value;
      const blockSizeField = partFields.get('block_size');

      // Also check any relation identifier if item still lacks geometry
      let relIdSummary: ParsedIdFieldSummary | undefined;
      if (!item.pageSizeDisplay || !item.spareAreaBytes) {
        const relFid = partRes.relations.find(
          (r) => r.kind === 'identifier_for' && r.target?.identifier,
        )?.target?.identifier;
        if (relFid) {
          const cleanRelFid = relFid.toUpperCase();
          relIdSummary = decodedIdCache.get(cleanRelFid);
          if (!relIdSummary) {
            const idRes = engine.decodeIdentifier({ query: cleanRelFid, lang: 'en' });
            if (idRes.status === 'ok') {
              relIdSummary = this.extractParsedIdSummary(idRes);
              decodedIdCache.set(cleanRelFid, relIdSummary);
            }
          }
        }
      }

      const capParsed = densityField
        ? formatCapacityFromMbit(densityField.value, densityField.display)
        : { raw: item.capacityRaw, gb: item.capacityGb };
      const nextCell =
        typeof cellVal === 'string' && cellVal.trim()
          ? normalizeCellType(cellVal)
          : item.cellType;
      const nextPkg = pickMoreSpecificPackage(
        typeof pkgVal === 'string' ? pkgVal : undefined,
        item.packageType,
      );

      const nextProcess =
        typeof dieCodenameVal === 'string' && dieCodenameVal.trim()
          ? dieCodenameVal.trim()
          : item.processNode ||
            (typeof processAliasVal === 'string' && processAliasVal.trim()
              ? processAliasVal.trim()
              : '');
      const nextAlias =
        typeof processAliasVal === 'string' && processAliasVal.trim()
          ? processAliasVal.trim()
          : undefined;
      const profile = resolveNandDieProfile(nextProcess, nextAlias);

      const nextDieCount = Number(dieVal) || item.dieCount;
      const nextCapGb = capParsed.gb ?? item.capacityGb;

      const dieDensityRaw =
        dieDensityField?.display ||
        (typeof dieDensityField?.value === 'number'
          ? formatCapacityFromMbit(dieDensityField.value).raw
          : typeof dieDensityField?.value === 'string'
            ? dieDensityField.value
            : profile?.die_density || '');
      const nextDieDensity =
        formatDieDensityLabel(dieDensityRaw) ||
        relIdSummary?.dieDensity ||
        item.dieDensity ||
        (nextCapGb && nextDieCount > 0 ? formatDieDensityLabel(nextCapGb / nextDieCount) : '') ||
        undefined;

      const nextGeneration =
        inferNandGeneration({
          explicitGen: genVal !== undefined && genVal !== null ? String(genVal) : undefined,
          profileGen: profile?.generation_info,
          processNode: nextProcess,
          processAlias: nextAlias,
        }) ||
        relIdSummary?.generation ||
        item.generation;

      const nextPageBytes =
        parsePageSizeBytesFromField(pageSizeField) ??
        relIdSummary?.pageSizeBytes ??
        item.pageSizeBytes;
      const nextPageDisplay =
        pageSizeField?.display ||
        relIdSummary?.pageSizeDisplay ||
        item.pageSizeDisplay;
      const nextPagesPerBlock =
        (ppbVal !== undefined && ppbVal !== null && String(ppbVal).trim()
          ? String(ppbVal).trim()
          : undefined) ||
        relIdSummary?.pagesPerBlock ||
        item.pagesPerBlock;
      const nextBlockSizeDisplay =
        formatBlockSizeFromField(blockSizeField, nextPageBytes, nextPagesPerBlock) ||
        relIdSummary?.blockSizeDisplay ||
        item.blockSizeDisplay;
      const nextSpareAreaBytes =
        parseSpareAreaBytes(spareField?.display ?? spareField?.value) ??
        parseSpareAreaBytes(profile?.redundant_area_size) ??
        relIdSummary?.spareAreaBytes ??
        item.spareAreaBytes;

      this.upsertRecord({
        ...item,
        capacityRaw: capParsed.raw || item.capacityRaw,
        capacityGb: nextCapGb,
        cellType: nextCell !== 'Tidak Tercantum' ? nextCell : item.cellType,
        packageType: nextPkg !== 'Tidak Tercantum' ? nextPkg : item.packageType,
        processNode: nextProcess,
        layerCount: Number(layerVal) || profile?.layer_count || relIdSummary?.layerCount || item.layerCount,
        dieCount: nextDieCount,
        ceCount: Number(ceVal) || item.ceCount,
        planeCount: Number(planeVal) || profile?.plane_count || relIdSummary?.planeCount || item.planeCount,
        voltage:
          typeof voltageVal === 'string' && voltageVal.trim()
            ? voltageVal.trim()
            : item.voltage,
        bitWidth:
          formatBusWidth(widthField?.value, widthField?.display) ||
          relIdSummary?.bitWidth ||
          item.bitWidth,
        dieDensity: nextDieDensity,
        generation: nextGeneration,
        pageSizeBytes: nextPageBytes,
        pageSizeDisplay: nextPageDisplay,
        pagesPerBlock: nextPagesPerBlock,
        blocksPerLun: relIdSummary?.blocksPerLun || item.blocksPerLun,
        blockSizeDisplay: nextBlockSizeDisplay,
        spareAreaBytes: nextSpareAreaBytes,
        asyncTiming: relIdSummary?.asyncTiming || item.asyncTiming,
        revision: relIdSummary?.revision || item.revision,
        eccLevel:
          (eccVal !== undefined && eccVal !== null && String(eccVal).trim()
            ? String(eccVal).trim()
            : undefined) ||
          relIdSummary?.eccLevel ||
          item.eccLevel,
        speedGrade:
          (speedVal !== undefined && speedVal !== null && String(speedVal).trim()
            ? String(speedVal).trim()
            : undefined) ||
          profile?.speed_grade ||
          relIdSummary?.speedGrade ||
          item.speedGrade,
        packageConfig:
          typeof pkgConfigVal === 'string' && pkgConfigVal.trim()
            ? pkgConfigVal.trim()
            : item.packageConfig,
        productClass:
          typeof prodClassVal === 'string' && prodClassVal.trim()
            ? prodClassVal.trim()
            : item.productClass,
        enterprise:
          typeof enterpriseVal === 'boolean'
            ? enterpriseVal
            : relIdSummary?.enterprise ?? item.enterprise,
        edo: relIdSummary?.edo ?? item.edo,
        cacheProgram: relIdSummary?.cacheProgram ?? item.cacheProgram,
        interleave: relIdSummary?.interleave ?? item.interleave,
        simultaneouslyProgrammedPages:
          relIdSummary?.simultaneouslyProgrammedPages ?? item.simultaneouslyProgrammedPages,
      });
    }

    return { total, newCount };
  }

  public async runScrapeBatch(opts?: {
    mode?: 'auto' | 'manual';
    batchSize?: number;
  }): Promise<{ log: ScrapeLogEntry; status: ScraperStatus }> {
    const mode = opts?.mode || 'manual';

    if (this.isScraping) {
      return {
        log: {
          id: `busy-${Date.now()}`,
          timestamp: new Date().toISOString(),
          mode,
          target: 'FlashMaster (iTXTech/fdfdb)',
          status: 'partial',
          recordsFetched: 0,
          newRecords: 0,
          latencyMs: 0,
          message: 'Sinkronisasi FlashMaster sedang berjalan.',
        },
        status: this.getStatus(),
      };
    }

    this.isScraping = true;
    const startedAt = Date.now();
    const prevSize = this.recordsMap.size;

    try {
      const fdbUrl = buildAllowedFdbUrl();
      const [res] = await Promise.all([
        fetch(fdbUrl.toString(), {
          method: 'GET',
          signal: AbortSignal.timeout(12000),
          headers: {
            'User-Agent': USER_AGENT,
            Accept: 'application/json',
          },
        }),
        this.loadExtraGeomCacheIfNeeded(),
      ]);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} dari FlashMaster FDB`);
      }

      const fdbJson = (await res.json()) as FdbFileJson;
      const nowIso = new Date().toISOString();
      const { total, newCount } = this.ingestFdbJson(fdbJson, nowIso);
      const latencyMs = Date.now() - startedAt;

      this.totalScrapes += 1;
      this.lastScrapeAt = nowIso;
      this.lastLatencyMs = latencyMs;
      if (this.autoEnabled) {
        this.nextScrapeAt = new Date(Date.now() + this.intervalSec * 1000).toISOString();
      }

      const log: ScrapeLogEntry = {
        id: `fdb-${Date.now()}`,
        timestamp: nowIso,
        mode,
        target: `FlashMaster FDB v${this.fdbVersion}`,
        status: 'ok',
        recordsFetched: total,
        newRecords: newCount,
        latencyMs,
        message: `Sinkronisasi ${total} part NAND dari FlashMaster FDB v${this.fdbVersion}.`,
      };

      this.addLog(log);
      this.isScraping = false;

      if (mode === 'manual' || this.recordsMap.size !== prevSize) {
        this.emit('update', {
          type: 'sync',
          log,
          status: this.getStatus(),
          records: this.getAllRecords(),
        });
      }

      return { log, status: this.getStatus() };
    } catch (error) {
      const latencyMs = Date.now() - startedAt;
      const errMessage = error instanceof Error ? error.message : 'Gagal sinkronisasi FlashMaster';
      this.isScraping = false;
      this.lastLatencyMs = latencyMs;

      const log: ScrapeLogEntry = {
        id: `err-${Date.now()}`,
        timestamp: new Date().toISOString(),
        mode,
        target: 'FlashMaster FDB',
        status: 'error',
        recordsFetched: 0,
        newRecords: 0,
        latencyMs,
        message: `Gangguan sinkronisasi FlashMaster: ${errMessage}`,
      };
      this.addLog(log);
      return { log, status: this.getStatus() };
    }
  }

  public async queryLivePartNumber(rawQuery: string): Promise<{
    sanitized: string | null;
    record: NandRecord | null;
    fromLiveScrape: boolean;
    latencyMs: number;
    error?: string;
  }> {
    const trimmed = rawQuery.trim();
    const fidNormalized = normalizeFlashIdInput(trimmed);
    const pnSanitized = sanitizePartNumberQuery(trimmed);

    if (!fidNormalized && !pnSanitized) {
      return {
        sanitized: null,
        record: null,
        fromLiveScrape: false,
        latencyMs: 0,
        error: 'Format Part Number atau Flash ID tidak valid.',
      };
    }

    const startedAt = Date.now();
    const engine = this.ensureEngine();
    await this.loadExtraGeomCacheIfNeeded();
    const nowIso = new Date().toISOString();

    // 1. Check if input is a Hex Flash ID (e.g. "89D3AC32C600" or "89 D3 AC 32 C6 00")
    if (fidNormalized) {
      const idRes = engine.decodeIdentifier({ query: fidNormalized, lang: 'en' });
      const matchingExisting = this.flashIdIndex.get(fidNormalized) || [];
      const fallback = matchingExisting[0] || null;

      if (idRes.status === 'ok') {
        const linkedFromId = idRes.relations
          .filter((r) => r.kind === 'identifier_for' && r.target?.partNumber)
          .map((r) => r.target!.partNumber as string);

        const primaryPn =
          linkedFromId.find((pn) => pn.startsWith('PF29F')) ||
          linkedFromId[0] ||
          fallback?.partNumber ||
          fidNormalized;

        const matchingPrimary =
          this.recordsMap.get(primaryPn.toUpperCase()) || fallback;

        const partRes =
          primaryPn !== fidNormalized
            ? engine.decodePart({ query: primaryPn, lang: 'en' })
            : null;

        const record = this.buildRecordFromResults({
          partNumber: primaryPn,
          partResult: partRes?.status === 'ok' ? partRes : null,
          idResult: idRes,
          fallback: matchingPrimary,
          timestamp: nowIso,
        });

        if (record) {
          this.upsertRecord(record);
          const stored = this.recordsMap.get(record.partNumber.toUpperCase()) || record;
          return {
            sanitized: fidNormalized,
            record: stored,
            fromLiveScrape: true,
            latencyMs: Date.now() - startedAt,
          };
        }
      }

      if (fallback) {
        return {
          sanitized: fidNormalized,
          record: fallback,
          fromLiveScrape: false,
          latencyMs: Date.now() - startedAt,
        };
      }
    }

    // 2. Check Part Number directly in recordsMap + fdnext-core decodePart
    if (pnSanitized) {
      const existing = this.recordsMap.get(pnSanitized.toUpperCase()) || null;
      const decoded = this.decodeUsingEngine(pnSanitized, existing, nowIso);
      if (decoded) {
        this.upsertRecord(decoded);
        const stored = this.recordsMap.get(decoded.partNumber.toUpperCase()) || decoded;
        return {
          sanitized: pnSanitized,
          record: stored,
          fromLiveScrape: true,
          latencyMs: Date.now() - startedAt,
        };
      }

      if (existing) {
        return {
          sanitized: pnSanitized,
          record: existing,
          fromLiveScrape: false,
          latencyMs: Date.now() - startedAt,
        };
      }

      // 3. Fuzzy / Micron FBGA marking search via FlashMaster searchParts
      const searchRes = engine.searchParts({ query: pnSanitized, limit: 5 });
      const firstHit = searchRes.items[0]?.device?.partNumber;
      if (firstHit) {
        const hitExisting = this.recordsMap.get(firstHit.toUpperCase()) || null;
        const hitDecoded = this.decodeUsingEngine(firstHit, hitExisting, nowIso);
        if (hitDecoded) {
          this.upsertRecord(hitDecoded);
          return {
            sanitized: pnSanitized,
            record: this.recordsMap.get(hitDecoded.partNumber.toUpperCase()) || hitDecoded,
            fromLiveScrape: true,
            latencyMs: Date.now() - startedAt,
          };
        }
      }
    }

    return {
      sanitized: pnSanitized || fidNormalized,
      record: null,
      fromLiveScrape: false,
      latencyMs: Date.now() - startedAt,
      error: `Chip "${trimmed}" tidak ditemukan di database FlashMaster.`,
    };
  }
}
