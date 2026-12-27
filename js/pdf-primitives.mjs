// Zero-dependency ISO 32000-1 Native DeviceCMYK Vector PDF 1.4 Primitives for DetergentLabel Local v1.0.1
// STRICT: Emits ONLY DeviceCMYK operators (k/K) — ZERO DeviceRGB (rg/RG); explicit 100 Tz in EVERY BT...ET
import { measureTextPt } from './text-metrics.mjs';
import { encodePdfWinAnsi } from './winansi.mjs';

export function f(n) { return Number(n).toFixed(3).replace(/0+$/, '').replace(/\.$/, '') || '0'; }
export function fSize(n) {
  const s = Number(n).toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
  return s.includes('.') ? s : `${s}.00`;
}

export const CMYK = {
  black: '0 0 0 1',
  white: '0 0 0 0',
  navy: '0.92 0.65 0.15 0.45',
  teal: '0.85 0.18 0.35 0.12',
  slate: '0 0 0 0.65',
  rule: '0 0 0 0.30',
  softBg: '0.06 0.02 0 0.03',
  headerBg: '0.92 0.65 0.15 0.45',
  tintBlue: '0.12 0.03 0 0.02'
};

export function drawTextCmyk(ops, x, topY, text, fs, bold, colorKey, pageH, align = 'left') {
  const display = String(text ?? '');
  if (!display) return;
  const encoded = encodePdfWinAnsi(display);
  const fontKey = bold ? 'F2' : 'F1';
  let tx = x;
  if (align === 'center') tx = x - measureTextPt(display, fs, bold, 1.0) / 2;
  else if (align === 'right') tx = x - measureTextPt(display, fs, bold, 1.0);
  const cmyk = CMYK[colorKey] || CMYK.black;
  ops.push(`BT /${fontKey} ${fSize(fs)} Tf 100 Tz ${cmyk} k ${f(tx)} ${f(pageH - topY)} Td (${encoded}) Tj ET`);
}

export function drawLineCmyk(ops, x1, topY1, x2, topY2, sw, colorKey, pageH, dash = '') {
  const cmyk = CMYK[colorKey] || CMYK.black;
  const dashOp = dash ? `[${dash}] 0 d ` : '';
  ops.push(`q ${cmyk} K ${f(sw)} w 0 J ${dashOp}${f(x1)} ${f(pageH - topY1)} m ${f(x2)} ${f(pageH - topY2)} l S Q`);
}

export function drawRectCmyk(ops, x, topY, w, h, { fill = '', stroke = '', sw = 0.65, dash = '' } = {}, pageH) {
  const py = pageH - topY - h;
  ops.push('q');
  if (fill) ops.push(`${CMYK[fill] || CMYK.black} k`);
  if (stroke) ops.push(`${CMYK[stroke] || CMYK.black} K ${f(sw)} w`);
  if (dash) ops.push(`[${dash}] 0 d`);
  const op = fill && stroke ? 'B' : fill ? 'f' : 'S';
  ops.push(`${f(x)} ${f(py)} ${f(w)} ${f(h)} re ${op}`);
  ops.push('Q');
}

export function drawCircleCmyk(ops, cx, topCy, r, { fill = '', stroke = '', sw = 0.7 } = {}, pageH) {
  const py = pageH - topCy;
  const k = 0.5523 * r;
  ops.push('q');
  if (fill) ops.push(`${CMYK[fill] || CMYK.black} k`);
  if (stroke) ops.push(`${CMYK[stroke] || CMYK.black} K ${f(sw)} w`);
  const op = fill && stroke ? 'B' : fill ? 'f' : 'S';
  ops.push(`${f(cx + r)} ${f(py)} m ${f(cx + r)} ${f(py + k)} ${f(cx + k)} ${f(py + r)} ${f(cx)} ${f(py + r)} c ${f(cx - k)} ${f(py + r)} ${f(cx - r)} ${f(py + k)} ${f(cx - r)} ${f(py)} c ${f(cx - r)} ${f(py - k)} ${f(cx - k)} ${f(py - r)} ${f(cx)} ${f(py - r)} c ${f(cx + k)} ${f(py - r)} ${f(cx + r)} ${f(py - k)} ${f(cx + r)} ${f(py)} c ${op} Q`);
}

export function drawDropletCmyk(ops, cx, topY, r, filled, pageH) {
  const tipY = pageH - topY;
  const botCy = pageH - (topY + r * 2.1);
  ops.push('q');
  if (filled) ops.push(`${CMYK.navy} k ${CMYK.navy} K 0.55 w`);
  else ops.push(`${CMYK.navy} K 0.55 w`);
  ops.push(`${f(cx)} ${f(tipY)} m ${f(cx + r)} ${f(botCy + r * 0.4)} ${f(cx + r)} ${f(botCy - r * 0.9)} ${f(cx)} ${f(botCy - r)} c ${f(cx - r)} ${f(botCy - r * 0.9)} ${f(cx - r)} ${f(botCy + r * 0.4)} ${f(cx)} ${f(tipY)} c ${filled ? 'B' : 'S'} Q`);
}

