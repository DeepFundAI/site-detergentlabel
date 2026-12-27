// Interactive Single-SKU Workbench Controller for DetergentLabel Local v1.0.1
import {
  ANNEX_VII_A_18_CLASSES, ANNEX_VII_A_4_IRRESPECTIVE, ANNEX_VII_C_BANDS,
  INGREDIENT_ROLES, MARKETS, PRESETS, PRODUCT_TYPES, createBlankState
} from './catalog.mjs';
import { COMMON_PRESERVATIVE_INCIS, EU_2023_1545_ALLERGENS_80, UK_GB_ALLERGENS_24 } from './allergens.mjs';
import { LANG_NAMES, SUPPORTED_LANGUAGES } from './i18n.mjs';
import { buildLabelLayout, formatAnnexVIIAString } from './geometry.mjs';
import { generatePrintLabelPdf, generateProofSheetPdf } from './cmyk-pdf.mjs';
import { renderLabelSvg } from './svg-render.mjs';
import { buildAnnexVIIDEntries, generateAnnexVIICPdf, generateAnnexVIIDHtml } from './datasheets.mjs';
import {
  BOOL_KEYS, STRING_KEYS, downloadHtmlFile, downloadJsonFile, downloadPdfBytes,
  downloadSvgFile, escapeHtml, parseImportedDetergentJson, sanitizeFilename
} from './export-utils.mjs';

