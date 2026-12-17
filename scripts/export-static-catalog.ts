import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlashInfoScraperService } from '../server/scraper';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_FILE = path.join(ROOT_DIR, 'public', 'data', 'nand-catalog.json');

async function exportCatalog(): Promise<void> {
  const scraper = new FlashInfoScraperService();
  try {
    await scraper.runScrapeBatch({ mode: 'manual', batchSize: 12 });
    const records = scraper.getAllRecords();

    fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
    fs.writeFileSync(
      OUTPUT_FILE,
      JSON.stringify({
        generatedAt: new Date().toISOString(),
        total: records.length,
        records,
      }),
      'utf8',
    );

    console.log(`Exported ${records.length} NAND records to ${OUTPUT_FILE}`);
  } finally {
    scraper.stop();
  }
}

void exportCatalog();
