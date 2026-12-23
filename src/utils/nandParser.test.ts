import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizePartNumberQuery,
  normalizeBrand,
  parseCapacityToGb,
  normalizeCellType,
  extractInitialStateFromHtml,
  parseFlashDataRecord,
  filterNandRecords,
  computeDashboardAnalytics,
  recordsToCsv,
} from './nandParser';
import { SEED_FLASH_RECORDS } from './seedData';

test('sanitizePartNumberQuery validates safe NAND part numbers and rejects unsafe payloads', () => {
  assert.equal(sanitizePartNumberQuery('  TH58TEG7DCJBA4C  '), 'TH58TEG7DCJBA4C');
  assert.equal(sanitizePartNumberQuery('\uFEFFMT29F1T08EMHAF'), 'MT29F1T08EMHAF');
  assert.equal(sanitizePartNumberQuery('SDTNQCAMA-016G'), 'SDTNQCAMA-016G');
  assert.equal(sanitizePartNumberQuery(''), null);
  assert.equal(sanitizePartNumberQuery('http://127.0.0.1/admin'), null);
  assert.equal(sanitizePartNumberQuery('../../etc/passwd'), null);
  assert.equal(sanitizePartNumberQuery('<script>alert(1)</script>'), null);
});

test('normalizeBrand maps bilingual NAND vendor labels consistently', () => {
  assert.equal(normalizeBrand('Intel/英特尔'), 'Intel');
  assert.equal(normalizeBrand('Toshiba/东芝'), 'Toshiba / Kioxia');
  assert.equal(normalizeBrand('Samsung/三星'), 'Samsung');
  assert.equal(normalizeBrand('SKhynix/海力士'), 'SK Hynix');
  assert.equal(normalizeBrand('Micron/镁光'), 'Micron');
  assert.equal(normalizeBrand('spectek'), 'SpecTek');
  assert.equal(normalizeBrand('SanDisk/闪迪'), 'SanDisk');
});

test('parseCapacityToGb converts MB, GB, Gb, and TB into gigabytes', () => {
  assert.equal(parseCapacityToGb('512MB'), 0.5);
  assert.equal(parseCapacityToGb('32GB'), 32);
  assert.equal(parseCapacityToGb('1TB'), 1024);
  assert.equal(parseCapacityToGb('256Gb'), 32);
  assert.equal(parseCapacityToGb(''), null);
  assert.equal(parseCapacityToGb('invalid'), null);
});

test('normalizeCellType classifies NAND cell architectures cleanly', () => {
  assert.equal(normalizeCellType('SLC'), 'SLC');
  assert.equal(normalizeCellType('MLC'), 'MLC');
  assert.equal(normalizeCellType('3D TLC'), '3D TLC');
  assert.equal(normalizeCellType('QLC'), 'QLC');
  assert.equal(normalizeCellType(''), 'Tidak Tercantum');
});

test('extractInitialStateFromHtml parses nested window.__INITIAL_STATE__ JSON safely', () => {
  const sampleHtml = `
    <!DOCTYPE html><html><head>
    <script>window.__INITIAL_STATE__={"common":{"flashData":{"id":2286,"partNumber":"TH58TEG7DCJBA4C","brand":"kioxia","flashCapacity":"16GB"},"recommendPartNumber":["PF29F32B2ALCMG2"]}};</script>
    </head><body></body></html>
  `;
  const state = extractInitialStateFromHtml(sampleHtml) as {
    common?: { flashData?: { partNumber?: string }; recommendPartNumber?: string[] };
  } | null;

  assert.ok(state);
  assert.equal(state.common?.flashData?.partNumber, 'TH58TEG7DCJBA4C');
  assert.deepEqual(state.common?.recommendPartNumber, ['PF29F32B2ALCMG2']);
  assert.equal(extractInitialStateFromHtml('<html>no state</html>'), null);
});