const $ = (id) => document.getElementById(id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const state = Object.assign(createBlankState(), clone(PRESETS.eu_laundry_heavy));
let currentLayout = null;

function fillSelect(el, items, getVal, getLabel) {
  el.innerHTML = items.map((it) => `<option value="${escapeHtml(getVal(it))}">${escapeHtml(getLabel(it))}</option>`).join('');
}

function populateStaticSelects() {
  fillSelect($('f-market'), MARKETS, (m) => m.id, (m) => m.label);
  fillSelect($('f-productType'), PRODUCT_TYPES, (p) => p.id, (p) => p.label);
  fillSelect($('f-primaryLang'), SUPPORTED_LANGUAGES, (l) => l, (l) => LANG_NAMES[l]);
  fillSelect($('f-secondaryLang'), ['none', ...SUPPORTED_LANGUAGES], (l) => l, (l) => l === 'none' ? 'None (Single Language)' : LANG_NAMES[l]);
  fillSelect($('quick-preservative'), COMMON_PRESERVATIVE_INCIS, (p) => p, (p) => p);
  refreshAllergenQuickPick();
}

function refreshAllergenQuickPick() {
  const list = state.market === 'UK-GB' ? UK_GB_ALLERGENS_24 : EU_2023_1545_ALLERGENS_80;
  fillSelect($('quick-allergen'), list, (a) => a, (a) => a);
}

function syncSelectWithInvalidGuard(el, val) {
  const stale = el.querySelector('option[data-invalid-guard="1"]');
  if (stale) stale.remove();
  const strVal = String(val ?? '');
  const exists = [...el.options].some((o) => o.value === strVal);
  if (!exists) {
    const opt = document.createElement('option');
    opt.value = strVal;
    opt.textContent = `[INVALID: ${strVal}]`;
    opt.dataset.invalidGuard = '1';
    el.insertBefore(opt, el.firstChild);
  }
  el.value = strVal;
}

function syncFormFromState() {
  for (const k of STRING_KEYS) {
    const el = $(`f-${k}`);
    if (!el) continue;
    if (el.tagName === 'SELECT') syncSelectWithInvalidGuard(el, state[k] ?? '');
    else el.value = state[k] ?? '';
  }
  for (const k of BOOL_KEYS) { const el = $(`f-${k}`); if (el) el.checked = Boolean(state[k]); }
  refreshAllergenQuickPick();
  renderIngredientsTable();
}

function renderIngredientsTable() {
  const classOpts = ['none', ...ANNEX_VII_A_18_CLASSES, ...ANNEX_VII_A_4_IRRESPECTIVE];
  const classSet = new Set(classOpts);
  const roleSet = new Set(INGREDIENT_ROLES.map((r) => r.id));
  const tbody = $('ing-tbody');
  tbody.innerHTML = state.ingredients.map((row, idx) => {
    const invalidCls = !classSet.has(row.annexClass)
      ? `<option value="${escapeHtml(row.annexClass)}" selected>[INVALID: ${escapeHtml(row.annexClass)}]</option>`
      : '';
    const clsHtml = invalidCls + classOpts.map((c) => `<option value="${c}"${row.annexClass === c ? ' selected' : ''}>${c === 'none' ? '— (C/D only)' : c}</option>`).join('');
    const invalidRole = !roleSet.has(row.role)
      ? `<option value="${escapeHtml(row.role)}" selected>[INVALID: ${escapeHtml(row.role)}]</option>`
      : '';
    const roleHtml = invalidRole + INGREDIENT_ROLES.map((r) => `<option value="${r.id}"${row.role === r.id ? ' selected' : ''}>${r.id}</option>`).join('');
    return `<tr data-idx="${idx}">
      <td data-label="Annex VII A Class"><select data-k="annexClass">${clsHtml}</select></td>
      <td data-label="Role"><select data-k="role">${roleHtml}</select></td>
      <td data-label="% w/w"><input data-k="pct" type="text" value="${escapeHtml(row.pct)}"></td>
      <td data-label="Chemical / IUPAC"><input data-k="iupac" type="text" value="${escapeHtml(row.iupac)}"></td>
      <td data-label="INCI Name"><input data-k="inci" type="text" value="${escapeHtml(row.inci)}"></td>
      <td data-label="CAS"><input data-k="cas" type="text" value="${escapeHtml(row.cas)}"></td>
      <td data-label="Ph.Eur."><input data-k="pheur" type="text" value="${escapeHtml(row.pheur)}"></td>
      <td data-label="Action"><button type="button" class="btn danger btn-sm" data-del="${idx}" aria-label="Remove row">Remove</button></td>
    </tr>`;
  }).join('');
}

function updateVisibility(errors) {
  const isLaundry = state.productType === 'laundry_heavy' || state.productType === 'laundry_light';
  const isDw = state.productType === 'dishwasher_auto';
  const errFields = new Set(errors.map((e) => e.field));
  const forceLaundry = [...errFields].some((f) => f.startsWith('dose') || f.startsWith('cup'));
  const forceDw = [...errFields].some((f) => f.startsWith('dw'));
  $('laundry-dosage-panel').classList.toggle('hidden', !isLaundry && !forceLaundry);
  $('dishwasher-dosage-panel').classList.toggle('hidden', !isDw && !forceDw);
  $('wrap-cycleMode').classList.toggle('hidden', !isLaundry);
  $('cup-fields').classList.toggle('hidden', !state.hasMeasuringCup && !errFields.has('cupCapacity') && !errFields.has('cupMarkingsNote'));
}

function render() {
  const layout = buildLabelLayout(state);
  currentLayout = layout;
  updateVisibility(layout.errors);

  // Highlight invalid fields
  document.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));
  for (const e of layout.errors) { const el = $(`f-${e.field}`); if (el) el.classList.add('invalid'); }

  // KPI strip
  const gateEl = $('kpi-gate');
  gateEl.textContent = layout.ok ? 'READY (0 Errors)' : `BLOCKED (${layout.errors.length})`;
  gateEl.className = `kpi-val ${layout.ok ? 'ok' : 'err'}`;

  const pEl = $('kpi-phosphorus');
  if (layout.metrics.phosphorusLimitMg !== null) {
    const g = (layout.metrics.phosphorusDoseMg / 1000).toFixed(3);
    const lim = (layout.metrics.phosphorusLimitMg / 1000).toFixed(1);
    pEl.textContent = `${g} g / <${lim} g (${layout.metrics.phosphorusPass ? 'PASS' : 'BLOCK'})`;
    pEl.className = `kpi-val ${layout.metrics.phosphorusPass ? 'ok' : 'err'}`;
  } else {
    pEl.textContent = 'N/A (Surface/Hand)';
    pEl.className = 'kpi-val';
  }
  $('kpi-washes').textContent = layout.metrics.computedWashes !== null ? `${state.claimedWashes || '-'} / max ${layout.metrics.computedWashes}` : 'N/A';
  $('kpi-font').textContent = `${layout.metrics.minFontPt.toFixed(1)} pt · DeviceCMYK 100% Tz`;

  // Gate box & warnings
  const gb = $('gate-box');
  if (layout.ok) {
    gb.className = 'gate-box ok';
    gb.innerHTML = `<strong>PASS — Regulation (EC) 648/2004 (${escapeHtml(state.market)})</strong> · Trim ${layout.metrics.clampedWidthMm}x${layout.metrics.clampedHeightMm} mm · All 6 offline exports unlocked.`;
  } else {
    gb.className = 'gate-box err';
    gb.innerHTML = `<strong>EXPORT BLOCKED (${layout.errors.length} issue${layout.errors.length > 1 ? 's' : ''})</strong><ul class="gate-list">${layout.errors.map((e) => `<li><code>${escapeHtml(e.code)}</code>: ${escapeHtml(e.msg)}</li>`).join('')}</ul>`;
  }
  const wb = $('warn-box');
  if (layout.warnings.length) {
    wb.classList.remove('hidden');
    wb.innerHTML = `<strong>Advisories (${layout.warnings.length}):</strong><ul class="gate-list">${layout.warnings.map((w) => `<li>${escapeHtml(w.msg)}</li>`).join('')}</ul>`;
  } else {
    wb.classList.add('hidden');
  }

  // Live 4-tab previews
  $('preview-stage').innerHTML = renderLabelSvg(layout);
  const lang1 = state.primaryLang || 'EN';
  const lang2 = state.secondaryLang !== 'none' && state.secondaryLang !== lang1 ? state.secondaryLang : null;
  let aText = `[${lang1}] ${formatAnnexVIIAString(layout.annexVIIA, lang1)}`;
  if (lang2) aText += `\n\n[${lang2}] ${formatAnnexVIIAString(layout.annexVIIA, lang2)}`;
  $('preview-annexA').textContent = aText;

  const bandMap = Object.fromEntries(ANNEX_VII_C_BANDS.map((b) => [b.id, b.label]));
  $('preview-annexC').innerHTML = layout.annexVIIC.map((it) => `<tr><td>${escapeHtml(it.iupac)}</td><td>${escapeHtml(it.inci || '-')}</td><td>${escapeHtml(it.cas || '-')}</td><td>${escapeHtml(bandMap[it.bandC] || '')}</td></tr>`).join('');
  const dList = buildAnnexVIIDEntries(layout.annexVIIC);
  $('preview-annexD').textContent = dList.map((e, i) => `${i + 1}. ${e.name}  (${e.note})`).join('\n') + '\n\nCosIng link: https://ec.europa.eu/growth/tools-databases/cosing/';

  for (const id of ['btn-pdf-print', 'btn-pdf-proof', 'btn-svg-label', 'btn-pdf-annexC', 'btn-html-annexD']) {
    $(id).disabled = !layout.ok;
  }
}

