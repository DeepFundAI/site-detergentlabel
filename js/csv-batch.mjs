// Strict Zero-Dependency RFC-4180 Batch CSV Parser & Batch PDF Exporter (<= 100 SKUs)
// STRICT: Rejects unclosed quotes, trailing chars after closing quote, bad booleans, >100 rows, or any non-compliant SKU
import { createBlankState } from './catalog.mjs';
import { buildLabelLayout } from './geometry.mjs';
import { generateBatchLabelPdf } from './cmyk-pdf.mjs';

export const MAX_BATCH_ROWS = 100;

export const BATCH_CSV_COLUMNS = [
  'sku_id', 'product_name', 'trade_name', 'market', 'product_type',
  'primary_lang', 'secondary_lang', 'label_width_mm', 'label_height_mm',
  'responsible_name', 'responsible_address', 'responsible_phone',
  'medical_address', 'medical_email', 'medical_phone', 'public_website_url',
  'include_qr', 'net_qty', 'dose_unit', 'density_g_ml', 'claimed_washes',
  'phosphorus_pct', 'cycle_mode', 'has_cup', 'cup_capacity', 'cup_markings',
  'dose_soft_light', 'dose_soft_normal', 'dose_soft_heavy',
  'dose_med_light', 'dose_med_normal', 'dose_med_heavy',
  'dose_hard_light', 'dose_hard_normal', 'dose_hard_heavy',
  'dw_dose_qty', 'dw_dose_unit', 'dw_tablet_weight_g', 'dw_water_note',
  'ingredients_spec'
];

// Compact ingredient notation: class|role|pct|iupac|inci|cas|pheur separated by ';'
export function parseIngredientsSpec(specStr) {
  const s = String(specStr || '').trim();
  if (!s) return [];
  return s.split(';').map((chunk) => chunk.trim()).filter(Boolean).map((chunk) => {
    const parts = chunk.split('|').map((p) => p.trim());
    return {
      annexClass: parts[0] || 'none',
      role: parts[1] || 'standard',
      pct: parts[2] || '',
      iupac: parts[3] || '',
      inci: parts[4] || '',
      cas: parts[5] || '',
      pheur: parts[6] || ''
    };
  });
}

export function parseCsvMatrix(rawText) {
  const text = String(rawText ?? '').replace(/^\uFEFF/, '');
  if (!text.trim()) return { ok: false, fatalError: 'CSV input is empty.', rows: [] };
  const rows = [];
  let row = [], cell = '', inQuotes = false, justClosedQuote = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i += 1; }
        else { inQuotes = false; justClosedQuote = true; }
      } else {
        cell += ch;
      }
      continue;
    }
    if (justClosedQuote) {
      if (ch === ',') { row.push(cell); cell = ''; justClosedQuote = false; continue; }
      if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; justClosedQuote = false; continue; }
      if (ch === '\r') {
        if (text[i + 1] === '\n') i += 1;
        row.push(cell); rows.push(row); row = []; cell = ''; justClosedQuote = false; continue;
      }
      return { ok: false, fatalError: `Malformed RFC-4180 CSV: unexpected character "${ch}" after closing double-quote.`, rows: [] };
    }
    if (ch === '"') {
      if (cell.length > 0) return { ok: false, fatalError: 'Malformed RFC-4180 CSV: bare double-quote inside unquoted field.', rows: [] };
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell); cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else if (ch === '\n') {
      row.push(cell); rows.push(row); row = []; cell = '';
    } else {
      cell += ch;
    }
  }
  if (inQuotes) return { ok: false, fatalError: 'Malformed RFC-4180 CSV: unclosed double-quote.', rows: [] };
  if (cell.length > 0 || row.length > 0 || justClosedQuote) { row.push(cell); rows.push(row); }
  return { ok: true, fatalError: '', rows: rows.filter((r) => r.some((v) => v.trim() !== '')) };
}

function parseStrictBool(raw, fieldName, rowErrors) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'true' || s === '1' || s === 'yes') return true;
  if (s === 'false' || s === '0' || s === 'no' || s === '') return false;
  rowErrors.push({ code: 'INVALID_BOOL', field: fieldName, msg: `Column "${fieldName}" expects true/false (got "${raw}").` });
  return false;
}

