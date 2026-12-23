export interface RawFlashData {
  id?: number;
  partNumber?: string;
  brand?: string;
  flashType?: string;
  flashCapacity?: string;
  flashUnit?: string;
  flashBitWeigh?: string;
  flashProcess?: string;
  generation?: number;
  flashCs?: number;
  flashDie?: number;
  voltage?: string;
  packageType?: string;
  flashId?: string;
  flashRb?: string;
  workingType?: string;
  micronPartnumber?: string;
  nandController?: string[];
  flashController?: string;
}

export interface NandRecord {
  id: number;
  partNumber: string;
  brandRaw: string;
  brand: string;
  flashType: string;
  capacityRaw: string;
  capacityGb: number | null;
  cellType: string;
  bitWidth: string;
  processNode: string;
  ceCount: number;
  dieCount: number;
  voltage: string;
  packageType: string;
  flashIds: string[];
  workingMode: string;
  micronPartNumber: string;
  controllers: string[];
  hotScore: number;
  sourceUrl: string;
  scrapedAt: string;
  linkedPartNumbers?: string[];
  dieDensity?: string;
  layerCount?: number;
  generation?: string;
  planeCount?: number;
  rbCount?: number;
  channelCount?: number;
  pageSizeBytes?: number;
  pageSizeDisplay?: string;
  blockSizeDisplay?: string;
  pagesPerBlock?: string;
  blocksPerLun?: string;
  spareAreaBytes?: number;
  asyncTiming?: string;
  revision?: string;
  packageConfig?: string;
  productClass?: string;
  eccLevel?: string;
  speedGrade?: string;
  endurance?: number;
  edo?: boolean;
  cacheProgram?: boolean;
  interleave?: boolean;
  enterprise?: boolean;
  simultaneouslyProgrammedPages?: number;
}

export interface ScrapeLogEntry {
  id: string;
  timestamp: string;
  mode: 'auto' | 'manual' | 'query';
  target: string;
  status: 'ok' | 'error' | 'partial';
  recordsFetched: number;
  newRecords: number;
  latencyMs: number;
  message: string;
}

export interface ScraperStatus {
  autoEnabled: boolean;
  intervalSec: number;
  isScraping: boolean;
  totalScrapes: number;
  lastScrapeAt: string | null;
  nextScrapeAt: string | null;
  lastLatencyMs: number | null;
  totalRecords: number;
  liveCatalogQueueSize: number;
  sourceOrigin: string;
}

export interface NandFilterState {
  query: string;
  brand: string;
  cellType: string;
  packageType: string;
  controller: string;
}

export interface BreakdownItem {
  label: string;
  count: number;
  percentage: number;
}

export interface DashboardAnalytics {
  totalParts: number;
  uniqueBrands: number;
  uniqueControllers: number;
  withNandIdCount: number;
  avgDieCount: number;
  maxCapacityGb: number;
  hotPartsCount: number;
  brandBreakdown: BreakdownItem[];
  cellTypeBreakdown: BreakdownItem[];
  capacityBuckets: BreakdownItem[];
  topControllers: BreakdownItem[];
  packageBreakdown: BreakdownItem[];
}

export function sanitizePartNumberQuery(input: string): string | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.replace(/[\uFEFF\u200B\r\n\t]/g, '').trim();
  if (!cleaned || cleaned.length > 64) return null;
  if (cleaned.includes('..') || cleaned.startsWith('.')) return null;
  if (!/^[A-Za-z0-9_.-]+$/.test(cleaned)) return null;
  return cleaned;
}

export function normalizeFlashIdInput(input: string): string | null {
  if (typeof input !== 'string') return null;
  const stripped = input
    .replace(/0x/gi, '')
    .replace(/[\s,:-]+/g, '')
    .toUpperCase();
  if (!stripped || stripped.length < 4 || stripped.length > 16 || stripped.length % 2 !== 0) {
    return null;
  }
  return /^[0-9A-F]+$/.test(stripped) ? stripped : null;
}

export function normalizeBrand(raw: string | undefined | null): string {
  const value = (raw || '').trim();
  if (!value) return 'Lainnya';
  const lower = value.toLowerCase();

  if (lower.includes('intel') || lower.includes('英特尔')) return 'Intel';
  if (lower.includes('toshiba') || lower.includes('东芝') || lower.includes('kioxia') || lower.includes('铠侠')) {
    return 'Toshiba / Kioxia';
  }
  if (lower.includes('samsung') || lower.includes('三星')) return 'Samsung';
  if (lower.includes('hynix') || lower.includes('海力士')) return 'SK Hynix';
  if (lower.includes('micron') || lower.includes('镁光')) return 'Micron';
  if (lower.includes('spectek')) return 'SpecTek';
  if (lower.includes('sandisk') || lower === 'sndk' || lower.includes('闪迪')) return 'SanDisk';
  if (lower.includes('ymtc') || lower.includes('长江')) return 'YMTC';
  if (lower.includes('macronix') || lower.includes('mxic') || lower.includes('旺宏')) return 'Macronix';
  if (lower.includes('winbond') || lower.includes('华邦')) return 'Winbond';
  if (lower === 'phison' || lower.includes('群联')) return 'Phison';
  if (lower === 'st' || lower.includes('stmicro')) return 'STMicro';
  if (lower.includes('spansion')) return 'Spansion';
  if (lower.includes('powerchip')) return 'Powerchip';
  if (lower.includes('fidelix')) return 'Fidelix';
  if (lower.includes('gigadevice')) return 'GigaDevice';
  if (lower === 'ato') return 'ATO';
  if (lower === 'pfc') return 'PFC';
  if (lower.includes('infineon')) return 'Infineon';
  if (lower.includes('renesas')) return 'Renesas';
  if (lower.includes('memoright')) return 'Memoright';
  if (lower === 'smic') return 'SMIC';

  const slashSplit = value.split('/')[0]?.trim();
  return slashSplit || value;
}

export function parseCapacityToGb(raw: string | undefined | null): number | null {
  const value = (raw || '').trim();
  if (!value) return null;
  const match = value.match(/^(\d+(?:\.\d+)?)\s*(TB|GB|MB|Gb|Mb)$/i);
  if (!match) return null;

  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num) || num <= 0) return null;

  const unit = match[2];
  if (unit === 'TB' || unit === 'tb') return num * 1024;
  if (unit === 'GB' || unit === 'gb') return num;
  if (unit === 'Gb') return Number((num / 8).toFixed(2));
  if (unit === 'MB' || unit === 'mb') return Number((num / 1024).toFixed(4));
  if (unit === 'Mb') return Number((num / 8192).toFixed(4));
  return null;
}

export function normalizeCellType(raw: string | undefined | null): string {
  const value = (raw || '').trim().toUpperCase();
  if (!value) return 'Tidak Tercantum';
  if (value.includes('3D') && value.includes('TLC')) return '3D TLC';
  if (value.includes('3D') && value.includes('MLC')) return '3D MLC';
  if (value.includes('3D') && value.includes('QLC')) return '3D QLC';
  if (value.includes('QLC')) return 'QLC';
  if (value.includes('TLC')) return 'TLC';
  if (value.includes('MLC')) return 'MLC';
  if (value.includes('SLC')) return 'SLC';
  return value;
}

const CELL_TYPE_ORDER: Record<string, number> = {
  SLC: 1,
  MLC: 2,
  '3D MLC': 3,
  TLC: 4,
  '3D TLC': 5,
  QLC: 6,
  '3D QLC': 7,
  'Tidak Tercantum': 99,
};

export function sortCellTypes(cells: string[]): string[] {
  return [...cells].sort((a, b) => {
    const orderA = CELL_TYPE_ORDER[a] ?? 50;
    const orderB = CELL_TYPE_ORDER[b] ?? 50;
    if (orderA !== orderB) return orderA - orderB;
    return a.localeCompare(b);
  });
}

export function extractPackageCategories(rawPackage: string | undefined | null): string[] {
  const value = (rawPackage || '').trim();
  if (!value || value === 'Tidak Tercantum') return [];
  const upper = value.toUpperCase();
  const found = new Set<string>();

  if (/\bWAFER\b/.test(upper)) {
    found.add('Wafer');
  }

  let matchedTsopCount = false;
  const tsopNumRegex = /\bTSOP(?:-[IV]+)?-?(\d{2,3}(?:\s*\/\s*\d{2,3})*)(?!\.\d|\s*[x×]|\s*mm)\b/g;
  let tsopMatch: RegExpExecArray | null;
  while ((tsopMatch = tsopNumRegex.exec(upper)) !== null) {
    matchedTsopCount = true;
    for (const part of tsopMatch[1].split('/')) {
      const clean = part.trim();
      if (clean) found.add(`TSOP-${clean}`);
    }
  }
  if (!matchedTsopCount && /\bTSOP\b/.test(upper)) {
    found.add('TSOP');
  }

  let matchedBgaCount = false;
  const bgaNumRegex = /\b(?:[A-Z]{1,4}-)?(?:[A-Z]{0,3}BGA)[- ]?(\d{2,4}(?:\s*\/\s*\d{2,4})*)(?!\.\d|\s*[x×]|\s*mm)\b/g;
  let bgaMatch: RegExpExecArray | null;
  while ((bgaMatch = bgaNumRegex.exec(upper)) !== null) {
    matchedBgaCount = true;
    for (const part of bgaMatch[1].split('/')) {
      const clean = part.trim();
      if (clean) found.add(`BGA-${clean}`);
    }
  }
  const ballBgaRegex = /\b(\d{2,4})-BALL\s+(?:[A-Z-]*BGA)\b/g;
  let ballMatch: RegExpExecArray | null;
  while ((ballMatch = ballBgaRegex.exec(upper)) !== null) {
    matchedBgaCount = true;
    found.add(`BGA-${ballMatch[1]}`);
  }
  if (!matchedBgaCount && /\b(?:[A-Z-]*BGA)\b/.test(upper)) {
    found.add('BGA');
  }

  let matchedLgaCount = false;
  const lgaNumRegex = /\b(?:[XUVLTW]?LGA)[- ]?(\d{2,4}(?:\s*\/\s*\d{2,4})*)(?!\.\d|\s*[x×]|\s*mm)\b/g;
  let lgaMatch: RegExpExecArray | null;
  while ((lgaMatch = lgaNumRegex.exec(upper)) !== null) {
    matchedLgaCount = true;
    for (const part of lgaMatch[1].split('/')) {
      const clean = part.trim();
      if (clean) found.add(`LGA-${clean}`);
    }
  }
  if (!matchedLgaCount && /\b(?:[XUVLTW]?LGA)\b/.test(upper)) {
    found.add('LGA');
  }

  if (found.size === 0) {
    found.add(value);
  }

  return Array.from(found);
}