test('parseFlashDataRecord, filterNandRecords, analytics, and CSV export work end to end', () => {
  const records = SEED_FLASH_RECORDS.map((entry) =>
    parseFlashDataRecord(entry.raw, entry.hotScore, '2026-12-09T12:00:00.000Z'),
  ).filter((r): r is NonNullable<typeof r> => r !== null);

  assert.equal(records.length, SEED_FLASH_RECORDS.length);

  const byNandId = filterNandRecords(records, {
    query: '98DE849372D7',
    brand: 'all',
    cellType: 'all',
    packageType: 'all',
    controller: 'all',
  });
  assert.equal(byNandId.length, 1);
  assert.equal(byNandId[0].partNumber, 'TH58TEG7DCJBA4C');

  const byBrandAndCell = filterNandRecords(records, {
    query: '',
    brand: 'Intel',
    cellType: 'QLC',
    packageType: 'all',
    controller: 'all',
  });
  assert.equal(byBrandAndCell.length, 3);

  const analytics = computeDashboardAnalytics(records);
  assert.equal(analytics.totalParts, records.length);
  assert.equal(analytics.maxCapacityGb, 512);
  assert.ok(analytics.topControllers.length > 0);
  assert.ok(analytics.brandBreakdown.some((b) => b.label === 'Intel'));

  const csv = recordsToCsv([
    {
      ...records[0],
      partNumber: '=CMD|calc',
    },
  ]);
  assert.ok(csv.includes("'=CMD|calc"));
  assert.ok(csv.startsWith('Part Number,Brand,Capacity'));
});

import {
  classifyControllerVendor,
  findNandsByController,
  buildControllerCompatibilityIndex,
  getNandSearchSuggestions,
  getControllerSearchSuggestions,
} from './nandParser';

test('controller classification and NAND pairing index return exact compatible chips', () => {
  assert.equal(classifyControllerVendor('SM2258XT'), 'Silicon Motion');
  assert.equal(classifyControllerVendor('CBM2099'), 'Chipsbank');
  assert.equal(classifyControllerVendor('IS917'), 'Innostor');
  assert.equal(classifyControllerVendor('PS3111'), 'Phison');
  assert.equal(classifyControllerVendor('JMF670H'), 'JMicron');

  const records = SEED_FLASH_RECORDS.map((entry) =>
    parseFlashDataRecord(entry.raw, entry.hotScore, '2026-12-09T12:00:00.000Z'),
  ).filter((r): r is NonNullable<typeof r> => r !== null);

  const sm2258Matches = findNandsByController(records, 'SM2258XT');
  assert.ok(sm2258Matches.length >= 4);
  assert.ok(sm2258Matches.some((n) => n.partNumber === 'PF29F32B2ALCMG2'));
  assert.ok(sm2258Matches.some((n) => n.partNumber === 'PF29F01T2ANCTH2'));

  const index = buildControllerCompatibilityIndex(records);
  assert.ok(index.every((c) => c.compatibleCount > 0));
  const cbm2099 = index.find((c) => c.name === 'CBM2099');
  assert.ok(cbm2099);
  assert.equal(cbm2099.vendor, 'Chipsbank');
  assert.equal(cbm2099.compatibleCount, cbm2099.matchedNands.length);
  assert.ok(cbm2099.compatibleCount >= 5);
});

test('search autocomplete helpers rank Part Number, NAND ID, and controller prefixes cleanly', () => {
  const records = SEED_FLASH_RECORDS.map((entry) =>
    parseFlashDataRecord(entry.raw, entry.hotScore, '2026-12-09T12:00:00.000Z'),
  ).filter((r): r is NonNullable<typeof r> => r !== null);

  assert.equal(getNandSearchSuggestions(records, '').length, 0);

  const pnSuggestions = getNandSearchSuggestions(records, 'TH58TE');
  assert.ok(pnSuggestions.length >= 1);
  assert.equal(pnSuggestions[0].matchType, 'Part Number');
  assert.equal(pnSuggestions[0].record.partNumber, 'TH58TEG7DCJBA4C');

  const idSuggestions = getNandSearchSuggestions(records, '89D3AC');
  assert.ok(idSuggestions.length >= 1);
  assert.ok(idSuggestions.some((s) => s.record.flashIds.includes('89D3AC32C600')));

  const index = buildControllerCompatibilityIndex(records);
  const ctrlSuggestions = getControllerSearchSuggestions(index, 'SM225');
  assert.ok(ctrlSuggestions.length >= 2);
  assert.ok(ctrlSuggestions.every((c) => c.name.startsWith('SM225')));
});