export function parseBatchCsv(rawText) {
  const mat = parseCsvMatrix(rawText);
  if (!mat.ok) return { ok: false, fatalError: mat.fatalError, rows: [] };
  if (mat.rows.length < 2) return { ok: false, fatalError: 'CSV must include header row and at least one SKU row.', rows: [] };

  const headers = mat.rows[0].map((h) => h.trim().toLowerCase());
  const seenHeaders = new Set();
  const dupHeaders = [];
  for (const h of headers) {
    if (!h || seenHeaders.has(h)) dupHeaders.push(h || '(empty)');
    seenHeaders.add(h);
  }
  if (dupHeaders.length) {
    return { ok: false, fatalError: `DUPLICATE_CSV_HEADER: Duplicate or empty CSV header column(s): ${[...new Set(dupHeaders)].join(', ')}`, rows: [] };
  }
  const allowedCols = new Set(BATCH_CSV_COLUMNS);
  const unknownCols = headers.filter((h) => !allowedCols.has(h));
  if (unknownCols.length) {
    return { ok: false, fatalError: `UNKNOWN_CSV_COLUMN: Unrecognized or misspelled CSV header column(s): ${unknownCols.join(', ')}`, rows: [] };
  }
  const requiredCols = ['sku_id', 'product_name', 'market', 'product_type', 'responsible_name', 'public_website_url', 'ingredients_spec'];
  const missing = requiredCols.filter((c) => !headers.includes(c));
  if (missing.length) return { ok: false, fatalError: `Missing required CSV columns: ${missing.join(', ')}`, rows: [] };

  const dataRows = mat.rows.slice(1);
  if (dataRows.length > MAX_BATCH_ROWS) {
    return { ok: false, fatalError: `Row count (${dataRows.length}) exceeds maximum limit of ${MAX_BATCH_ROWS} SKUs.`, rows: [] };
  }

  const parsedRows = dataRows.map((cols, idx) => {
    const rec = {};
    headers.forEach((h, ci) => { rec[h] = (cols[ci] ?? '').trim(); });
    const preErrors = [];
    if (cols.length !== headers.length) {
      preErrors.push({
        code: 'COLUMN_COUNT_MISMATCH',
        field: 'csv',
        msg: `Row #${idx + 1} has ${cols.length} column(s) but header defines ${headers.length} column(s).`
      });
    }
    const st = {
      ...createBlankState(),
      skuId: rec.sku_id || '',
      productName: rec.product_name || '',
      tradeName: rec.trade_name || '',
      market: rec.market || 'EU-EEA',
      productType: rec.product_type || 'laundry_heavy',
      primaryLang: rec.primary_lang || 'EN',
      secondaryLang: rec.secondary_lang || 'none',
      labelWidthMm: rec.label_width_mm || '120',
      labelHeightMm: rec.label_height_mm || '175',
      responsibleName: rec.responsible_name || '',
      responsibleAddress: rec.responsible_address || '',
      responsiblePhone: rec.responsible_phone || '',
      medicalAddress: rec.medical_address || '',
      medicalEmail: rec.medical_email || '',
      medicalPhone: rec.medical_phone || '',
      publicWebsiteUrl: rec.public_website_url || '',
      includeQr: parseStrictBool(rec.include_qr, 'include_qr', preErrors),
      netQty: rec.net_qty || '',
      doseUnit: rec.dose_unit || 'ml',
      densityGPerMl: rec.density_g_ml || '1.04',
      claimedWashes: rec.claimed_washes || '',
      phosphorusContentPct: rec.phosphorus_pct ?? '',
      cycleMode: rec.cycle_mode || '1_cycle',
      hasMeasuringCup: parseStrictBool(rec.has_cup, 'has_cup', preErrors),
      cupCapacity: rec.cup_capacity || '',
      cupMarkingsNote: rec.cup_markings || '',
      doseSoftLight: rec.dose_soft_light || '',
      doseSoftNormal: rec.dose_soft_normal || '',
      doseSoftHeavy: rec.dose_soft_heavy || '',
      doseMedLight: rec.dose_med_light || '',
      doseMedNormal: rec.dose_med_normal || '',
      doseMedHeavy: rec.dose_med_heavy || '',
      doseHardLight: rec.dose_hard_light || '',
      doseHardNormal: rec.dose_hard_normal || '',
      doseHardHeavy: rec.dose_hard_heavy || '',
      dwDoseQty: rec.dw_dose_qty || '1',
      dwDoseUnit: rec.dw_dose_unit || 'tablets',
      dwTabletWeightG: rec.dw_tablet_weight_g || '18',
      dwWaterNote: rec.dw_water_note || '',
      ingredients: parseIngredientsSpec(rec.ingredients_spec)
    };
    const layout = buildLabelLayout(st);
    const errors = [...preErrors, ...layout.errors];
    return { rowNum: idx + 1, skuId: st.skuId || `ROW-${idx + 1}`, ok: errors.length === 0, errors, warnings: layout.warnings, layout };
  });

  const allOk = parsedRows.every((r) => r.ok);
  return { ok: allOk, fatalError: '', rows: parsedRows };
}

export function exportBatchPdfFromCsv(rawText) {
  const parsed = parseBatchCsv(rawText);
  if (!parsed.ok) return { ...parsed, pdfBytes: null };
  const pdfBytes = generateBatchLabelPdf(parsed.rows.map((r) => r.layout));
  return { ...parsed, pdfBytes };
}

