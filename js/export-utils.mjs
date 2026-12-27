// Offline Blob Download Helpers & Strict Whitelist JSON State Importer for DetergentLabel Local v1.0.1
import {
  ANNEX_VII_A_18_CLASSES, ANNEX_VII_A_4_IRRESPECTIVE, INGREDIENT_ROLES,
  MARKETS, PRODUCT_TYPES, createBlankState
} from './catalog.mjs';
import { SUPPORTED_LANGUAGES } from './i18n.mjs';

const ENUM_WHITELISTS = {
  market: new Set(MARKETS.map((m) => m.id)),
  productType: new Set(PRODUCT_TYPES.map((p) => p.id)),
  primaryLang: new Set(SUPPORTED_LANGUAGES),
  secondaryLang: new Set(['none', ...SUPPORTED_LANGUAGES]),
  proofPaper: new Set(['A4', 'LETTER']),
  doseUnit: new Set(['ml', 'g', 'tablets']),
  dwDoseUnit: new Set(['tablets', 'g', 'ml']),
  cycleMode: new Set(['1_cycle', '2_cycle'])
};
const VALID_ING_ROLES = new Set(INGREDIENT_ROLES.map((r) => r.id));
const VALID_ANNEX_CLASSES = new Set(['none', ...ANNEX_VII_A_18_CLASSES, ...ANNEX_VII_A_4_IRRESPECTIVE]);

export const STRING_KEYS = [
  'skuId', 'productName', 'tradeName', 'market', 'productType',
  'primaryLang', 'secondaryLang', 'labelWidthMm', 'labelHeightMm', 'proofPaper',
  'responsibleName', 'responsibleAddress', 'responsiblePhone',
  'medicalAddress', 'medicalEmail', 'medicalPhone', 'publicWebsiteUrl', 'instructionsNote',
  'netQty', 'doseUnit', 'densityGPerMl', 'claimedWashes', 'phosphorusContentPct',
  'cycleMode', 'cupCapacity', 'cupMarkingsNote',
  'doseSoftLight', 'doseSoftNormal', 'doseSoftHeavy',
  'doseMedLight', 'doseMedNormal', 'doseMedHeavy',
  'doseHardLight', 'doseHardNormal', 'doseHardHeavy',
  'dwDoseQty', 'dwDoseUnit', 'dwTabletWeightG', 'dwWaterNote'
];

export const BOOL_KEYS = ['includeQr', 'hasMeasuringCup'];
const ING_KEYS = ['annexClass', 'role', 'pct', 'iupac', 'inci', 'cas', 'pheur'];

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function sanitizeFilename(name) {
  const clean = String(name || 'detergentlabel').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return (clean || 'detergentlabel').slice(0, 48);
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadPdfBytes(bytes, filename) { triggerBlobDownload(new Blob([bytes], { type: 'application/pdf' }), filename); }
export function downloadSvgFile(svgText, filename) { triggerBlobDownload(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }), filename); }
export function downloadHtmlFile(htmlText, filename) { triggerBlobDownload(new Blob([htmlText], { type: 'text/html;charset=utf-8' }), filename); }
export function downloadJsonFile(obj, filename) { triggerBlobDownload(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8' }), filename); }
export function downloadCsvText(csvText, filename) { triggerBlobDownload(new Blob([csvText], { type: 'text/csv;charset=utf-8' }), filename); }

export function parseImportedDetergentJson(rawText) {
  let doc;
  try { doc = JSON.parse(rawText); } catch { throw new Error('Invalid JSON syntax.'); }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc) || Object.keys(doc).length === 0) {
    throw new Error('Empty or non-object JSON rejected. Prior workbench state preserved.');
  }
  if (doc.format !== 'detergentlabel-local-v1') {
    throw new Error('Unsupported JSON format (expected "detergentlabel-local-v1").');
  }
  if (!doc.state || typeof doc.state !== 'object' || Array.isArray(doc.state) || Object.keys(doc.state).length === 0) {
    throw new Error('Missing or empty "state" object.');
  }
  const src = doc.state;
  const allowed = new Set([...STRING_KEYS, ...BOOL_KEYS, 'ingredients']);
  for (const k of Object.keys(src)) {
    if (!allowed.has(k)) throw new Error(`Unknown state property "${k}".`);
  }
  const out = createBlankState();
  for (const k of STRING_KEYS) {
    if (src[k] !== undefined) {
      if (typeof src[k] !== 'string' && typeof src[k] !== 'number') throw new Error(`Field "${k}" must be a scalar string or number.`);
      const val = String(src[k]).trim();
      if (ENUM_WHITELISTS[k] && !ENUM_WHITELISTS[k].has(val)) {
        throw new Error(`Invalid enum value "${val}" for field "${k}".`);
      }
      out[k] = val;
    }
  }
  for (const k of BOOL_KEYS) {
    if (src[k] !== undefined) {
      if (typeof src[k] !== 'boolean') throw new Error(`Field "${k}" must be a strict boolean.`);
      out[k] = src[k];
    }
  }
  if (src.ingredients !== undefined) {
    if (!Array.isArray(src.ingredients)) throw new Error('"ingredients" must be an array.');
    out.ingredients = src.ingredients.map((item, idx) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`Ingredient row #${idx + 1} must be an object.`);
      for (const ik of Object.keys(item)) {
        if (!ING_KEYS.includes(ik)) throw new Error(`Unknown ingredient property "${ik}" at row #${idx + 1}.`);
      }
      const clean = {};
      for (const ik of ING_KEYS) {
        const v = item[ik];
        if (v !== undefined && typeof v !== 'string' && typeof v !== 'number') {
          throw new Error(`Ingredient "${ik}" at row #${idx + 1} must be string/number.`);
        }
        clean[ik] = v === undefined ? '' : String(v).trim();
      }
      if (clean.role !== '' && !VALID_ING_ROLES.has(clean.role)) {
        throw new Error(`Invalid ingredient role "${clean.role}" at row #${idx + 1}.`);
      }
      if (clean.annexClass !== '' && !VALID_ANNEX_CLASSES.has(clean.annexClass)) {
        throw new Error(`Invalid ingredient annexClass "${clean.annexClass}" at row #${idx + 1}.`);
      }
      if (!clean.role) clean.role = 'standard';
      if (!clean.annexClass) clean.annexClass = 'none';
      return clean;
    });
  }
  return out;
}
