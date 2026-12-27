// Regulation (EC) No 648/2004 Annex VII A/B/C/D + Annex VIa Compliance Rules Engine
// STRICT: Exact integer ppm parsing (zero IEEE-754 boundary drift at 0.2% / 0.01% / 0.5g P / 0.3g P)
import {
  ANNEX_VII_A_18_CLASSES, ANNEX_VII_A_4_IRRESPECTIVE, ANNEX_VII_A_BANDS, ANNEX_VII_C_BANDS,
  LABEL_LIMITS, MARKETS, PRODUCT_TYPES, createBlankState
} from './catalog.mjs';
import { GENERIC_PRESERVATIVE_RE, isKnownAllergenForMarket, matchBannedAllergen } from './allergens.mjs';
import { SUPPORTED_LANGUAGES } from './i18n.mjs';
import { findNonWinAnsiChars } from './winansi.mjs';

const VALID_18 = new Set(ANNEX_VII_A_18_CLASSES);
const VALID_4 = new Set(ANNEX_VII_A_4_IRRESPECTIVE);
const VALID_ROLES = new Set(['standard', 'preservative', 'allergen', 'perfume', 'colorant', 'impurity']);
const VALID_TYPES = new Set(PRODUCT_TYPES.map((p) => p.id));
const VALID_MARKETS = new Set(MARKETS.map((m) => m.id));
const VALID_LANGS = new Set(SUPPORTED_LANGUAGES);
const VALID_DOSE_UNITS = new Set(['ml', 'g', 'tablets']);
const VALID_CYCLE_MODES = new Set(['1_cycle', '2_cycle']);
const VALID_PROOF_PAPERS = new Set(['A4', 'LETTER']);
const FALSE_ENDORSEMENT_RE = /\b(?:eu\s+approved|echa\s+certified|uk\s+government\s+approved|chemical[\s-]*free|100%\s*non[\s-]*toxic|non[\s-]*toxic\s+guaranteed|official\s+eu\s+seal)\b/i;

// Exact decimal string -> integer ppm (1% = 10,000 ppm; 0.2% = 2,000 ppm; 0.01% = 100 ppm)
// Uses integer micro-percent (1% = 1,000,000) internally to prevent any floating-point drift at exact statutory thresholds
export function parsePercentToMicroPct(raw) {
  const s = String(raw ?? '').trim().replace(',', '.');
  if (!/^\d+(?:\.\d+)?$/.test(s)) return null;
  const [intPart, fracPart = ''] = s.split('.');
  if (fracPart.length > 6) return null;
  const padded = (fracPart + '000000').slice(0, 6);
  const microPct = Number(intPart) * 1_000_000 + Number(padded);
  return Number.isSafeInteger(microPct) ? microPct : null;
}

export function parsePercentToPpm(raw) {
  const m = parsePercentToMicroPct(raw);
  return m === null ? null : m / 100;
}