export function classifyPackageCategory(rawPackage: string | undefined | null): string {
  const categories = extractPackageCategories(rawPackage);
  return categories[0] || 'Tidak Tercantum';
}

function getPackageSortKey(pkg: string): { group: number; num: number; label: string } {
  if (pkg === 'BGA') return { group: 1, num: 0, label: pkg };
  const bgaMatch = pkg.match(/^BGA-(\d+)$/);
  if (bgaMatch) return { group: 1, num: Number(bgaMatch[1]), label: pkg };

  if (pkg === 'LGA') return { group: 2, num: 0, label: pkg };
  const lgaMatch = pkg.match(/^LGA-(\d+)$/);
  if (lgaMatch) return { group: 2, num: Number(lgaMatch[1]), label: pkg };

  if (pkg === 'TSOP') return { group: 3, num: 0, label: pkg };
  const tsopMatch = pkg.match(/^TSOP-(\d+)$/);
  if (tsopMatch) return { group: 3, num: Number(tsopMatch[1]), label: pkg };

  if (pkg === 'Wafer') return { group: 4, num: 0, label: pkg };
  return { group: 5, num: 0, label: pkg };
}

export function sortPackageCategories(packages: string[]): string[] {
  return [...packages].sort((a, b) => {
    const ka = getPackageSortKey(a);
    const kb = getPackageSortKey(b);
    if (ka.group !== kb.group) return ka.group - kb.group;
    if (ka.num !== kb.num) return ka.num - kb.num;
    return ka.label.localeCompare(kb.label);
  });
}

export function normalizeWorkingMode(raw: string | undefined | null): string {
  const value = (raw || '').trim();
  if (!value) return 'Standar';
  if (value.includes('同步') || value.toLowerCase().includes('sync')) return 'Sync';
  if (value.includes('异步') || value.toLowerCase().includes('async')) return 'Async';
  if (value.toLowerCase().includes('toggle')) return 'Toggle';
  return value;
}

export function parseSpareAreaBytes(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0 && raw < 32768) {
    return Math.round(raw);
  }
  if (typeof raw === 'string') {
    const match = raw.trim().match(/^(\d+(?:\.\d+)?)\s*(?:B|bytes?)?$/i);
    if (match) {
      const parsed = Math.round(Number(match[1]));
      if (Number.isFinite(parsed) && parsed > 0 && parsed < 32768) {
        return parsed;
      }
    }
  }
  return undefined;
}

export function formatBusWidth(raw: unknown, display?: string): string {
  if (typeof display === 'string' && /^x\d+$/i.test(display.trim())) {
    return display.trim().toLowerCase();
  }
  if (typeof raw === 'number' && (raw === 8 || raw === 16 || raw === 32)) {
    return `x${raw}`;
  }
  if (typeof raw === 'string') {
    const clean = raw.trim();
    if (/^(8|16|32)$/.test(clean)) return `x${clean}`;
    if (/^x(8|16|32)$/i.test(clean)) return clean.toLowerCase();
    if (clean) return clean;
  }
  return '';
}

export function formatDieDensityLabel(rawOrGb: string | number | undefined | null): string {
  if (rawOrGb === undefined || rawOrGb === null) return '';
  let gbit: number | null = null;

  if (typeof rawOrGb === 'number') {
    if (!Number.isFinite(rawOrGb) || rawOrGb <= 0) return '';
    // Input in GB
    gbit = rawOrGb * 8;
  } else {
    const clean = String(rawOrGb).trim();
    if (!clean) return '';
    const match = clean.match(/^(\d+(?:\.\d+)?)\s*(Tb|Gb|Mb|TB|GB|MB)$/i);
    if (!match) return clean;
    const num = Number.parseFloat(match[1]);
    const unit = match[2];
    if (!Number.isFinite(num) || num <= 0) return clean;
    if (unit === 'Tb') gbit = num * 1024;
    else if (unit === 'Gb') gbit = num;
    else if (unit === 'Mb') gbit = num / 1024;
    else if (unit === 'TB') gbit = num * 1024 * 8;
    else if (unit === 'GB') gbit = num * 8;
    else if (unit === 'MB') gbit = (num / 1024) * 8;
  }

  if (!gbit || gbit <= 0) return '';
  const gb = gbit / 8;

  if (gbit >= 1024) {
    const tbVal = Number((gbit / 1024).toFixed(2));
    const gbVal = Number(gb.toFixed(2));
    return `${tbVal} Tb (${gbVal} GB)`;
  }
  if (gbit >= 1) {
    const gbitVal = Number(gbit.toFixed(2));
    if (gb >= 1) {
      return `${gbitVal} Gb (${Number(gb.toFixed(2))} GB)`;
    }
    return `${gbitVal} Gb (${Math.round(gb * 1024)} MB)`;
  }
  return `${Math.round(gbit * 1024)} Mb`;
}

const KNOWN_GENERATION_PREFIX_RULES: Array<[RegExp, string]> = [
  [/^(?:N18|N28|N38|N39|L04|L06|B05|B0K|B16|B17|B27)/i, 'FG'],
  [/^(?:N48|N4P|B36|B37|B47|B57|B58|B68|B78)/i, 'RG'],
  [/^(?:SSV)(\d+[A-Z]?)$/i, 'V-NAND V$1'],
  [/^(?:HYV)(\d+[A-Z]?)$/i, '3DV$1'],
  [/^(?:BICS)(\d+[A-Z]?)$/i, 'BiCS$1'],
  [/^(?:TSB|SNK|SS\d|HY\d|L[6-9]\d|M[6-9]\d|B[6-9]\d|\d{2,3}nm)/i, '2D Planar'],
];

export function inferNandGeneration(opts: {
  explicitGen?: string | null;
  profileGen?: string | null;
  processNode?: string | null;
  processAlias?: string | null;
}): string | undefined {
  const explicit = (opts.explicitGen || '').trim();
  if (explicit) return explicit;
  const prof = (opts.profileGen || '').trim();
  if (prof) return prof;

  for (const candidate of [opts.processAlias, opts.processNode]) {
    const clean = (candidate || '').trim();
    if (!clean) continue;
    for (const [pattern, replacement] of KNOWN_GENERATION_PREFIX_RULES) {
      const match = clean.match(pattern);
      if (match) {
        return replacement.includes('$1') ? clean.replace(pattern, replacement) : replacement;
      }
    }
  }
  return undefined;
}

export interface NandDensityMetrics {
  perCeGbit: number | null;
  perDieGbit: number | null;
  perCeShort: string;
  perDieShort: string;
  perCeDisplay: string;
  perDieDisplay: string;
  layerProcessLabel: string;
}

function parseDieDensityToGbit(dieDensity?: string): number | null {
  if (!dieDensity) return null;
  const clean = dieDensity.trim();
  const match = clean.match(/^(\d+(?:\.\d+)?)\s*(Tb|Gb|Mb|TB|GB|MB)/i);
  if (!match) return null;
  const num = Number.parseFloat(match[1]);
  const unit = match[2];
  if (!Number.isFinite(num) || num <= 0) return null;
  if (unit === 'Tb') return num * 1024;
  if (unit === 'Gb') return num;
  if (unit === 'Mb') return num / 1024;
  if (unit === 'TB') return num * 1024 * 8;
  if (unit === 'GB') return num * 8;
  if (unit === 'MB') return (num / 1024) * 8;
  return null;
}

function formatGbitShortUnit(gbit: number | null, unitSuffix: 'CE' | 'Die'): string {
  if (gbit === null || !Number.isFinite(gbit) || gbit <= 0) return '';
  if (gbit >= 1) {
    return `${Number(gbit.toFixed(2))}Gb/${unitSuffix}`;
  }
  return `${Math.round(gbit * 1024)}Mb/${unitSuffix}`;
}

function formatGbitDetailedUnit(gbit: number | null, unitSuffix: 'CE' | 'Die'): string {
  if (gbit === null || !Number.isFinite(gbit) || gbit <= 0) return '';
  const gb = gbit / 8;
  const sizeSub =
    gb >= 1 ? `${Number(gb.toFixed(2))} GB` : `${Math.round(gb * 1024)} MB`;
  if (gbit >= 1) {
    return `${Number(gbit.toFixed(2))} Gb/${unitSuffix} (${sizeSub})`;
  }
  return `${Math.round(gbit * 1024)} Mb/${unitSuffix} (${sizeSub})`;
}

export function computeNandDensityMetrics(record: NandRecord): NandDensityMetrics {
  const totalGbit =
    record.capacityGb !== null && record.capacityGb > 0 ? record.capacityGb * 8 : null;

  const parsedDieGbit = parseDieDensityToGbit(record.dieDensity);
  const perDieGbit =
    parsedDieGbit !== null
      ? parsedDieGbit
      : totalGbit !== null && record.dieCount > 0
        ? totalGbit / record.dieCount
        : null;

  const perCeGbit =
    totalGbit !== null && record.ceCount > 0
      ? totalGbit / record.ceCount
      : parsedDieGbit !== null && record.dieCount > 0 && record.ceCount > 0
        ? (parsedDieGbit * record.dieCount) / record.ceCount
        : null;

  const proc = record.processNode.trim();
  const layerProcessLabel =
    record.layerCount && proc
      ? `${record.layerCount}L(${proc})`
      : record.layerCount
        ? `${record.layerCount}L`
        : proc;

  return {
    perCeGbit,
    perDieGbit,
    perCeShort: formatGbitShortUnit(perCeGbit, 'CE'),
    perDieShort: formatGbitShortUnit(perDieGbit, 'Die'),
    perCeDisplay: formatGbitDetailedUnit(perCeGbit, 'CE'),
    perDieDisplay: formatGbitDetailedUnit(perDieGbit, 'Die'),
    layerProcessLabel,
  };
}

