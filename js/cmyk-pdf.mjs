// Native DeviceCMYK Vector PDF Generators (1:1 mm Print Label, A4/Letter Proof Sheet, Batch Multi-Page PDF)
import {
  assemblePdfDocument, drawCropMarksCmyk, drawIconCmyk, drawLineCmyk, drawQrCmyk, drawRectCmyk, drawTextCmyk
} from './pdf-primitives.mjs';
import { PT_PER_IN, PT_PER_MM, measureTextPt, wrapTextStrict } from './text-metrics.mjs';

function hardBreakToken(token, maxW, fs, bold) {
  const chunks = [];
  let cur = '';
  for (const ch of String(token)) {
    const cand = cur + ch;
    if (cur && measureTextPt(cand, fs, bold) > maxW) { chunks.push(cur); cur = ch; }
    else cur = cand;
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function wrapProofLine(text, maxW, fs, bold) {
  const strict = wrapTextStrict(text, maxW, fs, bold);
  if (strict.ok && strict.lines.length) return strict.lines;
  const words = String(text || '').trim().split(/[ \t\r\n]+/).filter(Boolean);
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
      for (let i = 0; i < parts.length - 1; i += 1) lines.push(parts[i]);
      cur = parts[parts.length - 1] || '';
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function assertExportable(layout) {
  if (!layout || !layout.ok) {
    const codes = (layout?.errors || []).map((e) => e.code).join(', ') || 'NON_COMPLIANT';
    throw new Error(`Export blocked by compliance/layout gate: ${codes}`);
  }
}

function renderPanelIntoOps(ops, panel, ox, oy, pageH) {
  for (const r of panel.rects) {
    drawRectCmyk(ops, ox + r.x, oy + r.y, r.w, r.h, { fill: r.fill, stroke: r.stroke, sw: r.sw, dash: r.dash }, pageH);
  }
  for (const l of panel.lines) {
    drawLineCmyk(ops, ox + l.x1, oy + l.y1, ox + l.x2, oy + l.y2, l.sw, l.color, pageH, l.dash);
  }
  for (const ic of panel.icons) {
    drawIconCmyk(ops, { ...ic, x: ox + ic.x, y: oy + ic.y }, pageH);
  }
  if (panel.qr) {
    drawQrCmyk(ops, { ...panel.qr, x: ox + panel.qr.x, y: oy + panel.qr.y }, pageH);
  }
  for (const t of panel.texts) {
    drawTextCmyk(ops, ox + t.x, oy + t.y, t.text, t.fs, t.bold, t.color, pageH, t.align);
  }
}

// 1. 1:1 mm Production Print Label PDF (with 10mm crop/bleed margin)
export function generatePrintLabelPdf(layout) {
  assertExportable(layout);
  const margin = 10 * PT_PER_MM;
  const w = layout.metrics.widthPt + margin * 2;
  const h = layout.metrics.heightPt + margin * 2;
  const ops = [];
  drawCropMarksCmyk(ops, margin, margin, layout.metrics.widthPt, layout.metrics.heightPt, h);
  renderPanelIntoOps(ops, layout.panel, margin, margin, h);
  return assemblePdfDocument([{ w, h, ops }]);
}

// 2. A4 or US Letter Prepress Proof Sheet PDF (1:1 scale label + 50mm ruler + Annex VIa spec summary)
export function generateProofSheetPdf(layout) {
  assertExportable(layout);
  const isLetter = layout.state.proofPaper === 'LETTER';
  const pw = Math.max(isLetter ? 8.5 * PT_PER_IN : 210 * PT_PER_MM, layout.metrics.widthPt + 56);
  const availW = pw - 56;

  const titleText = `DetergentLabel Local v1.0.1 — 1:1 Prepress Proof (${isLetter ? 'US Letter' : 'ISO A4'})`;
  const pInfo = layout.metrics.phosphorusLimitMg !== null
    ? `Annex VIa P: ${(layout.metrics.phosphorusDoseMg / 1000).toFixed(3)} g < ${(layout.metrics.phosphorusLimitMg / 1000).toFixed(1)} g PASS`
    : 'Annex VIa P: N/A (General/Surface)';
  const metaLine = `SKU: ${layout.state.skuId || 'N/A'}  |  Market: ${layout.state.market}  |  Trim: ${layout.metrics.clampedWidthMm} x ${layout.metrics.clampedHeightMm} mm  |  ${pInfo}  |  DeviceCMYK 100% Tz`;
  const footerText = 'Scope: Regulation (EC) No 648/2004 Annex VII A/B/C/D & Annex VIa prepress proof. Does not replace CLP (EC) 1272/2008 or BPR (EU) 528/2012.';

  const titleLines = wrapProofLine(titleText, availW, 11.0, true);
  const metaLines = wrapProofLine(metaLine, availW, 7.2, false);
  const footerLines = wrapProofLine(footerText, availW, 6.2, false);

  const headerBottom = 28 + titleLines.length * 14 + metaLines.length * 10.5 + 8;
  const footerBlockH = 44 + footerLines.length * 8.5;
  const ph = Math.max(isLetter ? 11.0 * PT_PER_IN : 297 * PT_PER_MM, layout.metrics.heightPt + headerBottom + footerBlockH + 34);
  const ops = [];

  // Header (wrapped strictly within [28, pw - 28])
  let curY = 28;
  for (const ln of titleLines) {
    drawTextCmyk(ops, 28, curY, ln, 11.0, true, 'navy', ph, 'left');
    curY += 14;
  }
  for (const ln of metaLines) {
    drawTextCmyk(ops, 28, curY, ln, 7.2, false, 'slate', ph, 'left');
    curY += 10.5;
  }
  const ruleY = curY + 2;
  drawLineCmyk(ops, 28, ruleY, pw - 28, ruleY, 0.5, 'rule', ph);

  // Center 1:1 label safely between header divider and bottom verification ruler
  const ox = (pw - layout.metrics.widthPt) / 2;
  const availMidH = ph - footerBlockH - (ruleY + 18);
  const oy = Math.max(ruleY + 18, ruleY + 18 + (availMidH - layout.metrics.heightPt) / 2);
  drawCropMarksCmyk(ops, ox, oy, layout.metrics.widthPt, layout.metrics.heightPt, ph);
  renderPanelIntoOps(ops, layout.panel, ox, oy, ph);

  // 50 mm precision verification scale bar & wrapped footer at bottom
  const barY = ph - footerBlockH + 8;
  const barLen = 50 * PT_PER_MM;
  drawLineCmyk(ops, 28, barY, 28 + barLen, barY, 0.8, 'black', ph);
  for (let mm = 0; mm <= 50; mm += 10) {
    const tx = 28 + mm * PT_PER_MM;
    drawLineCmyk(ops, tx, barY - 4, tx, barY + 4, 0.6, 'black', ph);
    drawTextCmyk(ops, tx, barY + 13, `${mm}`, 6.5, false, 'black', ph, 'center');
  }
  drawTextCmyk(ops, 28 + barLen + 10, barY + 3, '50 mm Verification Scale (print at 100% Actual Size)', 6.8, true, 'navy', ph, 'left');
  let fy = barY + 25;
  for (const ln of footerLines) {
    drawTextCmyk(ops, 28, fy, ln, 6.2, false, 'slate', ph, 'left');
    fy += 8.5;
  }

  return assemblePdfDocument([{ w: pw, h: ph, ops }]);
}

// 3. Batch Multi-Page 1:1 Print PDF
export function generateBatchLabelPdf(layouts) {
  if (!Array.isArray(layouts) || layouts.length === 0) throw new Error('Batch PDF requires at least one compliant layout.');
  const margin = 10 * PT_PER_MM;
  const pages = layouts.map((layout) => {
    assertExportable(layout);
    const w = layout.metrics.widthPt + margin * 2;
    const h = layout.metrics.heightPt + margin * 2;
    const ops = [];
    drawCropMarksCmyk(ops, margin, margin, layout.metrics.widthPt, layout.metrics.heightPt, h);
    renderPanelIntoOps(ops, layout.panel, margin, margin, h);
    return { w, h, ops };
  });
  return assemblePdfDocument(pages);
}
