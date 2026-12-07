import { youtubeEmbedUrl } from '@/lib/youtube';

export type CatalogDraft = {
  id: string;
  name: string;
  region: string;
  woreda: string;
  craft: string;
  bio: string;
  payout: string;
  sku: string;
  product: string;
  price: string;
  income: string;
  videoUrl: string;
  createdAt: string;
};

const TEMPLATE = [
  'artisan_name,region,woreda,craft,story,payout,sku,product,price_etb,artisan_income_etb,youtube_url',
  'Hana Tesfaye,Amhara,Gondar Zuria,Handwoven cotton,"I learned to weave beside my grandmother.",Telebirr ending 4821,TXT-NEW-01,Gondar stripe scarf,1850,740,',
  'Mekdes Alemu,Oromia,Bishoftu,Traditional pottery,"Our family has shaped local clay for generations.",CBE ending 1904,POT-NEW-02,Hand-thrown coffee set,2400,960,',
].join('\r\n');

export function catalogCsvTemplate() {
  return TEMPLATE;
}

function parseRecords(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell.length === 0) quoted = true;
    else if (char === ',') { row.push(cell.trim()); cell = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some(value => value !== '')) records.push(row);
      row = []; cell = '';
    } else cell += char;
  }
  if (quoted) throw new Error('CSV has an opening quote with no matching closing quote.');
  row.push(cell.trim());
  if (row.some(value => value !== '')) records.push(row);
  return records;
}

const normalizeHeader = (header: string) => header.trim().toLowerCase().replace(/[\s-]+/g, '_');

export function parseCatalogCsv(input: string, firstSerial: number): CatalogDraft[] {
  const records = parseRecords(input);
  if (records.length < 2) throw new Error('Add a header row and at least one product row.');
  if (records.length > 101) throw new Error('Import up to 100 products at a time.');
  const headers = records[0].map(normalizeHeader);
  const find = (...names: string[]) => headers.findIndex(header => names.includes(header));
  const columns = {
    name: find('artisan_name', 'artisan'), region: find('region'), woreda: find('woreda', 'town'),
    craft: find('craft', 'craft_tradition'), bio: find('story', 'bio'), payout: find('payout', 'payout_account'),
    sku: find('sku', 'product_sku'), product: find('product', 'product_name'),
    price: find('price_etb', 'retail_price_etb', 'price'), income: find('artisan_income_etb', 'income_etb', 'income'),
    videoUrl: find('youtube_url', 'youtube_link', 'video_url'),
  };
  const required = ['name', 'craft', 'sku', 'product', 'price', 'income'] as const;
  const missing = required.filter(key => columns[key] < 0);
  if (missing.length) throw new Error(`Missing required columns: ${missing.join(', ')}. Download the CSV template for the expected headers.`);

  const errors: string[] = [];
  const drafts = records.slice(1).map((cells, index): CatalogDraft | null => {
    const rowNumber = index + 2;
    const value = (key: keyof typeof columns) => columns[key] < 0 ? '' : (cells[columns[key]] || '').trim();
    const name = value('name'), craft = value('craft'), sku = value('sku'), product = value('product');
    const price = Number(value('price')), income = Number(value('income'));
    if (!name || !craft || !sku || !product) errors.push(`Row ${rowNumber}: artisan, craft, SKU, and product are required.`);
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(income) || income <= 0 || income > price) errors.push(`Row ${rowNumber}: enter a positive price and artisan income no higher than the price.`);
    const videoUrl = value('videoUrl');
    if (videoUrl && !youtubeEmbedUrl(videoUrl)) errors.push(`Row ${rowNumber}: use a valid YouTube video link or leave youtube_url blank.`);
    if (!name || !craft || !sku || !product || !Number.isFinite(price) || price <= 0 || !Number.isFinite(income) || income <= 0 || income > price || (videoUrl && !youtubeEmbedUrl(videoUrl))) return null;
    return {
      id: `TZT-${String(firstSerial + index).padStart(4, '0')}`, name,
      region: value('region') || 'Ethiopia', woreda: value('woreda'), craft,
      bio: value('bio'), payout: value('payout'), sku, product,
      price: String(price), income: String(income), videoUrl, createdAt: new Date().toISOString(),
    };
  });
  if (errors.length) throw new Error(errors.slice(0, 5).join(' ') + (errors.length > 5 ? ` And ${errors.length - 5} more row errors.` : ''));
  return drafts.filter((draft): draft is CatalogDraft => draft !== null);
}