import {
  normalizeFlashIdInput,
  formatFlashIdSpaced,
  generateFlashIdVariants,
  computeRecordInvariants,
  findSimilarNandRecords,
  classifyPackageCategory,
  extractPackageCategories,
  sortPackageCategories,
  sortCellTypes,
} from './nandParser';

test('FlashMaster ID variants, invariants, categories, and similar chip lookup work accurately', () => {
  assert.equal(normalizeFlashIdInput('89 D3 AC 32 C6 00'), '89D3AC32C600');
  assert.equal(normalizeFlashIdInput('0x89 0xD3 0xAC 0x32'), '89D3AC32');
  assert.equal(normalizeFlashIdInput('PF29F32B2ALCMG2'), null);

  assert.equal(classifyPackageCategory('VBGA-132/187, 12x18x1.0, SDP DDP'), 'BGA-132');
  assert.equal(classifyPackageCategory('TSOP-I-48, 12x20x1.20, CPL'), 'TSOP-48');
  assert.equal(classifyPackageCategory('LFBGA-154, 11.5x13.5x1.30'), 'BGA-154');
  assert.equal(classifyPackageCategory('LGA-52, 14x18x1.0'), 'LGA-52');
  assert.deepEqual(sortCellTypes(['QLC', 'Tidak Tercantum', 'SLC', 'TLC', 'MLC']), [
    'SLC',
    'MLC',
    'TLC',
    'QLC',
    'Tidak Tercantum',
  ]);

  assert.equal(formatFlashIdSpaced('89D3AC32C600'), '89 D3 AC 32 C6 00');
  const variants = generateFlashIdVariants('89D3AC32C600');
  assert.ok(variants.includes('0x89 0xD3 0xAC 0x32 0xC6 0x00'));
  assert.ok(variants.includes('89 D3 AC 32 C6 00 00 00'));
  assert.ok(variants.includes('89,D3,AC,32,C6,00'));
  assert.ok(variants.includes('89D3AC32C60000'));

  assert.equal(classifyControllerVendor('MAP1202'), 'Maxio');
  assert.equal(classifyControllerVendor('YS9082HC'), 'Yeestor');
  assert.equal(classifyControllerVendor('RTS5732DL'), 'Realtek');

  const records = SEED_FLASH_RECORDS.map((entry) =>
    parseFlashDataRecord(entry.raw, entry.hotScore, '2026-12-09T12:00:00.000Z'),
  ).filter((r): r is NonNullable<typeof r> => r !== null);

  const enriched = {
    ...records[0],
    dieDensity: '256Gb',
    planeCount: 4,
    pageSizeBytes: 16384,
    pageSizeDisplay: '16KiB',
    pagesPerBlock: '512/1024/1536',
    blocksPerLun: '2049~4096',
  };
  const invariants = computeRecordInvariants(enriched);
  assert.ok(invariants.some((i) => i.label === 'Varian ID'));
  assert.ok(invariants.some((i) => i.label === 'Geometri' && i.detail.includes('4 plane')));
  assert.ok(invariants.some((i) => i.label === 'Page size' && i.detail.includes('16384 B')));

  const similar = findSimilarNandRecords(records[0], records, 5);
  assert.ok(similar.length >= 1);
  assert.equal(similar[0].partNumber, 'PF29F64B2AMCMG2');
});

import {
  parseSpareAreaBytes,
  formatBusWidth,
  formatDieDensityLabel,
  inferNandGeneration,
  formatFullSpecClipboard,
  computeNandDensityMetrics,
  formatNandDescriptor,
  formatCompactNandSpec,
  classifyControllerSpec,
  enrichControllersWithRayMx,
  enrichControllersWithRealtek,
  summarizeControllerProperties,
} from './nandParser';