export function drawIconCmyk(ops, icon, pageH) {
  if (icon.kind === 'droplets') {
    for (let i = 0; i < 3; i += 1) {
      drawDropletCmyk(ops, icon.x + i * (icon.r * 2.5), icon.y, icon.r, i < icon.count, pageH);
    }
  } else if (icon.kind === 'drum') {
    drawRectCmyk(ops, icon.x, icon.y, icon.s, icon.s, { stroke: 'navy', sw: 0.75 }, pageH);
    drawLineCmyk(ops, icon.x, icon.y + icon.s * 0.24, icon.x + icon.s, icon.y + icon.s * 0.24, 0.55, 'navy', pageH);
    drawCircleCmyk(ops, icon.x + icon.s * 0.5, icon.y + icon.s * 0.62, icon.s * 0.26, { stroke: 'navy', sw: 0.75 }, pageH);
  } else if (icon.kind === 'dishwasher') {
    drawRectCmyk(ops, icon.x, icon.y, icon.s, icon.s, { stroke: 'navy', sw: 0.75 }, pageH);
    drawLineCmyk(ops, icon.x, icon.y + icon.s * 0.24, icon.x + icon.s, icon.y + icon.s * 0.24, 0.55, 'navy', pageH);
    drawCircleCmyk(ops, icon.x + icon.s * 0.42, icon.y + icon.s * 0.62, icon.s * 0.20, { stroke: 'navy', sw: 0.65 }, pageH);
    drawRectCmyk(ops, icon.x + icon.s * 0.68, icon.y + icon.s * 0.45, icon.s * 0.16, icon.s * 0.34, { stroke: 'navy', sw: 0.65 }, pageH);
  } else if (icon.kind === 'cup') {
    const x1 = icon.x + 1.5, x2 = icon.x + icon.s - 1.5, b1 = icon.x + 3.2, b2 = icon.x + icon.s - 3.2;
    const yt = pageH - icon.y, yb = pageH - (icon.y + icon.s);
    ops.push(`q ${CMYK.navy} K 0.7 w ${f(x1)} ${f(yt)} m ${f(b1)} ${f(yb)} l ${f(b2)} ${f(yb)} l ${f(x2)} ${f(yt)} l S Q`);
    for (let t = 1; t <= 3; t += 1) {
      const ty = icon.y + icon.s * (0.25 * t);
      drawLineCmyk(ops, icon.x + icon.s * 0.45, ty, icon.x + icon.s * 0.72, ty, 0.5, 'navy', pageH);
    }
  }
}

export function drawQrCmyk(ops, qr, pageH) {
  if (!qr || !qr.matrix) return;
  const { x, y, size, matrix } = qr;
  const modSize = size / matrix.size;
  ops.push(`q ${CMYK.black} k`);
  for (let r = 0; r < matrix.size; r += 1) {
    for (let c = 0; c < matrix.size; c += 1) {
      if (!matrix.modules[r][c]) continue;
      const mx = x + c * modSize;
      const my = pageH - (y + (r + 1) * modSize);
      ops.push(`${f(mx)} ${f(my)} ${f(modSize)} ${f(modSize)} re f`);
    }
  }
  ops.push('Q');
}

export function drawCropMarksCmyk(ops, x, topY, w, h, pageH) {
  const gap = 3, len = 9, sw = 0.45;
  drawLineCmyk(ops, x - gap - len, topY, x - gap, topY, sw, 'black', pageH);
  drawLineCmyk(ops, x, topY - gap - len, x, topY - gap, sw, 'black', pageH);
  drawLineCmyk(ops, x + w + gap, topY, x + w + gap + len, topY, sw, 'black', pageH);
  drawLineCmyk(ops, x + w, topY - gap - len, x + w, topY - gap, sw, 'black', pageH);
  drawLineCmyk(ops, x - gap - len, topY + h, x - gap, topY + h, sw, 'black', pageH);
  drawLineCmyk(ops, x, topY + h + gap, x, topY + h + gap + len, sw, 'black', pageH);
  drawLineCmyk(ops, x + w + gap, topY + h, x + w + gap + len, topY + h, sw, 'black', pageH);
  drawLineCmyk(ops, x + w, topY + h + gap, x + w, topY + h + gap + len, sw, 'black', pageH);
}

export function assemblePdfDocument(pages) {
  const objects = [];
  const addObj = (body) => { objects.push(body); return objects.length; };
  const catalogId = addObj('');
  const pagesId = addObj('');
  const f1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const f2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  const pageIds = [];
  for (const pg of pages) {
    const stream = pg.ops.join('\n') + '\n';
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
    pageIds.push(addObj(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${f(pg.w)} ${f(pg.h)}] /Resources << /Font << /F1 ${f1Id} 0 R /F2 ${f2Id} 0 R >> >> /Contents ${contentId} 0 R >>`));
  }
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  const chunks = ['%PDF-1.4\n'];
  const offsets = [0];
  let byteLen = chunks[0].length;
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(byteLen);
    const block = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    chunks.push(block);
    byteLen += block.length;
  }
  const xrefPos = byteLen;
  chunks.push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i <= objects.length; i += 1) chunks.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  chunks.push(`trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  const text = chunks.join('');
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i) & 0xff;
  return bytes;
}
