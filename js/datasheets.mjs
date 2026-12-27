// Regulation (EC) No 648/2004 Annex VII Part C (Medical Datasheet CMYK PDF/HTML) & Part D (Public Webpage HTML)
import { ANNEX_VII_C_BANDS, LABEL_LIMITS } from './catalog.mjs';
import { assemblePdfDocument, drawLineCmyk, drawRectCmyk, drawTextCmyk } from './pdf-primitives.mjs';
import { PT_PER_MM, measureTextPt, wrapTextStrict } from './text-metrics.mjs';

function hardBreakToken(token, maxW, fs, bold) {
  const chunks = [];
  let cur = '';
  for (const ch of String(token)) {
    const cand = cur + ch;
    if (cur && measureTextPt(cand, fs, bold) > maxW) {
      chunks.push(cur);
      cur = ch;
    } else {
      cur = cand;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

// Guaranteed cell-safe wrapper for Annex VII C medical datasheets: never overflows cell width and never drops characters
function wrapCellSafe(text, maxW, fs, bold) {
  const raw = String(text ?? '').trim();
  if (!raw) return ['-'];
  const strict = wrapTextStrict(raw, maxW, fs, bold);
  if (strict.ok && strict.lines.length) return strict.lines;
  const words = raw.split(/[ \t\r\n]+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (measureTextPt(w, fs, bold) <= maxW) {
      const cand = cur ? `${cur} ${w}` : w;
      if (!cur || measureTextPt(cand, fs, bold) <= maxW) cur = cand;
      else { lines.push(cur); cur = w; }
    } else {
      if (cur) { lines.push(cur); cur = ''; }
      const parts = hardBreakToken(w, maxW, fs, bold);
      for (let p = 0; p < parts.length - 1; p += 1) lines.push(parts[p]);
      cur = parts[parts.length - 1] || '';
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : ['-'];
}

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function assertOk(layout) {
  if (!layout || !layout.ok) {
    const codes = (layout?.errors || []).map((e) => e.code).join(', ') || 'NON_COMPLIANT';
    throw new Error(`Datasheet export blocked by compliance gate: ${codes}`);
  }
}

// Compute Annex VII Part D public list entries (strips % bands & CAS; INCI -> Ph.Eur. -> IUPAC; parfum / colorant)
export function buildAnnexVIIDEntries(annexVIIC) {
  const seen = new Set();
  const out = [];
  for (const item of annexVIIC) {
    let display = '';
    let note = '';
    if (item.role === 'perfume') {
      display = 'parfum';
      note = 'Fragrance / essential oil (single entry per Annex VII D)';
    } else if (item.role === 'colorant') {
      display = 'colorant';
      note = 'Colouring agent (single entry per Annex VII D)';
    } else if (item.role === 'allergen') {
      display = item.inci || item.iupac;
      note = 'Allergenic fragrance (> 0.01% w/w, Annex III 1223/2009)';
    } else {
      display = item.inci || item.pheur || item.iupac;
      note = item.inci ? 'INCI' : item.pheur ? 'Ph.Eur.' : 'Chemical / IUPAC';
    }
    const key = display.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name: display, note, role: item.role });
  }
  return out;
}

// 1. Annex VII Part C — Native DeviceCMYK A4 Medical Ingredient Datasheet PDF
export function generateAnnexVIICPdf(layout) {
  assertOk(layout);
  const st = layout.state;
  const pw = 210 * PT_PER_MM;
  const ph = 297 * PT_PER_MM;
  const margin = 32;
  const innerW = pw - margin * 2;
  const cols = [
    { x: margin + 4, w: 158, title: 'Chemical / IUPAC Name' },
    { x: margin + 166, w: 122, title: 'INCI Name' },
    { x: margin + 292, w: 72, title: 'CAS Number' },
    { x: margin + 368, w: 74, title: 'Ph.Eur. Name' },
    { x: margin + 446, w: 80, title: 'Weight Band' }
  ];

  const pages = [];
  let ops = [];
  let y = 34;

  const startPage = (pageNum) => {
    ops = [];
    y = 32;
    drawRectCmyk(ops, margin, y, innerW, 38, { fill: 'headerBg' }, ph);
    drawTextCmyk(ops, margin + 10, y + 16, 'ANNEX VII PART C — MEDICAL INGREDIENT DATA SHEET (Art. 9(3))', 10.5, true, 'white', ph);
    drawTextCmyk(ops, margin + 10, y + 30, `Regulation (EC) No 648/2004 (${st.market})  |  Confidential — For Medical Personnel Only  |  Page ${pageNum}`, 7.5, false, 'white', ph);
    y += 48;
    const hdrLines = [
      `Product / Trade Name: ${st.productName}${st.tradeName ? ` (${st.tradeName})` : ''}  |  SKU: ${st.skuId || 'N/A'}`,
      `Manufacturer / Responsible Party: ${st.responsibleName} — ${st.responsibleAddress} — Tel: ${st.responsiblePhone}`,
      `Medical Datasheet Desk (Art. 11(2)(c)): ${st.medicalAddress}${st.medicalEmail ? ` | ${st.medicalEmail}` : ''} | Tel: ${st.medicalPhone}`
    ];
    for (const ln of hdrLines) {
      for (const l of wrapCellSafe(ln, innerW - 4, 7.6, false)) {
        drawTextCmyk(ops, margin, y + 7, l, 7.6, false, 'black', ph);
        y += 10.5;
      }
    }
    y += 4;
    drawRectCmyk(ops, margin, y, innerW, 18, { fill: 'tintBlue', stroke: 'navy', sw: 0.6 }, ph);
    for (const c of cols) drawTextCmyk(ops, c.x, y + 12, c.title, 7.2, true, 'navy', ph);
    y += 18;
  };

  let pageNum = 1;
  startPage(pageNum);

  const bandLabels = Object.fromEntries(ANNEX_VII_C_BANDS.map((b) => [b.id, b.label]));
  for (const item of layout.annexVIIC) {
    const vals = [item.iupac || '-', item.inci || '-', item.cas || '-', item.pheur || '-', bandLabels[item.bandC] || '< 0.1%'];
    const wrapped = vals.map((v, i) => wrapCellSafe(v, cols[i].w - 6, 7.0, i === 0));
    const maxLines = Math.max(...wrapped.map((ls) => ls.length));
    const rowH = Math.max(15, maxLines * 9.2 + 5);
    if (y + rowH > ph - 48) {
      drawTextCmyk(ops, margin, ph - 18, 'DetergentLabel Local v1.0.1 — 100% Native DeviceCMYK Vector Medical Datasheet (Impurities excluded per Annex VII C).', 6.4, false, 'slate', ph);
      pages.push({ w: pw, h: ph, ops });
      pageNum += 1;
      startPage(pageNum);
    }
    drawRectCmyk(ops, margin, y, innerW, rowH, { stroke: 'rule', sw: 0.4 }, ph);
    for (let i = 0; i < cols.length; i += 1) {
      let cy = y + 9.5;
      for (const ln of wrapped[i]) {
        drawTextCmyk(ops, cols[i].x, cy, ln, 7.0, i === 0, 'black', ph);
        cy += 9.2;
      }
    }
    y += rowH;
  }

  y += 10;
  drawLineCmyk(ops, margin, ph - 28, pw - margin, ph - 28, 0.4, 'rule', ph);
  drawTextCmyk(ops, margin, ph - 16, 'Listed strictly in order of decreasing abundance by weight across the 4 Annex VII C ranges (>=10%, 1-<10%, 0.1-<1%, <0.1%). Impurities excluded.', 6.4, false, 'slate', ph);
  pages.push({ w: pw, h: ph, ops });
  return assemblePdfDocument(pages);
}

// 2. Annex VII Part D — Standalone Zero-Tracking Public Ingredient Webpage HTML
export function generateAnnexVIIDHtml(layout) {
  assertOk(layout);
  const st = layout.state;
  const entries = buildAnnexVIIDEntries(layout.annexVIIC);
  const listHtml = entries.map((e, i) => `      <tr><td>${i + 1}</td><td><strong>${escHtml(e.name)}</strong></td><td>${escHtml(e.note)}</td></tr>`).join('\n');
  const title = `${st.productName} — Public Ingredient List (Reg. (EC) 648/2004 Annex VII D)`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none';">
  <title>${escHtml(title)}</title>
  <style>
    body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:24px;line-height:1.55}
    .wrap{max-width:780px;margin:0 auto;background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:28px}
    h1{margin:0 0 6px;font-size:1.35rem;color:#0f294a}
    .meta{font-size:.9rem;color:#475569;margin-bottom:18px}
    table{width:100%;border-collapse:collapse;margin:16px 0}
    th,td{border:1px solid #cbd5e1;padding:9px 12px;text-align:left;font-size:.92rem}
    th{background:#eff6ff;color:#0f294a}
    .note{font-size:.84rem;color:#334155;background:#f1f5f9;border-left:4px solid #0f294a;padding:12px 14px;border-radius:4px;margin-top:16px}
    a{color:#1d4ed8}
  </style>
</head>
<body>
  <main class="wrap">
    <h1>${escHtml(st.productName)}${st.tradeName ? ` — ${escHtml(st.tradeName)}` : ''}</h1>
    <p class="meta">Public Ingredient List published pursuant to <strong>Regulation (EC) No 648/2004, Annex VII Section D</strong> (${escHtml(st.market)})<br>
    Responsible Party: ${escHtml(st.responsibleName)}, ${escHtml(st.responsibleAddress)} &middot; Tel: ${escHtml(st.responsiblePhone)}</p>
    <p>Ingredients are listed in order of decreasing abundance by weight using INCI nomenclature (or Ph.Eur. / IUPAC where INCI is unavailable). Weight percentage bands and CAS numbers are omitted per Annex VII D. Perfumes/essential oils are designated as <code>parfum</code> and colouring agents as <code>colorant</code>, while allergenic fragrance substances exceeding 0.01% by weight are listed individually by INCI name.</p>
    <table>
      <thead><tr><th>#</th><th>Ingredient Name (Descending Weight Order)</th><th>Nomenclature Basis</th></tr></thead>
      <tbody>
${listHtml}
      </tbody>
    </table>
    <div class="note">
      <strong>Official Nomenclature Correspondence Table (Annex VII D Mandatory Link):</strong><br>
      Cross-reference INCI names, European Pharmacopoeia (Ph.Eur.) names, and CAS numbers via the European Commission CosIng / Pharmacos database:
      <a href="${LABEL_LIMITS.cosingUrl}" rel="noopener noreferrer">${LABEL_LIMITS.cosingUrl}</a>
    </div>
    <p class="meta" style="margin-top:14px">Medical personnel requiring the complete Annex VII C ingredient data sheet (Art. 9(3)): ${escHtml(st.medicalAddress)}${st.medicalEmail ? ` &middot; ${escHtml(st.medicalEmail)}` : ''} &middot; Tel: ${escHtml(st.medicalPhone)}.</p>
  </main>
</body>
</html>
`;
}