test('parseSpareAreaBytes, formatBusWidth, formatDieDensityLabel, and inferNandGeneration populate extended NAND specs', () => {
  assert.equal(parseSpareAreaBytes('2208B'), 2208);
  assert.equal(parseSpareAreaBytes(1968), 1968);
  assert.equal(parseSpareAreaBytes('64 bytes'), 64);
  assert.equal(parseSpareAreaBytes(0), undefined);

  assert.equal(formatBusWidth(8, 'x8'), 'x8');
  assert.equal(formatBusWidth(16), 'x16');
  assert.equal(formatBusWidth('X8'), 'x8');
  assert.equal(formatBusWidth(''), '');

  assert.equal(formatDieDensityLabel('1Tb'), '1 Tb (128 GB)');
  assert.equal(formatDieDensityLabel('512Gb'), '512 Gb (64 GB)');
  assert.equal(formatDieDensityLabel(128), '1 Tb (128 GB)');
  assert.equal(formatDieDensityLabel(32), '256 Gb (32 GB)');

  assert.equal(inferNandGeneration({ explicitGen: 'Gen4 Xtacking 3.0' }), 'Gen4 Xtacking 3.0');
  assert.equal(inferNandGeneration({ profileGen: 'FG', processNode: 'N38A' }), 'FG');
  assert.equal(inferNandGeneration({ processNode: 'B47R' }), 'RG');
  assert.equal(inferNandGeneration({ processNode: 'SSV5' }), 'V-NAND V5');
  assert.equal(inferNandGeneration({ processNode: 'TSB19' }), '2D Planar');

  const records = SEED_FLASH_RECORDS.map((entry) =>
    parseFlashDataRecord(entry.raw, entry.hotScore, '2026-12-09T12:00:00.000Z'),
  ).filter((r): r is NonNullable<typeof r> => r !== null);

  const fullRec = {
    ...records[0],
    pageSizeBytes: 16384,
    pageSizeDisplay: '16 KiB',
    spareAreaBytes: 2208,
    generation: 'FG',
    dieDensity: '1 Tb (128 GB)',
    eccLevel: 'LDPC',
    endurance: 1500,
    bitWidth: 'x8',
  };
  const inv = computeRecordInvariants(fullRec);
  assert.ok(inv.some((i) => i.label === 'Page size' && i.detail.includes('Spare 2208 B')));
  assert.ok(inv.some((i) => i.label === 'Keandalan / ECC' && i.detail.includes('1500 P/E cycles')));
  const clip = formatFullSpecClipboard(fullRec);
  assert.ok(clip.includes('Spare: 16 KiB / - / 2208 B'));
  assert.ok(clip.includes('FG'));
});