function parsePosNum(raw) {
  const s = String(raw ?? '').trim().replace(',', '.');
  if (!/^\d+(?:\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}

export function classifyAnnexVIIABand(ppm) {
  if (!(ppm > 2000)) return null; // Strictly > 0.2% required, zero 1-ppm dead zone
  if (ppm >= 300000) return 'ge30';
  if (ppm >= 150000) return '15_30';
  if (ppm >= 50000) return '5_15';
  return 'lt5';
}

export function classifyAnnexVIICBand(ppm) {
  if (ppm >= 100000) return 'ge10';
  if (ppm >= 10000) return '1_10';
  if (ppm >= 1000) return '01_1';
  return 'lt01';
}

const POS_INT_RE = /^[1-9]\d*$/;

export function evaluateDetergentCompliance(rawState) {
  const st = { ...createBlankState(), ...(rawState && typeof rawState === 'object' ? rawState : {}) };
  for (const k of Object.keys(st)) if (typeof st[k] === 'string') st[k] = st[k].trim();
  const errors = [], warnings = [];
  const err = (code, field, msg) => errors.push({ code, field, msg });
  const warn = (code, field, msg) => warnings.push({ code, field, msg });

  if (!VALID_MARKETS.has(st.market)) err('INVALID_MARKET', 'market', 'Market must be EU-EEA or UK-GB.');
  if (!VALID_TYPES.has(st.productType)) err('INVALID_PRODUCT_TYPE', 'productType', 'Invalid detergent product type.');
  if (!VALID_LANGS.has(st.primaryLang)) err('INVALID_LANGUAGE', 'primaryLang', 'Primary language must be EN/DE/FR/ES/IT/NL.');
  if (st.secondaryLang !== 'none' && !VALID_LANGS.has(st.secondaryLang)) err('INVALID_LANGUAGE', 'secondaryLang', 'Secondary language must be none or EN/DE/FR/ES/IT/NL.');
  if (!VALID_DOSE_UNITS.has(st.doseUnit)) err('INVALID_UNIT', 'doseUnit', 'Dose unit must be ml, g, or tablets.');
  if (!VALID_DOSE_UNITS.has(st.dwDoseUnit)) err('INVALID_UNIT', 'dwDoseUnit', 'Dishwasher dose unit must be tablets, g, or ml.');
  if (!VALID_CYCLE_MODES.has(st.cycleMode)) err('INVALID_CYCLE_MODE', 'cycleMode', 'Cycle mode must be 1_cycle or 2_cycle.');
  if (!VALID_PROOF_PAPERS.has(st.proofPaper)) err('INVALID_PROOF_PAPER', 'proofPaper', 'Proof paper must be A4 or LETTER.');
  if (st.secondaryLang !== 'none' && st.secondaryLang === st.primaryLang) warn('DUPLICATE_LANG', 'secondaryLang', 'Secondary language equals primary language; bilingual column collapsed.');
  if (st.market === 'UK-GB' && st.primaryLang !== 'EN' && st.secondaryLang !== 'EN') {
    err('UK_ENGLISH_REQUIRED', 'primaryLang', 'UK Assimilated Reg. 648/2004 Art. 11(5) requires English labelling (EN) as primary or secondary language.');
  }

  // Label dimensions in mm
  const wMm = parsePosNum(st.labelWidthMm);
  const hMm = parsePosNum(st.labelHeightMm);
  if (!Number.isFinite(wMm)) err('INVALID_DIMENSIONS', 'labelWidthMm', 'Label width must be a positive number in mm.');
  else if (wMm < LABEL_LIMITS.minWidthMm) err('LABEL_TOO_SMALL', 'labelWidthMm', `Label width must be >= ${LABEL_LIMITS.minWidthMm} mm.`);
  else if (wMm > LABEL_LIMITS.maxWidthMm) err('LABEL_TOO_LARGE', 'labelWidthMm', `Label width must be <= ${LABEL_LIMITS.maxWidthMm} mm.`);
  if (!Number.isFinite(hMm)) err('INVALID_DIMENSIONS', 'labelHeightMm', 'Label height must be a positive number in mm.');
  else if (hMm < LABEL_LIMITS.minHeightMm) err('LABEL_TOO_SMALL', 'labelHeightMm', `Label height must be >= ${LABEL_LIMITS.minHeightMm} mm.`);
  else if (hMm > LABEL_LIMITS.maxHeightMm) err('LABEL_TOO_LARGE', 'labelHeightMm', `Label height must be <= ${LABEL_LIMITS.maxHeightMm} mm.`);

  // Article 11(2) mandatory fields & WinAnsi / false endorsement checks
  const reqFields = [
    ['productName', 'Product name (Art. 11(2)(a))'],
    ['responsibleName', 'Responsible party name (Art. 11(2)(b))'],
    ['responsibleAddress', 'Responsible party full address (Art. 11(2)(b))'],
    ['responsiblePhone', 'Responsible party phone (Art. 11(2)(b))'],
    ['medicalAddress', 'Medical datasheet address (Art. 11(2)(c))'],
    ['medicalPhone', 'Medical datasheet phone (Art. 11(2)(c))'],
    ['publicWebsiteUrl', 'Public Annex VII D ingredient website URL']
  ];
  for (const [fKey, label] of reqFields) {
    if (!st[fKey]) err('REQUIRED_FIELD', fKey, `${label} is required.`);
  }
  if (st.publicWebsiteUrl && !/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(st.publicWebsiteUrl)) {
    err('INVALID_URL', 'publicWebsiteUrl', 'Public Annex VII D website URL must be a valid http(s) URL.');
  } else if (st.includeQr && st.publicWebsiteUrl) {
    const qrByteLen = new TextEncoder().encode(st.publicWebsiteUrl).length;
    if (qrByteLen > 213) {
      err('QR_PAYLOAD_TOO_LONG', 'publicWebsiteUrl', `Public Annex VII D URL is ${qrByteLen} bytes, exceeding QR Code Version 10 ECC-M capacity (max 213 bytes). Shorten the URL or disable QR code.`);
    }
  }
  if (st.medicalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(st.medicalEmail)) {
    err('INVALID_EMAIL', 'medicalEmail', 'Medical contact email format is invalid.');
  }

  const textFields = ['skuId', 'productName', 'tradeName', 'responsibleName', 'responsibleAddress', 'responsiblePhone', 'medicalAddress', 'medicalEmail', 'medicalPhone', 'publicWebsiteUrl', 'instructionsNote', 'cupMarkingsNote', 'dwWaterNote'];
  for (const fKey of textFields) {
    const val = st[fKey];
    if (!val) continue;
    const bad = findNonWinAnsiChars(val);
    if (bad.length) err('NON_WINANSI_CHAR', fKey, `Field "${fKey}" has unsupported non-WinAnsi characters (${bad.join(', ')}).`);
    if (FALSE_ENDORSEMENT_RE.test(val)) err('PROHIBITED_ENDORSEMENT', fKey, `Prohibited false endorsement / misleading claim detected in "${fKey}".`);
  }

  // Ingredients parsing & Annex VII A / C / D computation
  const rawIngs = Array.isArray(st.ingredients) ? st.ingredients : [];
  if (rawIngs.length === 0) err('NO_INGREDIENTS', 'ingredients', 'At least one intentionally added ingredient is required.');

  const classMicroPct = new Map();
  const irrespectiveSet = new Set();
  const preservatives = [];
  const allergensA = [];
  const intentional = [];
  let totalMicroPct = 0;
  let hasPhosphorusClass = false;

  rawIngs.forEach((row, idx) => {
    const r = row && typeof row === 'object' ? row : {};
    const annexClass = String(r.annexClass || 'none').trim();
    const role = String(r.role || 'standard').trim();
    const iupac = String(r.iupac || '').trim();
    const inci = String(r.inci || '').trim();
    const cas = String(r.cas || '').trim();
    const pheur = String(r.pheur || '').trim();
    const microPct = parsePercentToMicroPct(r.pct);
    const ppm = microPct === null ? null : microPct / 100;

    if (!VALID_ROLES.has(role)) err('INVALID_INGREDIENT_ROLE', `ingredients.${idx}`, `Row #${idx + 1}: invalid ingredient role "${role}".`);
    if (annexClass !== 'none' && !VALID_18.has(annexClass) && !VALID_4.has(annexClass)) {
      err('INVALID_ANNEX_CLASS', `ingredients.${idx}`, `Row #${idx + 1}: unknown Annex VII A class "${annexClass}".`);
    }
    if (microPct === null || microPct <= 0 || microPct > 100_000_000) {
      err('INVALID_CONCENTRATION', `ingredients.${idx}`, `Row #${idx + 1}: concentration % must be > 0 and <= 100.`);
      return;
    }
    for (const [subK, subV] of [['iupac', iupac], ['inci', inci], ['cas', cas], ['pheur', pheur]]) {
      const bad = findNonWinAnsiChars(subV);
      if (bad.length) err('NON_WINANSI_CHAR', `ingredients.${idx}.${subK}`, `Row #${idx + 1} (${subK}): non-WinAnsi chars (${bad.join(', ')}).`);
      if (FALSE_ENDORSEMENT_RE.test(subV)) err('PROHIBITED_ENDORSEMENT', `ingredients.${idx}.${subK}`, `Row #${idx + 1}: prohibited claim in "${subK}".`);
    }
    if (!iupac && !inci) err('MISSING_INGREDIENT_NAME', `ingredients.${idx}`, `Row #${idx + 1}: provide at least IUPAC/chemical name or INCI name.`);
    if (role !== 'impurity') totalMicroPct += microPct;

    if (annexClass === 'phosphates' || annexClass === 'phosphonates') hasPhosphorusClass = true;
    if (VALID_18.has(annexClass)) classMicroPct.set(annexClass, (classMicroPct.get(annexClass) || 0) + microPct);
    if (VALID_4.has(annexClass)) irrespectiveSet.add(annexClass);
    if (role === 'perfume' && annexClass === 'none') irrespectiveSet.add('perfumes');

    if (role === 'preservative' || GENERIC_PRESERVATIVE_RE.test(inci || iupac)) {
      const cand = inci || iupac;
      if (!inci || GENERIC_PRESERVATIVE_RE.test(cand)) {
        err('GENERIC_PRESERVATIVE_PROHIBITED', `ingredients.${idx}`, `Row #${idx + 1}: Annex VII A requires specific 1223/2009 Art. 33 INCI name for preservatives (generic "${cand}" is prohibited).`);
      } else {
        preservatives.push(inci);
      }
    }

    let isBannedAllergen = false;
    if (role !== 'impurity') {
      const bannedAny = matchBannedAllergen(inci) || matchBannedAllergen(iupac);
      if (bannedAny) {
        isBannedAllergen = true;
        err('EU_BANNED_FRAGRANCE_ALLERGEN', `ingredients.${idx}`, `Row #${idx + 1}: "${bannedAny.inci}" is prohibited regardless of ingredient role (${bannedAny.reason}).`);
      }
    }

    if (role === 'allergen') {
      const cand = inci || iupac;
      if (!isBannedAllergen) {
        if (!isKnownAllergenForMarket(cand, st.market)) {
          if (st.market === 'UK-GB' && isKnownAllergenForMarket(cand, 'EU-EEA')) {
            warn('UK_NON_24_ALLERGEN', `ingredients.${idx}`, `Row #${idx + 1}: "${cand}" is in EU 2023/1545 (80-list) but not in UK-GB 24-list; verify GB voluntary disclosure.`);
          } else {
            err('UNKNOWN_FRAGRANCE_ALLERGEN', `ingredients.${idx}`, `Row #${idx + 1}: "${cand}" is not on the statutory ${st.market} Annex III fragrance allergen list.`);
          }
        }
      }
      if (ppm > 100) allergensA.push({ inci: cand, ppm });
    }

    if (role !== 'impurity') {
      // Annex VII C/D: allergen <= 0.01% (<=100 ppm) is not separately disclosed as allergenic fragrance
      if (role === 'allergen' && ppm <= 100) return;
      intentional.push({ annexClass, role, ppm, pctStr: String(r.pct), iupac: iupac || inci, inci, cas, pheur, bandC: classifyAnnexVIICBand(ppm) });
    }
  });

  const totalPpm = totalMicroPct / 100;
  if (totalMicroPct > 100_000_000) err('TOTAL_EXCEEDS_100_PCT', 'ingredients', `Sum of ingredient concentrations (${(totalMicroPct / 1_000_000).toFixed(4)}%) exceeds 100%.`);

  // Annex VII A 4 bands aggregation (exact integer microPct -> zero 1-ppm dead zone)
  const annexVIIABands = { ge30: [], '15_30': [], '5_15': [], lt5: [] };
  for (const cls of ANNEX_VII_A_18_CLASSES) {
    const sumMicro = classMicroPct.get(cls) || 0;
    const sumPpm = sumMicro / 100;
    const band = classifyAnnexVIIABand(sumPpm);
    if (band) annexVIIABands[band].push({ classId: cls, ppm: sumPpm });
  }
  const annexVIIAIrrespective = ANNEX_VII_A_4_IRRESPECTIVE.filter((c) => irrespectiveSet.has(c));

  // Global claimedWashes strict positive integer check across ALL product types (incl. general_surface)
  const claimedRaw = String(st.claimedWashes ?? '').trim();
  const claimedValidInt = claimedRaw !== '' && POS_INT_RE.test(claimedRaw);
  const claimedInt = claimedValidInt ? Number(claimedRaw) : NaN;
  if (claimedRaw !== '' && !claimedValidInt) {
    err('INVALID_WASH_COUNT', 'claimedWashes', 'Claimed wash/cycle count must be a positive integer (no 0, negative, decimal, or non-numeric values).');
  }

  // Annex VII B Dosage & Annex VIa Phosphorus Limits
  const isRegulatedP = st.productType === 'laundry_heavy' || st.productType === 'laundry_light' || st.productType === 'dishwasher_auto';
  if (isRegulatedP && st.phosphorusContentPct === '') {
    err('MISSING_PHOSPHORUS_PCT', 'phosphorusContentPct', 'Elemental phosphorus % is required for laundry and automatic dishwasher detergents (Annex VIa).');
  }
  const pPctPpm = st.phosphorusContentPct === '' ? (isRegulatedP ? null : 0) : parsePercentToPpm(st.phosphorusContentPct);
  if (st.phosphorusContentPct !== '' && (pPctPpm === null || pPctPpm > 1_000_000)) {
    err('INVALID_PHOSPHORUS_PCT', 'phosphorusContentPct', 'Elemental phosphorus % must be a valid number between 0 and 100.');
  }
  if (hasPhosphorusClass && pPctPpm === 0) warn('PHOSPHORUS_VERIFY_REQUIRED', 'phosphorusContentPct', 'Formula lists phosphates/phosphonates but elemental P% is 0%; verify Annex VIa total phosphorus per dose.');

  const netQty = parsePosNum(st.netQty);
  const density = parsePosNum(st.densityGPerMl);
  if (!Number.isFinite(netQty) || netQty <= 0) err('INVALID_NET_QTY', 'netQty', 'Net content must be a positive number.');
  if (!Number.isFinite(density) || density <= 0) err('INVALID_DENSITY', 'densityGPerMl', 'Density (g/ml) must be a positive number.');

  let computedWashes = null;
  let phosphorusDoseMg = 0;
  let phosphorusLimitMg = null;
  let laundryUnitBlocked = false;

  if (st.productType === 'laundry_heavy' || st.productType === 'laundry_light') {
    phosphorusLimitMg = 500; // < 0.5 g (500 mg) per hard-water standard load
    if (st.doseUnit === 'tablets') {
      laundryUnitBlocked = true;
      err('LAUNDRY_UNIT_ML_OR_G_ONLY', 'doseUnit', 'Annex VII B requires laundry dosage in millilitres (ml) or grams (g) only; "tablets" is permitted only for automatic dishwasher detergents.');
    }
    const dKeys = ['doseSoftLight', 'doseSoftNormal', 'doseSoftHeavy', 'doseMedLight', 'doseMedNormal', 'doseMedHeavy', 'doseHardLight', 'doseHardNormal', 'doseHardHeavy'];
    const dVals = {};
    for (const dk of dKeys) {
      const v = parsePosNum(st[dk]);
      if (!Number.isFinite(v) || v <= 0) err('INVALID_DOSAGE', dk, `Dosage field "${dk}" must be > 0.`);
      dVals[dk] = v;
    }
    const refWashDose = st.productType === 'laundry_heavy' ? dVals.doseMedNormal : dVals.doseMedLight;
    const refHardDose = st.productType === 'laundry_heavy' ? dVals.doseHardNormal : dVals.doseHardLight;
    if (claimedRaw === '') {
      err('INVALID_WASH_COUNT', 'claimedWashes', 'Standard wash count (medium water 2.5 mmol CaCO3/l) is required for laundry detergents.');
    }
    if (Number.isFinite(netQty) && Number.isFinite(refWashDose) && refWashDose > 0) {
      computedWashes = Math.floor(netQty / refWashDose);
      if (claimedValidInt && claimedInt > computedWashes) {
        err('WASH_COUNT_OVERSTATED', 'claimedWashes', `Claimed ${claimedInt} washes exceeds netQty/refDose = ${computedWashes} standard washes (2.5 mmol CaCO3/l).`);
      }
    }
    if (st.hasMeasuringCup) {
      const cupCap = parsePosNum(st.cupCapacity);
      if (!Number.isFinite(cupCap) || cupCap <= 0) err('INVALID_CUP_CAPACITY', 'cupCapacity', 'Measuring cup capacity must be > 0 when cup is provided.');
      else if (Number.isFinite(refHardDose) && cupCap < refHardDose) warn('CUP_SMALLER_THAN_HARD_DOSE', 'cupCapacity', `Measuring cup (${cupCap} ${st.doseUnit}) is smaller than hard-water dose (${refHardDose} ${st.doseUnit}).`);
      if (!st.cupMarkingsNote) err('REQUIRED_FIELD', 'cupMarkingsNote', 'Measuring cup soft/medium/hard dose markings declaration is required.');
    }
    if (!laundryUnitBlocked && Number.isFinite(refHardDose) && Number.isFinite(density) && pPctPpm !== null) {
      const doseMassG = st.doseUnit === 'ml' ? refHardDose * density : refHardDose;
      phosphorusDoseMg = Math.round(doseMassG * pPctPpm) / 1000;
      if (phosphorusDoseMg >= 500) {
        err('ANNEX_VIA_PHOSPHORUS_EXCEEDED', 'phosphorusContentPct', `Annex VIa VIOLATION: hard-water main-cycle dose delivers ${(phosphorusDoseMg / 1000).toFixed(3)} g elemental P (statutory ceiling < 0.500 g).`);
      }
    }
  } else if (st.productType === 'dishwasher_auto') {
    phosphorusLimitMg = 300; // < 0.3 g (300 mg) per standard 12-place-setting dosage
    const dwQty = parsePosNum(st.dwDoseQty);
    const tabW = parsePosNum(st.dwTabletWeightG);
    if (!Number.isFinite(dwQty) || dwQty <= 0) err('INVALID_DOSAGE', 'dwDoseQty', 'Dishwasher standard dosage must be > 0.');
    if (st.dwDoseUnit === 'tablets' && (!Number.isFinite(tabW) || tabW <= 0)) err('INVALID_DOSAGE', 'dwTabletWeightG', 'Tablet weight (g) is required for tablet dosage.');
    if (!st.dwWaterNote) err('REQUIRED_FIELD', 'dwWaterNote', 'Soft / medium / hard water dosage guidance is required for automatic dishwasher detergents.');

    // Strict dishwasher netQty <-> dwDoseUnit conversion (no blind netQty / dwQty across mismatched units)
    let unitMismatch = false;
    if (st.doseUnit === st.dwDoseUnit) {
      if (Number.isFinite(netQty) && Number.isFinite(dwQty) && dwQty > 0) computedWashes = Math.floor(netQty / dwQty);
    } else if (st.doseUnit === 'g' && st.dwDoseUnit === 'tablets') {
      if (Number.isFinite(netQty) && Number.isFinite(dwQty) && dwQty > 0 && Number.isFinite(tabW) && tabW > 0) {
        computedWashes = Math.floor(netQty / (dwQty * tabW));
      }
    } else {
      unitMismatch = true;
      err('UNIT_MISMATCH', 'dwDoseUnit', `Cannot convert dishwasher net content unit "${st.doseUnit}" to dosage unit "${st.dwDoseUnit}". Use matching units (tablets/tablets, g/g, ml/ml) or net g with tablet dosage + tablet weight.`);
    }
    if (!unitMismatch && computedWashes !== null && claimedValidInt && claimedInt > computedWashes) {
      err('WASH_COUNT_OVERSTATED', 'claimedWashes', `Claimed ${claimedInt} cycles exceeds computed ${computedWashes} cycles.`);
    }
    if (Number.isFinite(dwQty) && pPctPpm !== null) {
      const massG = st.dwDoseUnit === 'tablets' ? (dwQty * (Number.isFinite(tabW) ? tabW : 0)) : (st.dwDoseUnit === 'ml' ? dwQty * (Number.isFinite(density) ? density : 1) : dwQty);
      phosphorusDoseMg = Math.round(massG * pPctPpm) / 1000;
      if (phosphorusDoseMg >= 300) {
        err('ANNEX_VIA_PHOSPHORUS_EXCEEDED', 'phosphorusContentPct', `Annex VIa VIOLATION: 12-place-setting standard dose delivers ${(phosphorusDoseMg / 1000).toFixed(3)} g elemental P (statutory ceiling < 0.300 g).`);
      }
    }
  }

  intentional.sort((a, b) => b.ppm - a.ppm || a.iupac.localeCompare(b.iupac));

  return {
    ok: errors.length === 0, errors, warnings, state: st,
    annexVIIA: {
      bands: annexVIIABands, irrespective: annexVIIAIrrespective,
      preservatives: [...new Set(preservatives)],
      allergens: [...new Map(allergensA.sort((a, b) => b.ppm - a.ppm).map((a) => [a.inci.toLowerCase(), a.inci])).values()]
    },
    annexVIIC: intentional,
    metrics: {
      labelWidthMm: wMm, labelHeightMm: hMm, totalPpm,
      computedWashes, phosphorusDoseMg, phosphorusLimitMg,
      phosphorusPass: phosphorusLimitMg === null ? true : (!laundryUnitBlocked && phosphorusDoseMg < phosphorusLimitMg)
    }
  };
}