function bindEvents() {
  for (const k of STRING_KEYS) {
    const el = $(`f-${k}`);
    if (!el) continue;
    el.addEventListener('input', () => { state[k] = el.value; if (k === 'market') refreshAllergenQuickPick(); render(); });
    el.addEventListener('change', () => { state[k] = el.value; if (k === 'market') refreshAllergenQuickPick(); render(); });
  }
  for (const k of BOOL_KEYS) {
    const el = $(`f-${k}`);
    if (el) el.addEventListener('change', () => { state[k] = el.checked; render(); });
  }
  $('ing-tbody').addEventListener('input', (ev) => {
    const tr = ev.target.closest('tr[data-idx]');
    const k = ev.target.dataset.k;
    if (!tr || !k) return;
    state.ingredients[Number(tr.dataset.idx)][k] = ev.target.value;
    render();
  });
  $('ing-tbody').addEventListener('change', (ev) => {
    const tr = ev.target.closest('tr[data-idx]');
    const k = ev.target.dataset.k;
    if (!tr || !k) return;
    state.ingredients[Number(tr.dataset.idx)][k] = ev.target.value;
    render();
  });
  $('ing-tbody').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-del]');
    if (!btn) return;
    state.ingredients.splice(Number(btn.dataset.del), 1);
    renderIngredientsTable();
    render();
  });
  $('btn-add-ing').addEventListener('click', () => {
    state.ingredients.push({ annexClass: 'none', role: 'standard', pct: '1.0', iupac: 'Sodium chloride', inci: 'SODIUM CHLORIDE', cas: '7647-14-5', pheur: 'Natrii chloridum' });
    renderIngredientsTable(); render();
  });
  $('btn-add-allergen').addEventListener('click', () => {
    const name = $('quick-allergen').value;
    state.ingredients.push({ annexClass: 'none', role: 'allergen', pct: '0.02', iupac: name, inci: name, cas: '', pheur: '' });
    renderIngredientsTable(); render();
  });
  $('btn-add-preservative').addEventListener('click', () => {
    const name = $('quick-preservative').value;
    state.ingredients.push({ annexClass: 'none', role: 'preservative', pct: '0.05', iupac: name, inci: name, cas: '', pheur: '' });
    renderIngredientsTable(); render();
  });
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      Object.assign(state, createBlankState(), clone(p));
      syncFormFromState();
      render();
      $('export-status').textContent = `Loaded preset "${btn.dataset.preset}" (clean state reset).`;
    });
  });
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      for (const t of ['svg', 'annexA', 'annexC', 'annexD']) $(`tab-${t}`).classList.toggle('hidden', t !== btn.dataset.tab);
    });
  });
  const slug = () => sanitizeFilename(state.skuId || state.productName || 'detergentlabel');
  const safeRun = (label, fn) => {
    try { fn(); $('export-status').textContent = `Exported ${label} locally (0 network calls).`; }
    catch (err) { $('export-status').textContent = `Export failed: ${err.message}`; }
  };
  $('btn-pdf-print').addEventListener('click', () => safeRun('1:1 CMYK Print PDF', () => downloadPdfBytes(generatePrintLabelPdf(currentLayout), `${slug()}-1to1-cmyk.pdf`)));
  $('btn-pdf-proof').addEventListener('click', () => safeRun('Prepress Proof PDF', () => downloadPdfBytes(generateProofSheetPdf(currentLayout), `${slug()}-proof-${state.proofPaper.toLowerCase()}.pdf`)));
  $('btn-svg-label').addEventListener('click', () => safeRun('1:1 mm Vector SVG', () => downloadSvgFile(renderLabelSvg(currentLayout), `${slug()}-1to1.svg`)));
  $('btn-pdf-annexC').addEventListener('click', () => safeRun('Annex VII C Medical PDF', () => downloadPdfBytes(generateAnnexVIICPdf(currentLayout), `${slug()}-annex-vii-c-medical.pdf`)));
  $('btn-html-annexD').addEventListener('click', () => safeRun('Annex VII D Public HTML', () => downloadHtmlFile(generateAnnexVIIDHtml(currentLayout), `${slug()}-annex-vii-d-public.html`)));
  $('btn-export-json').addEventListener('click', () => safeRun('State JSON', () => downloadJsonFile({ format: 'detergentlabel-local-v1', version: '1.0.1', state }, `${slug()}-state.json`)));
  $('input-import-json').addEventListener('change', async (ev) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const next = parseImportedDetergentJson(await file.text());
      Object.assign(state, createBlankState(), next);
      syncFormFromState();
      render();
      $('export-status').textContent = `Imported "${file.name}" cleanly.`;
    } catch (err) {
      $('export-status').textContent = `JSON import rejected: ${err.message}`;
    }
  });
}

populateStaticSelects();
syncFormFromState();
bindEvents();
render();