test('extractPackageCategories, sortPackageCategories, and filterNandRecords cover all BGA/LGA/TSOP variants', () => {
  assert.deepEqual(extractPackageCategories('VFBGA-63, 9x11x1.00'), ['BGA-63']);
  assert.deepEqual(extractPackageCategories('VBGA-100, 12x18x1.00'), ['BGA-100']);
  assert.deepEqual(extractPackageCategories('FBGA-153'), ['BGA-153']);
  assert.deepEqual(extractPackageCategories('FBGA-168'), ['BGA-168']);
  assert.deepEqual(extractPackageCategories('BGA-169, 12x16'), ['BGA-169']);
  assert.deepEqual(extractPackageCategories('BGA-170'), ['BGA-170']);
  assert.deepEqual(extractPackageCategories('152-ball BGA 14x18x1.0mm'), ['BGA-152']);
  assert.deepEqual(extractPackageCategories('154-ball BGA 11.5x13.5x1.0mm'), ['BGA-154']);
  assert.deepEqual(extractPackageCategories('BGA 12x18'), ['BGA']);
  assert.deepEqual(extractPackageCategories('T-PBGA-24, 6x8x1.20'), ['BGA-24']);
  assert.deepEqual(extractPackageCategories('VBGA-132/187, 12x18x1.0, SDP DDP'), ['BGA-132', 'BGA-187']);
  assert.deepEqual(extractPackageCategories('LBGA-152/221, 14x18x1.5, 16DP'), ['BGA-152', 'BGA-221']);
  assert.deepEqual(extractPackageCategories('BGA-132/304'), ['BGA-132', 'BGA-304']);
  assert.deepEqual(extractPackageCategories('BGA-132 / LGA-110'), ['BGA-132', 'LGA-110']);
  assert.deepEqual(extractPackageCategories('LGA-60, SAT'), ['LGA-60']);
  assert.deepEqual(extractPackageCategories('Tidak Tercantum'), []);

  assert.deepEqual(
    sortPackageCategories(['TSOP-48', 'BGA-316', 'BGA-63', 'LGA-110', 'BGA', 'BGA-170', 'LGA-52', 'Wafer']),
    ['BGA', 'BGA-63', 'BGA-170', 'BGA-316', 'LGA-52', 'LGA-110', 'TSOP-48', 'Wafer'],
  );

  const sampleRecords = [
    parseFlashDataRecord({ partNumber: 'PN_BGA63', brand: 'Micron', packageType: 'VFBGA-63, 9x11x1.00' })!,
    parseFlashDataRecord({ partNumber: 'PN_BGA170', brand: 'Toshiba', packageType: 'BGA-170' })!,
    parseFlashDataRecord({ partNumber: 'PN_DUAL', brand: 'Intel', packageType: 'BGA-132/304' })!,
    parseFlashDataRecord({ partNumber: 'PN_HYBRID', brand: 'Micron', packageType: 'BGA-132 / LGA-110' })!,
    parseFlashDataRecord({ partNumber: 'PN_TSOP', brand: 'Samsung', packageType: 'TSOP-48' })!,
  ];

  assert.deepEqual(
    filterNandRecords(sampleRecords, { query: '', brand: 'all', cellType: 'all', packageType: 'BGA-63', controller: 'all' }).map((r) => r.partNumber),
    ['PN_BGA63'],
  );
  assert.deepEqual(
    filterNandRecords(sampleRecords, { query: '', brand: 'all', cellType: 'all', packageType: 'BGA-304', controller: 'all' }).map((r) => r.partNumber),
    ['PN_DUAL'],
  );
  assert.deepEqual(
    filterNandRecords(sampleRecords, { query: '', brand: 'all', cellType: 'all', packageType: 'LGA-110', controller: 'all' }).map((r) => r.partNumber),
    ['PN_HYBRID'],
  );
  assert.equal(
    filterNandRecords(sampleRecords, { query: '', brand: 'all', cellType: 'all', packageType: 'BGA', controller: 'all' }).length,
    4,
  );
});

test('computeNandDensityMetrics, formatNandDescriptor, and multi-token spec search work accurately', () => {
  const micronN58r = {
    ...parseFlashDataRecord({
      partNumber: 'MT29F1T08GBLDH',
      brand: 'Micron',
      flashCapacity: '128GB',
      flashUnit: 'QLC',
      flashProcess: 'N58R',
      flashCs: 1,
      flashDie: 1,
      flashController: 'SM3271AB, MAP1202',
    })!,
    layerCount: 232,
    generation: 'RG',
    dieDensity: '1 Tb (128 GB)',
  };

  const metrics = computeNandDensityMetrics(micronN58r);
  assert.equal(metrics.layerProcessLabel, '232L(N58R)');
  assert.equal(metrics.perCeShort, '1024Gb/CE');
  assert.equal(metrics.perDieShort, '1024Gb/Die');
  assert.equal(metrics.perCeDisplay, '1024 Gb/CE (128 GB)');
  assert.equal(metrics.perDieDisplay, '1024 Gb/Die (128 GB)');
  assert.equal(formatNandDescriptor(micronN58r), 'Micron 232L(N58R) QLC 1024Gb/CE 1024Gb/Die');
  assert.equal(formatCompactNandSpec(micronN58r), '232L(N58R) · QLC · 1024Gb/CE · 1024Gb/Die');

  const multiTokenMatches = filterNandRecords([micronN58r], {
    query: 'micron 232l(n58r) qlc 1024gb/ce',
    brand: 'all',
    cellType: 'all',
    packageType: 'all',
    controller: 'all',
  });
  assert.equal(multiTokenMatches.length, 1);

  const suggestions = getNandSearchSuggestions([micronN58r], 'N58R');
  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].matchType, 'Arsitektur');
  assert.ok(suggestions[0].matchValue.includes('232L(N58R)'));

  assert.equal(findNandsByController([micronN58r], 'SM3271AB').length, 1);
  assert.equal(findNandsByController([micronN58r], 'SM 3271AB').length, 1);
});