function csvEsc(v) {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function csvRow(obj) {
  return BATCH_CSV_COLUMNS.map((c) => csvEsc(obj[c] ?? '')).join(',');
}

export const SAMPLE_BATCH_CSV = [
  BATCH_CSV_COLUMNS.join(','),
  csvRow({
    sku_id: 'EU-LAUND-01', product_name: 'NordicClean Bio Liquid', trade_name: 'NordicClean Alpine',
    market: 'EU-EEA', product_type: 'laundry_heavy', primary_lang: 'EN', secondary_lang: 'DE',
    label_width_mm: '125', label_height_mm: '180',
    responsible_name: 'NordicClean GmbH', responsible_address: 'Hafenstrasse 42, 20457 Hamburg, DE', responsible_phone: '+49 40 5550 1820',
    medical_address: 'Hafenstrasse 42, Hamburg', medical_email: 'med@nordicclean.example', medical_phone: '+49 40 5550 1899',
    public_website_url: 'https://www.nordicclean.example/ing/01', include_qr: 'true',
    net_qty: '1500', dose_unit: 'ml', density_g_ml: '1.04', claimed_washes: '30', phosphorus_pct: '0.18',
    cycle_mode: '2_cycle', has_cup: 'true', cup_capacity: '90', cup_markings: '40/50/65 ml',
    dose_soft_light: '30', dose_soft_normal: '40', dose_soft_heavy: '60',
    dose_med_light: '35', dose_med_normal: '50', dose_med_heavy: '75',
    dose_hard_light: '50', dose_hard_normal: '65', dose_hard_heavy: '90',
    ingredients_spec: 'none|standard|65|Water|AQUA|7732-18-5|Aqua;anionic_surfactants|standard|11.5|Sodium laureth sulfate|SODIUM LAURETH SULFATE|68891-38-3|;non_ionic_surfactants|standard|7.5|Laureth-7|LAURETH-7|68213-23-0|;enzymes|standard|0.4|Subtilisin|SUBTILISIN|9014-01-1|;perfumes|perfume|0.3|Alpine blend|PARFUM||;none|preservative|0.08|2-Phenoxyethanol|PHENOXYETHANOL|122-99-6|;none|allergen|0.025|Linalool|Linalool|78-70-6|'
  }),
  csvRow({
    sku_id: 'UK-DW-02', product_name: 'ThamesSpark Dishwasher Tabs', trade_name: 'ThamesSpark Lemon',
    market: 'UK-GB', product_type: 'dishwasher_auto', primary_lang: 'EN', secondary_lang: 'none',
    label_width_mm: '115', label_height_mm: '150',
    responsible_name: 'ThamesSpark Ltd', responsible_address: '18 Riverside Way, Reading, UK', responsible_phone: '+44 118 496 0210',
    medical_address: '18 Riverside Way, Reading', medical_email: 'med@thamesspark.example', medical_phone: '+44 118 496 0299',
    public_website_url: 'https://www.thamesspark.example/ing/02', include_qr: 'true',
    net_qty: '40', dose_unit: 'tablets', density_g_ml: '1.0', claimed_washes: '40', phosphorus_pct: '0.6',
    cycle_mode: '1_cycle', has_cup: 'false',
    dw_dose_qty: '1', dw_dose_unit: 'tablets', dw_tablet_weight_g: '18', dw_water_note: 'Soft/Med/Hard: 1 tab + salt',
    ingredients_spec: 'none|standard|45|Sodium carbonate|SODIUM CARBONATE|497-19-8|;oxygen_based_bleaching_agents|standard|16|Sodium carbonate peroxide|SODIUM CARBONATE PEROXIDE|15630-89-4|;non_ionic_surfactants|standard|4.2|Fatty alcohol alkoxylate|C12-15 PARETH-5|68131-39-5|;enzymes|standard|0.8|Alpha-amylase|AMYLASE|9000-90-2|;none|allergen|0.02|Limonene|Limonene|5989-27-5|'
  }),
  csvRow({
    sku_id: 'EU-SURF-03', product_name: 'ClairMaison Surface Spray', trade_name: 'ClairMaison Citrus',
    market: 'EU-EEA', product_type: 'general_surface', primary_lang: 'FR', secondary_lang: 'EN',
    label_width_mm: '105', label_height_mm: '140',
    responsible_name: 'ClairMaison SAS', responsible_address: '24 Rue de la Paix, 69002 Lyon, FR', responsible_phone: '+33 4 72 55 01 40',
    medical_address: '24 Rue de la Paix, Lyon', medical_email: 'sds@clairmaison.example', medical_phone: '+33 4 72 55 01 99',
    public_website_url: 'https://www.clairmaison.example/ing/03', include_qr: 'true',
    net_qty: '750', dose_unit: 'ml', density_g_ml: '1.0', phosphorus_pct: '0',
    cycle_mode: '1_cycle', has_cup: 'false',
    ingredients_spec: 'none|standard|93|Water|AQUA|7732-18-5|;non_ionic_surfactants|standard|3.2|Decyl glucoside|DECYL GLUCOSIDE|68515-73-1|;none|preservative|0.09|Sodium benzoate|SODIUM BENZOATE|532-32-1|;none|allergen|0.02|Citrus Limon Peel Oil|Citrus Limon Peel Oil|84929-31-7|'
  })
].join('\n');
