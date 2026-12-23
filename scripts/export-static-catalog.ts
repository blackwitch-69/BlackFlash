import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlashInfoScraperService } from '../server/scraper';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_FILE = path.join(ROOT_DIR, 'public', 'data', 'nand-catalog.json');

const MIN_VALID_RECORDS = 100;

function readExistingCatalogCount(): number {
  if (!fs.existsSync(OUTPUT_FILE)) return 0;
  try {
    const raw = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8')) as { records?: unknown[] };
    return Array.isArray(raw.records) ? raw.records.length : 0;
  } catch {
    return 0;
  }
}

async function exportCatalog(): Promise<void> {
  const existingCount = readExistingCatalogCount();
  const scraper = new FlashInfoScraperService();
  try {
    const { log } = await scraper.runScrapeBatch({ mode: 'manual', batchSize: 12 });
    const records = scraper.getAllRecords();

    if (log.status !== 'ok' || records.length < MIN_VALID_RECORDS) {
      if (existingCount >= MIN_VALID_RECORDS) {
        console.warn(
          `[export:catalog] Keeping existing catalog (${existingCount} records). Refresh skipped: status=${log.status}, fetched=${records.length}. ${log.message}`,
        );
        return;
      }
      throw new Error(
        `Failed to export valid NAND catalog: status=${log.status}, records=${records.length}. ${log.message}`,
      );
    }

    const rtsControllers = new Set<string>();
    const rmControllers = new Set<string>();
    for (const rec of records) {
      for (const ctrl of rec.controllers || []) {
        if (ctrl.startsWith('RTS')) rtsControllers.add(ctrl);
        if (ctrl.startsWith('RM')) rmControllers.add(ctrl);
      }
    }

    fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
    const tempFile = `${OUTPUT_FILE}.tmp`;
    fs.writeFileSync(
      tempFile,
      JSON.stringify({
        generatedAt: new Date().toISOString(),
        total: records.length,
        records,
      }),
      'utf8',
    );
    fs.renameSync(tempFile, OUTPUT_FILE);

    console.log(
      `Exported ${records.length} NAND records (${rtsControllers.size} Realtek, ${rmControllers.size} RayMX controllers) to ${OUTPUT_FILE}`,
    );
  } finally {
    scraper.stop();
  }
}

exportCatalog().catch((error) => {
  console.error('[export:catalog] Error:', error);
  process.exitCode = 1;
});