test('classifyControllerSpec and buildControllerCompatibilityIndex assign SATA, M.2 NVMe, USB, and generation accurately', () => {
  const map1602 = classifyControllerSpec('MAP1602');
  assert.equal(map1602.interfaceCategory, 'M.2 NVMe');
  assert.ok(map1602.generation.includes('PCIe 4.0'));

  const map1202 = classifyControllerSpec('MAP1202');
  assert.equal(map1202.interfaceCategory, 'M.2 NVMe');
  assert.ok(map1202.generation.includes('PCIe 3.0'));

  const sm2258xt = classifyControllerSpec('SM2258XT');
  assert.equal(sm2258xt.interfaceCategory, 'SATA');
  assert.ok(sm2258xt.generation.includes('SATA III'));

  const jmf612 = classifyControllerSpec('JMF612');
  assert.equal(jmf612.interfaceCategory, 'SATA');
  assert.ok(jmf612.generation.includes('SATA II'));

  const sm2320 = classifyControllerSpec('SM2320');
  assert.equal(sm2320.interfaceCategory, 'USB Flash');
  assert.ok(sm2320.generation.includes('Gen 2x2'));

  const sm3271ab = classifyControllerSpec('SM3271AB');
  assert.equal(sm3271ab.interfaceCategory, 'USB Flash');
  assert.ok(sm3271ab.generation.includes('USB 3.0'));

  const cbm2199 = classifyControllerSpec('CBM2199E');
  assert.equal(cbm2199.interfaceCategory, 'USB Flash');
  assert.ok(cbm2199.generation.includes('USB 2.0'));

  const inic6081 = classifyControllerSpec('INIC6081');
  assert.equal(inic6081.interfaceCategory, 'USB-SATA Bridge');

  const sm2232 = classifyControllerSpec('SM2232');
  assert.equal(sm2232.interfaceCategory, 'PATA / IDE');

  const rec = parseFlashDataRecord({
    partNumber: 'TEST_CTRL_SPEC',
    brand: 'Micron',
    flashController: 'MAP1602, PS3111, SM3281BB',
  })!;
  const index = buildControllerCompatibilityIndex([rec]);
  const mapEntry = index.find((c) => c.name === 'MAP1602');
  assert.equal(mapEntry?.interfaceCategory, 'M.2 NVMe');
  assert.equal(mapEntry?.shortLabel, 'M.2 NVMe · PCIe 4.0');

  assert.equal(map1602.cacheType, 'DRAM-less (HMB)');
  assert.equal(map1602.formFactor, 'M.2 2280 / 2242 NVMe');
  assert.equal(map1602.maxNandSize, '4 TB');
  assert.equal(map1602.maxNandSizeGb, 4096);
  assert.equal(classifyControllerSpec('SM2258').cacheType, 'External DRAM');
  assert.equal(classifyControllerSpec('SM2258').maxNandSize, '2 TB');
  assert.equal(sm2258xt.cacheType, 'DRAM-less');
  assert.equal(cbm2199.maxNandSize, '128 GB');
  assert.equal(sm2320.maxNandSize, '4 TB');

  const summary = summarizeControllerProperties(['MAP1602', 'PS3111', 'SM3281BB']);
  assert.equal(summary.total, 3);
  assert.deepEqual(
    summary.interfaceCounts.map((i) => i.category),
    ['M.2 NVMe', 'SATA', 'USB Flash'],
  );
  assert.ok(summary.vendors.includes('Maxio'));
  assert.ok(summary.cacheTypes.includes('DRAM-less (HMB)'));
  assert.ok(summary.formFactors.includes('M.2 2280 / 2242 NVMe'));
  assert.equal(summary.maxNandSize, '4 TB');
  assert.equal(summary.nandSizeRange, '512 GB – 4 TB');

  // Realtek SSD controllers
  const rts5735 = classifyControllerSpec('RTS5735DL');
  assert.equal(rts5735.vendor, 'Realtek');
  assert.equal(rts5735.interfaceCategory, 'SATA');
  assert.equal(rts5735.maxNandSize, '2 TB');
  assert.equal(rts5735.cacheType, 'DRAM-less');

  const rts5762 = classifyControllerSpec('RTS5762');
  assert.equal(rts5762.interfaceCategory, 'M.2 NVMe');
  assert.ok(rts5762.generation.includes('PCIe 3.0'));
  assert.equal(rts5762.cacheType, 'External DRAM');
  assert.equal(rts5762.maxNandSize, '2 TB');

  const rts5765 = classifyControllerSpec('RTS5765DL');
  assert.equal(rts5765.interfaceCategory, 'M.2 NVMe');
  assert.ok(rts5765.generation.includes('PCIe 3.0'));
  assert.equal(rts5765.cacheType, 'DRAM-less (HMB)');
  assert.equal(rts5765.maxNandSize, '2 TB');

  const rts5766 = classifyControllerSpec('RTS5766DL');
  assert.ok(rts5766.generation.includes('PCIe 3.0'));
  assert.equal(rts5766.cacheType, 'DRAM-less (HMB)');

  const rts5772 = classifyControllerSpec('RTS5772DL');
  assert.equal(rts5772.interfaceCategory, 'M.2 NVMe');
  assert.ok(rts5772.generation.includes('PCIe 4.0'));
  assert.equal(rts5772.cacheType, 'DRAM-less (HMB)');
  assert.equal(rts5772.maxNandSize, '2 TB');

  const rts5782 = classifyControllerSpec('RTS5782');
  assert.equal(rts5782.interfaceCategory, 'M.2 NVMe');
  assert.ok(rts5782.generation.includes('PCIe 5.0'));
  assert.equal(rts5782.cacheType, 'External DRAM');
  assert.equal(rts5782.maxNandSize, '4 TB');

  const b58rChip = parseFlashDataRecord({
    partNumber: 'MT29F1T08EBLCH',
    brand: 'Micron',
    flashProcess: 'B58R',
    flashType: 'TLC',
    flashCapacity: '128',
    flashUnit: 'GB',
  })!;
  const enrichedB58r = enrichControllersWithRealtek(b58rChip);
  assert.ok(enrichedB58r.controllers.includes('RTS5772DL'));
  assert.ok(enrichedB58r.controllers.includes('RTS5782'));
  assert.ok(!enrichedB58r.controllers.includes('RTS5731'));

  // RayMX SSD controllers
  const rm1135 = classifyControllerSpec('RM1135');
  assert.equal(rm1135.vendor, 'RayMX');
  assert.equal(rm1135.interfaceCategory, 'SATA');
  assert.ok(rm1135.generation.includes('SATA III'));
  assert.equal(rm1135.cacheType, 'DRAM-less');
  assert.equal(rm1135.maxNandSize, '2 TB');

  const rm1132 = classifyControllerSpec('RM1132');
  assert.equal(rm1132.vendor, 'RayMX');
  assert.equal(rm1132.maxNandSize, '1 TB');

  const b27aChip = parseFlashDataRecord({
    partNumber: 'MT29F1T08EEHBF',
    brand: 'Micron',
    flashProcess: 'B27A',
    flashType: 'TLC',
    flashCapacity: '128',
    flashUnit: 'GB',
  })!;
  const enrichedB27a = enrichControllersWithRayMx(b27aChip);
  assert.ok(enrichedB27a.controllers.includes('RM1135'));
  assert.ok(enrichedB27a.controllers.includes('RM1135T'));
  assert.ok(!enrichedB27a.controllers.includes('RM1132'));
});