export function formatNandDescriptor(record: NandRecord): string {
  const metrics = computeNandDensityMetrics(record);
  const parts = [
    record.brand !== 'Lainnya' ? record.brand : '',
    metrics.layerProcessLabel,
    record.cellType !== 'Tidak Tercantum' ? record.cellType : '',
    metrics.perCeShort,
    metrics.perDieShort,
  ].filter(Boolean);
  return parts.join(' ');
}

export function formatCompactNandSpec(record: NandRecord): string {
  const metrics = computeNandDensityMetrics(record);
  const parts = [
    metrics.layerProcessLabel,
    record.cellType !== 'Tidak Tercantum' ? record.cellType : '',
    metrics.perCeShort,
    metrics.perDieShort,
  ].filter(Boolean);
  return parts.join(' · ');
}

export function extractInitialStateFromHtml(html: string): Record<string, unknown> | null {
  const marker = 'window.__INITIAL_STATE__=';
  const idx = html.indexOf(marker);
  if (idx === -1) return null;

  const start = html.indexOf('{', idx + marker.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < html.length; i += 1) {
    const ch = html[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        const jsonStr = html.slice(start, i + 1);
        try {
          return JSON.parse(jsonStr) as Record<string, unknown>;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

export function parseFlashDataRecord(
  raw: RawFlashData | null | undefined,
  hotScore = 0,
  scrapedAt = new Date().toISOString(),
): NandRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const partNumber = (raw.partNumber || '').replace(/[\uFEFF\u200B]/g, '').trim();
  if (!partNumber) return null;

  const flashIds = (raw.flashId || '')
    .split(/[,;\s]+/)
    .map((id) => id.trim().toUpperCase())
    .filter((id) => id.length >= 4 && /^[0-9A-F]+$/i.test(id));

  const controllersRaw = Array.isArray(raw.nandController) && raw.nandController.length > 0
    ? raw.nandController
    : (raw.flashController || '').split(',');

  const controllers = Array.from(
    new Set(
      controllersRaw
        .map((c) => String(c).trim())
        .filter((c) => c.length > 0),
    ),
  );

  const packageType = (raw.packageType || '').trim() || 'Tidak Tercantum';
  const capacityRaw = (raw.flashCapacity || '').trim();

  return {
    id: typeof raw.id === 'number' && Number.isFinite(raw.id) ? raw.id : 0,
    partNumber,
    brandRaw: (raw.brand || '').trim(),
    brand: normalizeBrand(raw.brand),
    flashType: (raw.flashType || 'NAND').trim() || 'NAND',
    capacityRaw,
    capacityGb: parseCapacityToGb(capacityRaw),
    cellType: normalizeCellType(raw.flashUnit),
    bitWidth: (raw.flashBitWeigh || '').trim(),
    processNode: (raw.flashProcess || '').trim(),
    ceCount: typeof raw.flashCs === 'number' && Number.isFinite(raw.flashCs) ? raw.flashCs : 0,
    dieCount: typeof raw.flashDie === 'number' && Number.isFinite(raw.flashDie) ? raw.flashDie : 0,
    voltage: (raw.voltage || '').trim(),
    packageType,
    flashIds: Array.from(new Set(flashIds)),
    workingMode: normalizeWorkingMode(raw.workingType),
    micronPartNumber: (raw.micronPartnumber || '').trim(),
    controllers,
    hotScore: Number.isFinite(hotScore) ? hotScore : 0,
    sourceUrl: 'https://fm.itxtech.org/',
    scrapedAt,
  };
}

function buildNandSearchableText(rec: NandRecord): string {
  const descriptor = formatNandDescriptor(rec);
  const spacedFids = rec.flashIds.map(formatFlashIdSpaced).join(' ');
  return [
    rec.partNumber,
    rec.brand,
    rec.capacityRaw,
    rec.cellType,
    rec.processNode,
    rec.layerCount ? `${rec.layerCount}L` : '',
    rec.generation || '',
    descriptor,
    rec.packageType,
    rec.micronPartNumber,
    rec.dieDensity || '',
    rec.flashIds.join(' '),
    spacedFids,
    (rec.linkedPartNumbers || []).join(' '),
    rec.controllers.join(' '),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function filterNandRecords(records: NandRecord[], filters: NandFilterState): NandRecord[] {
  const q = filters.query.trim().toLowerCase();
  const qHexCompact = q.replace(/0x/gi, '').replace(/[\s,:-]+/g, '');
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const brandFilter = filters.brand;
  const cellFilter = filters.cellType;
  const pkgFilter = filters.packageType;
  const ctrlFilter = filters.controller;

  return records.filter((rec) => {
    if (brandFilter && brandFilter !== 'all' && rec.brand !== brandFilter) return false;
    if (cellFilter && cellFilter !== 'all' && rec.cellType !== cellFilter) return false;
    if (pkgFilter && pkgFilter !== 'all') {
      const cats = extractPackageCategories(rec.packageType);
      const matchesPkg =
        pkgFilter === 'BGA'
          ? cats.some((c) => c === 'BGA' || c.startsWith('BGA-'))
          : pkgFilter === 'LGA'
            ? cats.some((c) => c === 'LGA' || c.startsWith('LGA-'))
            : pkgFilter === 'TSOP'
              ? cats.some((c) => c === 'TSOP' || c.startsWith('TSOP-'))
              : cats.includes(pkgFilter) ||
                rec.packageType.toUpperCase() === pkgFilter.toUpperCase();
      if (!matchesPkg) {
        return false;
      }
    }
    if (ctrlFilter && ctrlFilter !== 'all' && !rec.controllers.some((c) => c === ctrlFilter)) return false;

    if (!q) return true;

    if (
      rec.flashIds.some((fid) => {
        const fidLower = fid.toLowerCase();
        return fidLower.includes(q) || (qHexCompact.length >= 2 && fidLower.includes(qHexCompact));
      })
    ) {
      return true;
    }

    if (tokens.length === 1) {
      const tok = tokens[0];
      if (rec.partNumber.toLowerCase().includes(tok)) return true;
      if ((rec.linkedPartNumbers || []).some((pn) => pn.toLowerCase().includes(tok))) return true;
      if (rec.brand.toLowerCase().includes(tok)) return true;
      if (rec.processNode.toLowerCase().includes(tok)) return true;
      if (rec.generation && rec.generation.toLowerCase().includes(tok)) return true;
      if (rec.layerCount && `${rec.layerCount}l`.includes(tok)) return true;
      if (rec.packageType.toLowerCase().includes(tok)) return true;
      if (rec.micronPartNumber.toLowerCase().includes(tok)) return true;
      if (rec.controllers.some((c) => c.toLowerCase().includes(tok))) return true;
      if (formatNandDescriptor(rec).toLowerCase().includes(tok)) return true;
      return false;
    }

    const haystack = buildNandSearchableText(rec);
    return tokens.every((tok) => haystack.includes(tok));
  });
}

function toBreakdown(counts: Map<string, number>, total: number, limit?: number): BreakdownItem[] {
  const sorted = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1]);
  const sliced = typeof limit === 'number' ? sorted.slice(0, limit) : sorted;
  return sliced.map(([label, count]) => ({
    label,
    count,
    percentage: total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0,
  }));
}

export function computeDashboardAnalytics(records: NandRecord[]): DashboardAnalytics {
  const totalParts = records.length;
  const brandCounts = new Map<string, number>();
  const cellCounts = new Map<string, number>();
  const controllerCounts = new Map<string, number>();
  const packageCounts = new Map<string, number>();
  const capacityCounts = new Map<string, number>([
    ['<= 4 GB', 0],
    ['8–32 GB', 0],
    ['64–128 GB', 0],
    ['256–512 GB', 0],
    ['>= 1 TB', 0],
    ['Tidak Tercantum', 0],
  ]);

  let withNandIdCount = 0;
  let dieSum = 0;
  let dieSamples = 0;
  let maxCapacityGb = 0;
  let hotPartsCount = 0;

  for (const rec of records) {
    brandCounts.set(rec.brand, (brandCounts.get(rec.brand) || 0) + 1);
    cellCounts.set(rec.cellType, (cellCounts.get(rec.cellType) || 0) + 1);

    if (rec.flashIds.length > 0) withNandIdCount += 1;
    if (rec.hotScore > 0) hotPartsCount += 1;

    if (rec.dieCount > 0) {
      dieSum += rec.dieCount;
      dieSamples += 1;
    }

    if (rec.capacityGb === null) {
      capacityCounts.set('Tidak Tercantum', (capacityCounts.get('Tidak Tercantum') || 0) + 1);
    } else {
      if (rec.capacityGb > maxCapacityGb) maxCapacityGb = rec.capacityGb;
      if (rec.capacityGb <= 4) {
        capacityCounts.set('<= 4 GB', (capacityCounts.get('<= 4 GB') || 0) + 1);
      } else if (rec.capacityGb <= 32) {
        capacityCounts.set('8–32 GB', (capacityCounts.get('8–32 GB') || 0) + 1);
      } else if (rec.capacityGb <= 128) {
        capacityCounts.set('64–128 GB', (capacityCounts.get('64–128 GB') || 0) + 1);
      } else if (rec.capacityGb <= 512) {
        capacityCounts.set('256–512 GB', (capacityCounts.get('256–512 GB') || 0) + 1);
      } else {
        capacityCounts.set('>= 1 TB', (capacityCounts.get('>= 1 TB') || 0) + 1);
      }
    }

    const pkgParts = rec.packageType
      .split('/')
      .map((p) => p.trim())
      .filter((p) => p.length > 0 && p !== 'Tidak Tercantum');

    if (pkgParts.length === 0) {
      packageCounts.set('Tidak Tercantum', (packageCounts.get('Tidak Tercantum') || 0) + 1);
    } else {
      for (const pkg of pkgParts) {
        packageCounts.set(pkg, (packageCounts.get(pkg) || 0) + 1);
      }
    }

    for (const ctrl of rec.controllers) {
      const normalizedCtrl = ctrl.replace(/系列$/, '').trim();
      if (normalizedCtrl) {
        controllerCounts.set(normalizedCtrl, (controllerCounts.get(normalizedCtrl) || 0) + 1);
      }
    }
  }

  const capacityBuckets: BreakdownItem[] = Array.from(capacityCounts.entries())
    .filter(([, count]) => count > 0)
    .map(([label, count]) => ({
      label,
      count,
      percentage: totalParts > 0 ? Number(((count / totalParts) * 100).toFixed(1)) : 0,
    }));

  return {
    totalParts,
    uniqueBrands: brandCounts.size,
    uniqueControllers: controllerCounts.size,
    withNandIdCount,
    avgDieCount: dieSamples > 0 ? Number((dieSum / dieSamples).toFixed(1)) : 0,
    maxCapacityGb,
    hotPartsCount,
    brandBreakdown: toBreakdown(brandCounts, totalParts),
    cellTypeBreakdown: toBreakdown(cellCounts, totalParts),
    capacityBuckets,
    topControllers: toBreakdown(controllerCounts, totalParts, 10),
    packageBreakdown: toBreakdown(packageCounts, totalParts, 6),
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function recordsToCsv(records: NandRecord[]): string {
  const headers = [
    'Part Number',
    'Brand',
    'Capacity',
    'Cell Type',
    'NAND ID',
    'Process Node',
    'CE',
    'Die',
    'Package',
    'Working Mode',
    'Voltage',
    'Compatible Controllers',
    'Hot Score',
    'Source URL',
    'Scraped At',
  ];

  const rows = records.map((r) => [
    r.partNumber,
    r.brand,
    r.capacityRaw || '-',
    r.cellType,
    r.flashIds.join(' | ') || '-',
    r.processNode || '-',
    r.ceCount,
    r.dieCount,
    r.packageType,
    r.workingMode,
    r.voltage || '-',
    r.controllers.join(' | ') || '-',
    r.hotScore,
    r.sourceUrl,
    r.scrapedAt,
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export const OFFICIAL_CONTROLLERS: string[] = [
  'IS903', 'IS917', 'IS918', 'IS918EN', 'IS918GA', 'IS902E',
  'SM3257ENBB', 'SM3259AA', 'SM3267AE', 'SM3268AB', 'SM3269AA', 'SM3270AB', 'SM3271AB',
  'SM3280BB', 'SM3281AB', 'SM3281BB', 'SM3282BB', 'ZC3281',
  'SM2246XT', 'SM2246EN', 'SM2258', 'SM2258XT', 'SM2259', 'SM2259XT', 'SM2259XT2', 'SM2259XT3',
  'SM2262EN', 'SM2263EN', 'SM2263XT', 'SM2267XT', 'SM2268XT2', 'SM2269XT', 'SM2320', 'SM2322',
  'CBM2093', 'CBM2095', 'CBM2096', 'CBM2098E', 'CBM2099', 'CBM2099E', 'CBM2199', 'CBM2199E', 'CBM2199EE',
  'PS2267', 'PS2268', 'PS2270', 'PS2307', 'PS2308', 'PS2311', 'PS3111', 'PS5013', 'PS5021',
  'JMF606', 'JMF608', 'JMF667', 'JMF670H',
  'AU6987(AN)', 'AU6989SN-GTC', 'AU6989SN-TA', 'AU89103',
  'FC1179', 'FC1179S', 'FC2199S', 'FC2279S', 'FC3379',
  'MAP1002', 'MAP1202', 'MAP1602', 'MAS0902', 'MAS1102', 'MK8115',
  'YS9082HC', 'YS9082HP', 'YS9082HT', 'YS9083XT', 'YS9085N', 'YS9205',
  'RTS5731', 'RTS5732', 'RTS5732DL', 'RTS5733DL', 'RTS5735DL',
  'RTS5762', 'RTS5763DL', 'RTS5765DL', 'RTS5766DL', 'RTS5772DL', 'RTS5782',
  'RM1132', 'RM1135', 'RM1135T', 'RM1135G', 'RM1135N',
  'INIC6081', 'SF2281', 'SF2582',
];

export type ControllerVendorFamily =
  | 'Silicon Motion'
  | 'Phison'
  | 'Chipsbank'
  | 'Innostor'
  | 'Maxio'
  | 'Yeestor'
  | 'Alcor'
  | 'FirstChip'
  | 'Realtek'
  | 'RayMX'
  | 'JMicron'
  | 'Maxiotek'
  | 'SandForce'
  | 'Initio'
  | 'Lainnya';

export function classifyControllerVendor(controller: string): ControllerVendorFamily {
  const upper = controller.trim().toUpperCase();
  if (upper.startsWith('SM') || upper.startsWith('ZC')) return 'Silicon Motion';
  if (upper.startsWith('PS')) return 'Phison';
  if (upper.startsWith('CBM')) return 'Chipsbank';
  if (upper.startsWith('IS')) return 'Innostor';
  if (upper.startsWith('MAP') || upper.startsWith('MAS')) return 'Maxio';
  if (upper.startsWith('YS')) return 'Yeestor';
  if (upper.startsWith('AU')) return 'Alcor';
  if (upper.startsWith('FC')) return 'FirstChip';
  if (upper.startsWith('RTS')) return 'Realtek';
  if (upper.startsWith('RM')) return 'RayMX';
  if (upper.startsWith('JMF') || upper.startsWith('JMS')) return 'JMicron';
  if (upper.startsWith('MK')) return 'Maxiotek';
  if (upper.startsWith('SF')) return 'SandForce';
  if (upper.startsWith('INIC')) return 'Initio';
  return 'Lainnya';
}

export type ControllerInterfaceCategory =
  | 'M.2 NVMe'
  | 'SATA'
  | 'USB Flash'
  | 'USB-SATA Bridge'
  | 'PATA / IDE'
  | 'Lainnya';

export interface ControllerSpecInfo {
  vendor: ControllerVendorFamily;
  interfaceCategory: ControllerInterfaceCategory;
  interfaceDetail: string;
  generation: string;
  shortLabel: string;
  cacheType: string;
  formFactor: string;
  maxNandSizeGb: number;
  maxNandSize: string;
}

function formatControllerMaxSize(gb: number): string {
  if (gb >= 1024 && gb % 1024 === 0) {
    return `${gb / 1024} TB`;
  }
  return `${gb} GB`;
}

function resolveControllerMaxNandSize(
  upper: string,
  interfaceCategory: ControllerInterfaceCategory,
): { maxNandSizeGb: number; maxNandSize: string } {
  let gb = 256;

  // M.2 NVMe PCIe
  if (
    upper.startsWith('MAP1602') ||
    upper.startsWith('MAP1002') ||
    upper.startsWith('SM2262') ||
    upper.startsWith('SM2267') ||
    upper.startsWith('SM2268') ||
    upper.startsWith('SM2269') ||
    upper.startsWith('PS5021') ||
    upper.startsWith('RTS5782')
  ) {
    gb = 4096;
  } else if (
    upper.startsWith('MAP1202') ||
    upper.startsWith('YS9205') ||
    upper.startsWith('SM2263') ||
    upper.startsWith('PS5013') ||
    upper.startsWith('RTS5762') ||
    upper.startsWith('RTS5763') ||
    upper.startsWith('RTS5765') ||
    upper.startsWith('RTS5766') ||
    upper.startsWith('RTS5772')
  ) {
    gb = 2048;
  } else if (upper.startsWith('SM2261')) {
    gb = 1024;
  } else if (upper.startsWith('SM2322')) {
    gb = 8192;
  } else if (upper.startsWith('SM2320')) {
    gb = 4096;
  } else if (upper.startsWith('INIC')) {
    gb = 2048;
  } else if (upper.startsWith('SM2232')) {
    gb = 256;
  } else if (upper.startsWith('SM2231')) {
    gb = 128;
  } else if (
    upper.startsWith('SM2258') ||
    upper.startsWith('SM2259') ||
    upper.startsWith('MAS0902') ||
    upper.startsWith('MAS1102') ||
    upper.startsWith('YS9082') ||
    upper.startsWith('YS9083') ||
    upper.startsWith('YS9085') ||
    upper.startsWith('RTS5735') ||
    upper.startsWith('RM1135') ||
    upper.startsWith('MK8115')
  ) {
    gb = 2048;
  } else if (
    upper.startsWith('PS3111') ||
    upper.startsWith('SM2256') ||
    upper.startsWith('SM2246') ||
    upper.startsWith('JMF667') ||
    upper.startsWith('JMF670') ||
    upper.startsWith('RTS573') ||
    upper.startsWith('RM1132') ||
    upper.startsWith('SF2241') ||
    upper.startsWith('SF228') ||
    upper.startsWith('SF238') ||
    upper.startsWith('SF248') ||
    upper.startsWith('SF258') ||
    upper.startsWith('SF268')
  ) {
    gb = 1024;
  } else if (
    upper.startsWith('SM2250') ||
    upper.startsWith('JMF612') ||
    upper.startsWith('JMF616') ||
    upper.startsWith('SF2141') ||
    upper.startsWith('SF2181')
  ) {
    gb = 512;
  } else if (
    upper.startsWith('SM2244') ||
    upper.startsWith('SM2242') ||
    upper.startsWith('JMF606')
  ) {
    gb = 256;
  } else if (upper.startsWith('SM2240') || upper.startsWith('JMF608')) {
    gb = 128;
  } else if (
    upper.startsWith('SM3282') ||
    upper.startsWith('SM3281') ||
    upper.startsWith('SM3280') ||
    upper.startsWith('ZC3281') ||
    upper.startsWith('PS2309') ||
    upper.startsWith('PS2310') ||
    upper.startsWith('PS2311') ||
    upper.startsWith('IS918') ||
    upper.startsWith('FC3379')
  ) {
    gb = 512;
  } else if (
    upper.startsWith('SM3271') ||
    upper.startsWith('SM3270') ||
    upper.startsWith('SM3269') ||
    upper.startsWith('SM3268') ||
    upper.startsWith('SM3267') ||
    upper.startsWith('PS2307') ||
    upper.startsWith('PS2308') ||
    upper.startsWith('PS2270') ||
    upper.startsWith('PS2269') ||
    upper.startsWith('PS2268') ||
    upper.startsWith('IS917') ||
    upper.startsWith('IS916') ||
    upper.startsWith('AU89103')
  ) {
    gb = 256;
  } else if (
    upper.startsWith('SM3265') ||
    upper.startsWith('SM3263') ||
    upper.startsWith('SM3261') ||
    upper.startsWith('SM3260') ||
    upper.startsWith('SM3259') ||
    upper.startsWith('PS2267') ||
    upper.startsWith('IS902') ||
    upper.startsWith('IS903') ||
    upper.startsWith('CBM2199') ||
    upper.startsWith('CBM2099') ||
    upper.startsWith('AU6989') ||
    upper.startsWith('FC1179') ||
    upper.startsWith('FC2199') ||
    upper.startsWith('FC2279')
  ) {
    gb = 128;
  } else if (
    upper.startsWith('CBM2098') ||
    upper.startsWith('CBM2096') ||
    upper.startsWith('SM3257') ||
    upper.startsWith('SM3255') ||
    upper.startsWith('AU6987')
  ) {
    gb = 64;
  } else if (
    upper.startsWith('CBM2095') ||
    upper.startsWith('CBM2093') ||
    upper.startsWith('SM3254') ||
    upper.startsWith('SM3252') ||
    upper.startsWith('SM325A') ||
    upper.startsWith('SM324') ||
    upper.startsWith('SM321')
  ) {
    gb = 32;
  } else if (interfaceCategory === 'M.2 NVMe') {
    gb = 2048;
  } else if (interfaceCategory === 'SATA') {
    gb = 1024;
  } else if (interfaceCategory === 'USB Flash') {
    gb = 128;
  }

  return {
    maxNandSizeGb: gb,
    maxNandSize: formatControllerMaxSize(gb),
  };
}

function resolveControllerCacheType(upper: string, interfaceCategory: ControllerInterfaceCategory): string {
  if (
    upper.startsWith('MAP1602') ||
    upper.startsWith('MAP1202') ||
    upper.startsWith('YS9205') ||
    upper.startsWith('SM2261') ||
    upper.startsWith('SM2263XT') ||
    upper.startsWith('SM2267') ||
    upper.startsWith('SM2268') ||
    upper.startsWith('SM2269') ||
    upper.startsWith('PS5013') ||
    upper.startsWith('PS5021') ||
    upper.startsWith('RTS5763') ||
    upper.startsWith('RTS5765') ||
    upper.startsWith('RTS5766') ||
    upper.startsWith('RTS5772')
  ) {
    return 'DRAM-less (HMB)';
  }

  if (
    upper.startsWith('MAP1002') ||
    upper.startsWith('SM2262') ||
    upper.startsWith('SM2263EN') ||
    upper.startsWith('RTS5762') ||
    upper.startsWith('RTS5782') ||
    upper.startsWith('SM2246EN') ||
    upper.startsWith('SM2250') ||
    upper.startsWith('SM2256') ||
    upper.startsWith('SM2258') && !upper.includes('XT') ||
    upper.startsWith('SM2259') && !upper.includes('XT') ||
    upper.startsWith('JMF612') ||
    upper.startsWith('JMF616') ||
    upper.startsWith('JMF667') ||
    upper.startsWith('JMF670')
  ) {
    return 'External DRAM';
  }

  if (upper.startsWith('SF2')) {
    return 'Controller-less / SRAM (DuraWrite)';
  }

  if (upper.startsWith('SM232')) {
    return 'DRAM-less (Native USB)';
  }

  if (upper.startsWith('INIC')) {
    return 'DRAM-less (Bridge)';
  }

  if (interfaceCategory === 'SATA') {
    return 'DRAM-less';
  }

  if (interfaceCategory === 'USB Flash' || interfaceCategory === 'PATA / IDE') {
    return 'On-Chip SRAM';
  }

  return 'Standar';
}

export function classifyControllerSpec(controller: string): ControllerSpecInfo {
  const cleanName = normalizeControllerName(controller);
  const upper = cleanName.toUpperCase();
  const vendor = classifyControllerVendor(cleanName);

  // M.2 NVMe PCIe Gen5 x4
  if (upper.startsWith('RTS5782')) {
    const maxSize = resolveControllerMaxNandSize(upper, 'M.2 NVMe');
    return {
      vendor,
      interfaceCategory: 'M.2 NVMe',
      interfaceDetail: 'M.2 NVMe / PCIe',
      generation: 'PCIe 5.0 x4 (NVMe 2.0)',
      shortLabel: 'M.2 NVMe · PCIe 5.0',
      cacheType: resolveControllerCacheType(upper, 'M.2 NVMe'),
      formFactor: 'M.2 2280 NVMe Gen5',
      ...maxSize,
    };
  }

  // M.2 NVMe PCIe Gen4 x4
  if (
    upper.startsWith('MAP1602') ||
    upper.startsWith('SM2267') ||
    upper.startsWith('SM2268') ||
    upper.startsWith('SM2269') ||
    upper.startsWith('PS5021') ||
    upper.startsWith('RTS5772')
  ) {
    const maxSize = resolveControllerMaxNandSize(upper, 'M.2 NVMe');
    return {
      vendor,
      interfaceCategory: 'M.2 NVMe',
      interfaceDetail: 'M.2 NVMe / PCIe',
      generation: 'PCIe 4.0 x4 (NVMe 1.4/2.0)',
      shortLabel: 'M.2 NVMe · PCIe 4.0',
      cacheType: resolveControllerCacheType(upper, 'M.2 NVMe'),
      formFactor: 'M.2 2280 / 2242 NVMe',
      ...maxSize,
    };
  }

  // M.2 NVMe PCIe Gen3 x4
  if (
    upper.startsWith('MAP1002') ||
    upper.startsWith('MAP1202') ||
    upper.startsWith('YS9205') ||
    upper.startsWith('SM2261') ||
    upper.startsWith('SM2262') ||
    upper.startsWith('SM2263') ||
    upper.startsWith('PS5013') ||
    upper.startsWith('RTS5762') ||
    upper.startsWith('RTS5763') ||
    upper.startsWith('RTS5765') ||
    upper.startsWith('RTS5766')
  ) {
    const maxSize = resolveControllerMaxNandSize(upper, 'M.2 NVMe');
    return {
      vendor,
      interfaceCategory: 'M.2 NVMe',
      interfaceDetail: 'M.2 NVMe / PCIe',
      generation: 'PCIe 3.0 x4 (NVMe 1.3)',
      shortLabel: 'M.2 NVMe · PCIe 3.0',
      cacheType: resolveControllerCacheType(upper, 'M.2 NVMe'),
      formFactor: 'M.2 2280 / 2242 NVMe',
      ...maxSize,
    };
  }

  // USB-to-SATA Bridge
  if (upper.startsWith('INIC')) {
    const maxSize = resolveControllerMaxNandSize(upper, 'USB-SATA Bridge');
    return {
      vendor,
      interfaceCategory: 'USB-SATA Bridge',
      interfaceDetail: 'USB-to-SATA Bridge',
      generation: 'USB 3.0 / SATA III (6 Gbps)',
      shortLabel: 'USB-SATA III',
      cacheType: resolveControllerCacheType(upper, 'USB-SATA Bridge'),
      formFactor: 'USB 3.0 Portable / UFD',
      ...maxSize,
    };
  }

  // PATA / IDE legacy
  if (upper.startsWith('SM2231') || upper.startsWith('SM2232')) {
    const maxSize = resolveControllerMaxNandSize(upper, 'PATA / IDE');
    return {
      vendor,
      interfaceCategory: 'PATA / IDE',
      interfaceDetail: 'PATA / IDE',
      generation: 'PATA / UDMA',
      shortLabel: 'PATA / IDE',
      cacheType: resolveControllerCacheType(upper, 'PATA / IDE'),
      formFactor: 'DOM / CF / PATA SSD',
      ...maxSize,
    };
  }

  // SATA II (3 Gbps)
  if (
    upper.startsWith('SM2240') ||
    upper.startsWith('SM2242') ||
    upper.startsWith('SM2244') ||
    upper.startsWith('JMF608') ||
    upper.startsWith('JMF612') ||
    upper.startsWith('JMF616') ||
    upper.startsWith('SF2141') ||
    upper.startsWith('SF2181')
  ) {
    const maxSize = resolveControllerMaxNandSize(upper, 'SATA');
    return {
      vendor,
      interfaceCategory: 'SATA',
      interfaceDetail: 'SATA (2.5" / M.2 SATA)',
      generation: 'SATA II (3 Gbps)',
      shortLabel: 'SATA II 3Gbps',
      cacheType: resolveControllerCacheType(upper, 'SATA'),
      formFactor: '2.5" / mSATA SATA II',
      ...maxSize,
    };
  }

  // SATA III (6 Gbps)
  if (
    upper.startsWith('SM2246') ||
    upper.startsWith('SM2250') ||
    upper.startsWith('SM2256') ||
    upper.startsWith('SM2258') ||
    upper.startsWith('SM2259') ||
    upper.startsWith('PS3111') ||
    upper.startsWith('MAS0902') ||
    upper.startsWith('MAS1102') ||
    upper.startsWith('MK8115') ||
    upper.startsWith('YS9082') ||
    upper.startsWith('YS9083') ||
    upper.startsWith('YS9085') ||
    upper.startsWith('RTS573') ||
    upper.startsWith('RM113') ||
    upper.startsWith('JMF606') ||
    upper.startsWith('JMF667') ||
    upper.startsWith('JMF670') ||
    upper.startsWith('SF2241') ||
    upper.startsWith('SF228') ||
    upper.startsWith('SF238') ||
    upper.startsWith('SF248') ||
    upper.startsWith('SF258') ||
    upper.startsWith('SF268')
  ) {
    const maxSize = resolveControllerMaxNandSize(upper, 'SATA');
    return {
      vendor,
      interfaceCategory: 'SATA',
      interfaceDetail: 'SATA (2.5" / M.2 SATA)',
      generation: 'SATA III (6 Gbps)',
      shortLabel: 'SATA III 6Gbps',
      cacheType: resolveControllerCacheType(upper, 'SATA'),
      formFactor: '2.5" / M.2 SATA SSD',
      ...maxSize,
    };
  }

  // Native USB 3.2 Gen 2x2 Portable SSD
  if (upper.startsWith('SM2320') || upper.startsWith('SM2322')) {
    const maxSize = resolveControllerMaxNandSize(upper, 'USB Flash');
    return {
      vendor,
      interfaceCategory: 'USB Flash',
      interfaceDetail: 'USB Portable SSD',
      generation: 'USB 3.2 Gen 2x2 (20 Gbps)',
      shortLabel: 'USB 3.2 Gen 2x2',
      cacheType: resolveControllerCacheType(upper, 'USB Flash'),
      formFactor: 'Portable External SSD',
      ...maxSize,
    };
  }

  // USB 3.0 / USB 3.2 Gen 1 (5 Gbps)
  if (
    upper.startsWith('SM326') ||
    upper.startsWith('SM327') ||
    upper.startsWith('SM328') ||
    upper.startsWith('ZC3281') ||
    upper.startsWith('IS902') ||
    upper.startsWith('IS903') ||
    upper.startsWith('IS916') ||
    upper.startsWith('IS917') ||
    upper.startsWith('IS918') ||
    upper.startsWith('PS226') ||
    upper.startsWith('PS227') ||
    upper.startsWith('PS230') ||
    upper.startsWith('PS231') ||
    upper.startsWith('AU89103') ||
    upper.startsWith('FC3379')
  ) {
    const maxSize = resolveControllerMaxNandSize(upper, 'USB Flash');
    return {
      vendor,
      interfaceCategory: 'USB Flash',
      interfaceDetail: 'USB Flash Drive',
      generation: 'USB 3.0 / 3.2 Gen 1 (5 Gbps)',
      shortLabel: 'USB 3.0/3.2',
      cacheType: resolveControllerCacheType(upper, 'USB Flash'),
      formFactor: 'USB Flash Drive (UFD)',
      ...maxSize,
    };
  }

  // USB 2.0 (480 Mbps)
  if (
    upper.startsWith('SM321') ||
    upper.startsWith('SM324') ||
    upper.startsWith('SM325') ||
    upper.startsWith('CBM209') ||
    upper.startsWith('CBM219') ||
    upper.startsWith('AU6987') ||
    upper.startsWith('AU6989') ||
    upper.startsWith('FC1179') ||
    upper.startsWith('FC2199') ||
    upper.startsWith('FC2279')
  ) {
    const maxSize = resolveControllerMaxNandSize(upper, 'USB Flash');
    return {
      vendor,
      interfaceCategory: 'USB Flash',
      interfaceDetail: 'USB Flash Drive',
      generation: 'USB 2.0 (480 Mbps)',
      shortLabel: 'USB 2.0',
      cacheType: resolveControllerCacheType(upper, 'USB Flash'),
      formFactor: 'USB Flash Drive (UFD)',
      ...maxSize,
    };
  }

  const maxSize = resolveControllerMaxNandSize(upper, 'Lainnya');
  return {
    vendor,
    interfaceCategory: 'Lainnya',
    interfaceDetail: 'Controller Flash',
    generation: 'Standar',
    shortLabel: 'Standar',
    cacheType: 'Standar',
    formFactor: 'Storage Flash',
    ...maxSize,
  };
}

export interface ControllerPropertiesSummary {
  total: number;
  interfaceCounts: Array<{ category: ControllerInterfaceCategory; count: number }>;
  generations: string[];
  vendors: ControllerVendorFamily[];
  cacheTypes: string[];
  formFactors: string[];
  maxNandSizeGb: number;
  maxNandSize: string;
  nandSizeRange: string;
}

export function summarizeControllerProperties(controllers: string[]): ControllerPropertiesSummary {
  const ifaceCounts = new Map<ControllerInterfaceCategory, number>();
  const generations = new Set<string>();
  const vendors = new Set<ControllerVendorFamily>();
  const cacheTypes = new Set<string>();
  const formFactors = new Set<string>();
  let minGb = Number.POSITIVE_INFINITY;
  let maxGb = 0;

  for (const ctrl of controllers) {
    const spec = classifyControllerSpec(ctrl);
    ifaceCounts.set(spec.interfaceCategory, (ifaceCounts.get(spec.interfaceCategory) || 0) + 1);
    if (spec.generation && spec.generation !== 'Standar') generations.add(spec.generation);
    if (spec.vendor !== 'Lainnya') vendors.add(spec.vendor);
    if (spec.cacheType && spec.cacheType !== 'Standar') cacheTypes.add(spec.cacheType);
    if (spec.formFactor && spec.formFactor !== 'Storage Flash') formFactors.add(spec.formFactor);
    if (spec.maxNandSizeGb > maxGb) maxGb = spec.maxNandSizeGb;
    if (spec.maxNandSizeGb < minGb) minGb = spec.maxNandSizeGb;
  }

  const preferredOrder: ControllerInterfaceCategory[] = [
    'M.2 NVMe',
    'SATA',
    'USB Flash',
    'USB-SATA Bridge',
    'PATA / IDE',
    'Lainnya',
  ];

  const interfaceCounts = preferredOrder
    .filter((cat) => (ifaceCounts.get(cat) || 0) > 0)
    .map((cat) => ({ category: cat, count: ifaceCounts.get(cat)! }));

  const maxNandSize = maxGb > 0 ? formatControllerMaxSize(maxGb) : '-';
  const nandSizeRange =
    maxGb > 0
      ? minGb < maxGb
        ? `${formatControllerMaxSize(minGb)} – ${maxNandSize}`
        : `Max ${maxNandSize}`
      : '-';

  return {
    total: controllers.length,
    interfaceCounts,
    generations: Array.from(generations),
    vendors: Array.from(vendors),
    cacheTypes: Array.from(cacheTypes),
    formFactors: Array.from(formFactors),
    maxNandSizeGb: maxGb,
    maxNandSize,
    nandSizeRange,
  };
}

export function normalizeControllerName(raw: string): string {
  return raw.replace(/系列$/, '').trim();
}

export function getCompatibleRealtekControllers(record: Pick<NandRecord, 'brand' | 'processNode' | 'generation' | 'cellType' | 'capacityGb'>): string[] {
  const procGen = `${record.processNode || ''} ${record.generation || ''}`;
  const brand = record.brand || '';
  const cell = (record.cellType || '').toUpperCase();
  const capGb = record.capacityGb;

  const isCapLe = (maxGb: number): boolean => !capGb || capGb <= maxGb;
  const isCell = (allowed: string[]): boolean => allowed.includes(cell);
  const isBrand = (regex: RegExp): boolean => regex.test(brand);

  const isL06B = /\bL06B\b/i.test(procGen);
  const isB16A = /\bB16A\b/i.test(procGen);
  const isB17A = /\bB17A\b/i.test(procGen);
  const isB27A = /\bB27A\b/i.test(procGen);
  const isB27B = /\bB27B\b/i.test(procGen);
  const isB37R = /\bB37R\b/i.test(procGen);
  const isB47R = /\bB47R\b/i.test(procGen);
  const isB58R = /\bB58R\b/i.test(procGen);
  const isN18A = /\bN18A\b/i.test(procGen);
  const isN28A = /\bN28A\b/i.test(procGen);
  const isN38A = /\bN38A\b/i.test(procGen);

  const isKioxiaFamily = isBrand(/Toshiba|Kioxia|SanDisk/i);
  const isBiCS3 = isKioxiaFamily && /BiCS3/i.test(procGen);
  const isBiCS4 = isKioxiaFamily && /BiCS4/i.test(procGen);
  const isBiCS5 = isKioxiaFamily && /BiCS5/i.test(procGen);
  const isBiCS6 = isKioxiaFamily && /BiCS6/i.test(procGen);
  const isBiCS8 = isKioxiaFamily && /BiCS8/i.test(procGen);

  const isHynix = isBrand(/Hynix/i);
  const isHYV4 = isHynix && /HYV4|3DV4/i.test(procGen);
  const isHYV5 = isHynix && /HYV5|3DV5/i.test(procGen);
  const isHYV6 = isHynix && /HYV6|3DV6/i.test(procGen);
  const isHYV7 = isHynix && /HYV7|3DV7/i.test(procGen);
  const isHYV8 = isHynix && /HYV8|3DV8/i.test(procGen);

  const ymtcNode = (record.processNode || '').toUpperCase();
  const isYMTC = (nodes: string[]): boolean => isBrand(/YMTC/i) && nodes.includes(ymtcNode);

  const matched: string[] = [];

  if (isCapLe(1024) && isCell(['MLC', 'TLC', '3D MLC', '3D TLC']) && (isL06B || isB16A || isB17A || isBiCS3 || isHYV4)) {
    matched.push('RTS5731', 'RTS5732');
  }
  if (isCapLe(1024) && isCell(['MLC', 'TLC', '3D MLC', '3D TLC']) && (isL06B || isB16A || isB17A || isBiCS3 || isBiCS4 || isHYV4 || isYMTC(['JGS']))) {
    matched.push('RTS5732DL');
  }
  if (isCapLe(1024) && (isB16A || isB17A || isB27A || isBiCS3 || isBiCS4 || isHYV4 || isHYV5 || isYMTC(['JGS', 'TAS']))) {
    matched.push('RTS5733DL');
  }
  if (isCapLe(2048) && (isB16A || isB17A || isB27A || isB27B || isN18A || isBiCS3 || isBiCS4 || isBiCS5 || isHYV4 || isHYV5 || isHYV6 || isYMTC(['JGS', 'TAS']))) {
    matched.push('RTS5735DL');
  }
  if (isCapLe(2048) && (isB16A || isB17A || isB27A || isB27B || isN18A || isN28A || isBiCS3 || isBiCS4 || isHYV4 || isHYV5 || isYMTC(['JGS']))) {
    matched.push('RTS5762');
  }
  if (isCapLe(2048) && (isB16A || isB17A || isB27A || isN18A || isBiCS3 || isBiCS4 || isHYV4 || isHYV5 || isYMTC(['JGS']))) {
    matched.push('RTS5763DL');
  }
  if (isCapLe(2048) && (isB16A || isB17A || isB27A || isB27B || isB37R || isB47R || isN18A || isN28A || isN38A || isBiCS3 || isBiCS4 || isBiCS5 || isHYV5 || isHYV6 || isYMTC(['JGS', 'TAS']))) {
    matched.push('RTS5765DL');
  }
  if (isCapLe(2048) && (isB27A || isB27B || isB37R || isB47R || isN28A || isN38A || isBiCS4 || isBiCS5 || isHYV5 || isHYV6 || isYMTC(['TAS']))) {
    matched.push('RTS5766DL');
  }
  if (isCapLe(2048) && (isB47R || isB58R || isN38A || isBiCS5 || isBiCS6 || isHYV6 || isHYV7 || isYMTC(['TAS', 'WDS', 'WYS', 'EMS']))) {
    matched.push('RTS5772DL');
  }
  if (isCapLe(4096) && (isB58R || isBiCS6 || isBiCS8 || isHYV7 || isHYV8 || isYMTC(['WDS', 'EMS', 'SQS', 'PTS']))) {
    matched.push('RTS5782');
  }

  return matched;
}

export function enrichControllersWithRealtek(record: NandRecord): NandRecord {
  const realtekMatches = getCompatibleRealtekControllers(record);
  if (realtekMatches.length === 0) return record;

  const existingUpper = new Set(record.controllers.map((c) => normalizeControllerName(c).toUpperCase()));
  const additions = realtekMatches.filter((ctrl) => !existingUpper.has(ctrl.toUpperCase()));
  if (additions.length === 0) return record;

  return {
    ...record,
    controllers: [...record.controllers, ...additions].sort((a, b) => a.localeCompare(b)),
  };
}

export function getCompatibleRayMxControllers(
  record: Pick<NandRecord, 'brand' | 'processNode' | 'generation' | 'cellType' | 'capacityGb'>,
): string[] {
  const procGen = `${record.processNode || ''} ${record.generation || ''}`;
  const brand = record.brand || '';
  const cell = (record.cellType || '').toUpperCase();
  const capGb = record.capacityGb;

  const isCapLe = (maxGb: number): boolean => !capGb || capGb <= maxGb;
  const isCell = (allowed: string[]): boolean => allowed.includes(cell);
  const isBrand = (regex: RegExp): boolean => regex.test(brand);

  const isL06B = /\bL06B\b/i.test(procGen);
  const isB16A = /\bB16A\b/i.test(procGen);
  const isB17A = /\bB17A\b/i.test(procGen);
  const isB27A = /\bB27A\b/i.test(procGen);
  const isB27B = /\bB27B\b/i.test(procGen);
  const isN18A = /\bN18A\b/i.test(procGen);
  const isN28A = /\bN28A\b/i.test(procGen);
  const isN38A = /\bN38A\b/i.test(procGen);

  const isKioxiaFamily = isBrand(/Toshiba|Kioxia|SanDisk/i);
  const isBiCS3 = isKioxiaFamily && /BiCS3/i.test(procGen);
  const isBiCS4 = isKioxiaFamily && /BiCS4/i.test(procGen);
  const isBiCS5 = isKioxiaFamily && /BiCS5/i.test(procGen);

  const isHynix = isBrand(/Hynix/i);
  const isHYV4 = isHynix && /HYV4|3DV4/i.test(procGen);
  const isHYV5 = isHynix && /HYV5|3DV5/i.test(procGen);
  const isHYV6 = isHynix && /HYV6|3DV6/i.test(procGen);

  const ymtcNode = (record.processNode || '').toUpperCase();
  const isYMTC = (nodes: string[]): boolean => isBrand(/YMTC/i) && nodes.includes(ymtcNode);

  const matched: string[] = [];

  if (
    isCapLe(1024) &&
    isCell(['MLC', 'TLC', '3D MLC', '3D TLC']) &&
    (isL06B || isB16A || isB17A || isBiCS3 || isBiCS4 || isHYV4 || isYMTC(['JGS']))
  ) {
    matched.push('RM1132');
  }
  if (
    isCapLe(2048) &&
    (isB16A ||
      isB17A ||
      isB27A ||
      isB27B ||
      isN18A ||
      isN28A ||
      isN38A ||
      isBiCS3 ||
      isBiCS4 ||
      isBiCS5 ||
      isHYV4 ||
      isHYV5 ||
      isHYV6 ||
      isYMTC(['JGS', 'TAS']))
  ) {
    matched.push('RM1135', 'RM1135T', 'RM1135G', 'RM1135N');
  }

  return matched;
}

export function enrichControllersWithRayMx(record: NandRecord): NandRecord {
  const rayMxMatches = getCompatibleRayMxControllers(record);
  if (rayMxMatches.length === 0) return record;

  const existingUpper = new Set(record.controllers.map((c) => normalizeControllerName(c).toUpperCase()));
  const additions = rayMxMatches.filter((ctrl) => !existingUpper.has(ctrl.toUpperCase()));
  if (additions.length === 0) return record;

  return {
    ...record,
    controllers: [...record.controllers, ...additions].sort((a, b) => a.localeCompare(b)),
  };
}

export function findNandsByController(records: NandRecord[], controllerQuery: string): NandRecord[] {
  const q = controllerQuery.trim().toUpperCase().replace(/\s+/g, '');
  if (!q) return [];

  return records.filter((rec) =>
    rec.controllers.some((c) => {
      const normalized = normalizeControllerName(c).toUpperCase().replace(/\s+/g, '');
      return normalized === q || normalized.includes(q);
    }),
  );
}

export interface ControllerCompatibilitySummary {
  name: string;
  vendor: ControllerVendorFamily;
  interfaceCategory: ControllerInterfaceCategory;
  interfaceDetail: string;
  generation: string;
  shortLabel: string;
  maxNandSizeGb: number;
  maxNandSize: string;
  compatibleCount: number;
  brands: string[];
  cellTypes: string[];
  packages: string[];
  matchedNands: NandRecord[];
}

export function buildControllerCompatibilityIndex(
  records: NandRecord[],
): ControllerCompatibilitySummary[] {
  const map = new Map<string, NandRecord[]>();

  // Seed official known controllers first so users can browse even rare ones
  for (const official of OFFICIAL_CONTROLLERS) {
    map.set(official, []);
  }

  for (const rec of records) {
    const seenForRecord = new Set<string>();
    for (const rawCtrl of rec.controllers) {
      const ctrl = normalizeControllerName(rawCtrl);
      if (!ctrl || seenForRecord.has(ctrl.toUpperCase())) continue;
      seenForRecord.add(ctrl.toUpperCase());

      // Find existing key case-insensitively
      const existingKey = Array.from(map.keys()).find(
        (k) => k.toUpperCase() === ctrl.toUpperCase(),
      );
      const key = existingKey || ctrl;
      const list = map.get(key) || [];
      list.push(rec);
      map.set(key, list);
    }
  }

  return Array.from(map.entries())
    .filter(([, matchedNands]) => matchedNands.length > 0)
    .map(([name, matchedNands]) => {
      const brands = Array.from(new Set(matchedNands.map((n) => n.brand))).sort();
      const cellTypes = sortCellTypes(
        Array.from(
          new Set(matchedNands.map((n) => n.cellType).filter((c) => c !== 'Tidak Tercantum')),
        ),
      );
      const packages = sortPackageCategories(
        Array.from(
          new Set(matchedNands.flatMap((n) => extractPackageCategories(n.packageType))),
        ),
      );
      const spec = classifyControllerSpec(name);

      return {
        name,
        vendor: classifyControllerVendor(name),
        interfaceCategory: spec.interfaceCategory,
        interfaceDetail: spec.interfaceDetail,
        generation: spec.generation,
        shortLabel: spec.shortLabel,
        maxNandSizeGb: spec.maxNandSizeGb,
        maxNandSize: spec.maxNandSize,
        compatibleCount: matchedNands.length,
        brands,
        cellTypes,
        packages,
        matchedNands: [...matchedNands].sort((a, b) => b.hotScore - a.hotScore),
      };
    })
    .sort((a, b) => {
      if (b.compatibleCount !== a.compatibleCount) {
        return b.compatibleCount - a.compatibleCount;
      }
      return a.name.localeCompare(b.name);
    });
}

export interface NandSearchSuggestion {
  record: NandRecord;
  matchType: 'Part Number' | 'NAND ID' | 'Arsitektur' | 'Merek' | 'Controller' | 'Micron PN';
  matchValue: string;
}

export function getNandSearchSuggestions(
  records: NandRecord[],
  query: string,
  limit = 6,
): NandSearchSuggestion[] {
  const q = query.trim().toLowerCase();
  const qHexCompact = q.replace(/0x/gi, '').replace(/[\s,:-]+/g, '');
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  if (!q) return [];

  const scored: Array<{ suggestion: NandSearchSuggestion; score: number }> = [];

  for (const rec of records) {
    const pnLower = rec.partNumber.toLowerCase();
    const matchedFid = rec.flashIds.find((fid) => {
      const fidLower = fid.toLowerCase();
      return fidLower.includes(q) || (qHexCompact.length >= 2 && fidLower.includes(qHexCompact));
    });
    const matchedCtrl = rec.controllers.find((c) => c.toLowerCase().includes(q));
    const micronLower = rec.micronPartNumber.toLowerCase();
    const brandLower = rec.brand.toLowerCase();
    const procLower = rec.processNode.toLowerCase();
    const descriptor = formatNandDescriptor(rec);
    const descriptorLower = descriptor.toLowerCase();

    if (pnLower === q) {
      scored.push({
        suggestion: { record: rec, matchType: 'Part Number', matchValue: rec.partNumber },
        score: 120,
      });
    } else if (pnLower.startsWith(q)) {
      scored.push({
        suggestion: { record: rec, matchType: 'Part Number', matchValue: rec.partNumber },
        score: 100,
      });
    } else if (matchedFid) {
      const fidLower = matchedFid.toLowerCase();
      const fidScore =
        fidLower.startsWith(q) || (qHexCompact.length >= 2 && fidLower.startsWith(qHexCompact)) ? 95 : 85;
      scored.push({
        suggestion: { record: rec, matchType: 'NAND ID', matchValue: matchedFid },
        score: fidScore,
      });
    } else if (pnLower.includes(q)) {
      scored.push({
        suggestion: { record: rec, matchType: 'Part Number', matchValue: rec.partNumber },
        score: 75,
      });
    } else if (micronLower && micronLower.includes(q)) {
      scored.push({
        suggestion: { record: rec, matchType: 'Micron PN', matchValue: rec.micronPartNumber },
        score: 70,
      });
    } else if (procLower && procLower.includes(q)) {
      scored.push({
        suggestion: {
          record: rec,
          matchType: 'Arsitektur',
          matchValue: formatCompactNandSpec(rec) || rec.processNode,
        },
        score: 68,
      });
    } else if (tokens.length > 1 && tokens.every((t) => buildNandSearchableText(rec).includes(t))) {
      scored.push({
        suggestion: {
          record: rec,
          matchType: 'Arsitektur',
          matchValue: descriptor || rec.partNumber,
        },
        score: 64,
      });
    } else if (descriptorLower.includes(q)) {
      scored.push({
        suggestion: {
          record: rec,
          matchType: 'Arsitektur',
          matchValue: formatCompactNandSpec(rec) || descriptor,
        },
        score: 60,
      });
    } else if (brandLower.includes(q)) {
      scored.push({
        suggestion: { record: rec, matchType: 'Merek', matchValue: rec.brand },
        score: 55,
      });
    } else if (matchedCtrl) {
      scored.push({
        suggestion: {
          record: rec,
          matchType: 'Controller',
          matchValue: normalizeControllerName(matchedCtrl),
        },
        score: 45,
      });
    }
  }

  return scored
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.suggestion.record.hotScore - a.suggestion.record.hotScore;
    })
    .slice(0, limit)
    .map((entry) => entry.suggestion);
}

export function getControllerSearchSuggestions(
  controllers: ControllerCompatibilitySummary[],
  query: string,
  limit = 7,
): ControllerCompatibilitySummary[] {
  const q = query.trim().toUpperCase();
  if (!q) return [];

  const scored: Array<{ ctrl: ControllerCompatibilitySummary; score: number }> = [];

  for (const ctrl of controllers) {
    const nameUpper = ctrl.name.toUpperCase();
    const vendorUpper = ctrl.vendor.toUpperCase();
    const ifaceUpper = `${ctrl.interfaceCategory} ${ctrl.interfaceDetail} ${ctrl.generation} ${ctrl.maxNandSize}`.toUpperCase();

    if (nameUpper === q) {
      scored.push({ ctrl, score: 120 });
    } else if (nameUpper.startsWith(q)) {
      scored.push({ ctrl, score: 100 });
    } else if (nameUpper.includes(q)) {
      scored.push({ ctrl, score: 80 });
    } else if (vendorUpper.includes(q)) {
      scored.push({ ctrl, score: 50 });
    } else if (ifaceUpper.includes(q)) {
      scored.push({ ctrl, score: 40 });
    }
  }

  return scored
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.ctrl.compatibleCount !== a.ctrl.compatibleCount) {
        return b.ctrl.compatibleCount - a.ctrl.compatibleCount;
      }
      return a.ctrl.name.localeCompare(b.ctrl.name);
    })
    .slice(0, limit)
    .map((entry) => entry.ctrl);
}

export function formatFlashIdSpaced(hex: string): string {
  const clean = hex.replace(/\s+/g, '').toUpperCase();
  if (!clean) return '';
  const pairs = clean.match(/.{1,2}/g);
  return pairs ? pairs.join(' ') : clean;
}

export function generateFlashIdVariants(hex: string): string[] {
  const clean = hex.replace(/\s+/g, '').toUpperCase();
  if (!clean || clean.length < 4) return [];
  const bytes = clean.match(/.{1,2}/g) || [];
  if (bytes.length === 0) return [];

  const padded8 = [...bytes];
  while (padded8.length < 8) padded8.push('00');
  const trimmed6 = bytes.slice(0, 6);

  const variants = [
    bytes.map((b) => `0x${b}`).join(' '),
    padded8.join(' '),
    padded8.join(', '),
    trimmed6.join(','),
    clean,
    ...(bytes.length < 7 ? [`${clean}00`] : []),
    padded8.join(''),
  ];

  return Array.from(new Set(variants));
}

export interface InvariantCheck {
  label: string;
  detail: string;
  level: 'ok' | 'info';
}

export function computeRecordInvariants(record: NandRecord): InvariantCheck[] {
  const items: InvariantCheck[] = [];

  if (record.flashIds[0]) {
    const variants = generateFlashIdVariants(record.flashIds[0]);
    items.push({
      label: 'Varian ID',
      detail: variants.slice(0, 4).join(', '),
      level: 'ok',
    });
  }

  if (record.capacityRaw) {
    const metrics = computeNandDensityMetrics(record);
    const densityExtras = [metrics.perCeShort, metrics.perDieShort].filter(Boolean).join(' · ');
    items.push({
      label: 'Kapasitas',
      detail: [
        record.capacityRaw,
        record.dieDensity ? `Die ${record.dieDensity}` : '',
        densityExtras,
      ]
        .filter(Boolean)
        .join(' · '),
      level: record.dieDensity ? 'info' : 'ok',
    });
  }

  const geomParts: string[] = [];
  if (record.dieCount > 0) geomParts.push(`${record.dieCount} die`);
  if (record.planeCount && record.planeCount > 0) geomParts.push(`${record.planeCount} plane`);
  if (record.pagesPerBlock) geomParts.push(`${record.pagesPerBlock} pages/block`);
  if (record.blocksPerLun) geomParts.push(`${record.blocksPerLun} blocks`);
  if (geomParts.length > 0) {
    items.push({
      label: 'Geometri',
      detail: geomParts.join(', '),
      level: 'ok',
    });
  }

  if (record.pageSizeBytes || record.pageSizeDisplay) {
    items.push({
      label: 'Page size',
      detail: [
        record.pageSizeBytes
          ? `${record.pageSizeBytes} B${record.pageSizeDisplay ? ` (${record.pageSizeDisplay})` : ''}`
          : record.pageSizeDisplay || '-',
        record.spareAreaBytes ? `Spare ${record.spareAreaBytes} B` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      level: 'ok',
    });
  } else if (record.spareAreaBytes) {
    items.push({
      label: 'Spare area',
      detail: `${record.spareAreaBytes} B / page`,
      level: 'ok',
    });
  }

  if (record.eccLevel || record.endurance) {
    items.push({
      label: 'Keandalan / ECC',
      detail: [
        record.eccLevel ? `ECC ${record.eccLevel}` : '',
        record.endurance ? `${record.endurance} P/E cycles` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      level: 'ok',
    });
  }

  if (record.cellType && record.cellType !== 'Tidak Tercantum') {
    items.push({
      label: 'Cell level',
      detail: [
        record.cellType,
        record.generation || '',
        record.layerCount ? `${record.layerCount}L` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      level: 'ok',
    });
  }

  if (record.ceCount > 0 || (record.packageType && record.packageType !== 'Tidak Tercantum')) {
    items.push({
      label: 'Konfigurasi',
      detail: [
        record.packageType !== 'Tidak Tercantum' ? record.packageType : '',
        record.bitWidth || '',
        record.ceCount > 0 ? `${record.ceCount} CE` : '',
        record.workingMode !== 'Standar' ? record.workingMode : '',
      ]
        .filter(Boolean)
        .join(' · '),
      level: 'info',
    });
  }

  return items;
}

export function findSimilarNandRecords(
  target: NandRecord,
  allRecords: NandRecord[],
  limit = 8,
): NandRecord[] {
  const targetFids = new Set(target.flashIds);
  const targetCtrls = new Set(target.controllers.map((c) => c.toUpperCase()));
  const scored: Array<{ rec: NandRecord; score: number }> = [];

  for (const cand of allRecords) {
    if (cand.partNumber.toUpperCase() === target.partNumber.toUpperCase()) continue;

    let score = 0;
    if (cand.flashIds.some((fid) => targetFids.has(fid))) {
      score += 120;
    }
    if (cand.brand === target.brand) {
      score += 25;
    }
    if (
      target.processNode &&
      cand.processNode &&
      cand.processNode.toUpperCase() === target.processNode.toUpperCase()
    ) {
      score += 45;
    }
    if (
      target.cellType !== 'Tidak Tercantum' &&
      cand.cellType === target.cellType
    ) {
      score += 20;
    }
    if (target.capacityRaw && cand.capacityRaw === target.capacityRaw) {
      score += 15;
    }

    let sharedCtrls = 0;
    for (const c of cand.controllers) {
      if (targetCtrls.has(c.toUpperCase())) sharedCtrls += 1;
    }
    score += Math.min(20, sharedCtrls * 2);

    if (score >= 40) {
      scored.push({ rec: cand, score });
    }
  }

  return scored
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.rec.hotScore - a.rec.hotScore;
    })
    .slice(0, limit)
    .map((entry) => entry.rec);
}

export function formatFullSpecClipboard(record: NandRecord): string {
  const metrics = computeNandDensityMetrics(record);
  const descriptor = formatNandDescriptor(record);
  const lines: string[] = [
    `Part Number: ${record.partNumber}`,
    ...(descriptor ? [`Ringkasan NAND: ${descriptor}`] : []),
    `Vendor: ${record.brand}`,
    `Flash ID: ${record.flashIds.map(formatFlashIdSpaced).join(', ') || '-'}`,
    `Capacity: ${record.capacityRaw || '-'}${record.dieDensity ? ` (Die: ${record.dieDensity})` : ''}`,
    ...(metrics.perCeDisplay || metrics.perDieDisplay
      ? [`Per-CE / Per-Die: ${metrics.perCeDisplay || '-'} / ${metrics.perDieDisplay || '-'}`]
      : []),
    `Cell / Process / Gen: ${record.cellType}${record.processNode ? ` / ${record.processNode}` : ''}${record.layerCount ? ` (${record.layerCount}L)` : ''}${record.generation ? ` · ${record.generation}` : ''}`,
    `Die / CE / Plane: ${record.dieCount || '-'} / ${record.ceCount || '-'} / ${record.planeCount || '-'}`,
    `Page / Block / Spare: ${record.pageSizeDisplay || '-'} / ${record.blockSizeDisplay || '-'} / ${record.spareAreaBytes ? `${record.spareAreaBytes} B` : '-'}`,
    `Pages/Block · Blocks/LUN: ${record.pagesPerBlock || '-'} · ${record.blocksPerLun || '-'}`,
    `Interface: ${record.bitWidth || '-'} · ${record.workingMode} · ${record.voltage || '-'}`,
    `Timing / ECC / Endurance: ${record.asyncTiming || '-'}${record.speedGrade ? ` · ${record.speedGrade}` : ''}${record.eccLevel ? ` · ECC ${record.eccLevel}` : ''}${record.endurance ? ` · ${record.endurance} P/E` : ''}`,
    `Package: ${record.packageType}`,
    `Controllers (${record.controllers.length}): ${
      record.controllers
        .map((c) => `${c} (${classifyControllerSpec(c).shortLabel})`)
        .join(', ') || '-'
    }`,
  ];
  return lines.join('\n');
}

