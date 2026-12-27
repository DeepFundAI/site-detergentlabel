// Exact 1:1 mm Vector SVG Renderer for DetergentLabel Local v1.0.1
// Consumes the exact same geometry Single Source of Truth as cmyk-pdf.mjs (zero DOMParser errors)

const SVG_COLORS = {
  black: '#000000',
  white: '#FFFFFF',
  navy: '#0F294A',
  teal: '#0E7490',
  slate: '#475569',
  rule: '#94A3B8',
  softBg: '#F1F5F9',
  headerBg: '#0F294A',
  tintBlue: '#EFF6FF'
};

function escXml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function n(v) { return Number(v).toFixed(2); }

function renderIconSvg(icon) {
  const c = SVG_COLORS.navy;
  if (icon.kind === 'droplets') {
    const out = [];
    for (let i = 0; i < 3; i += 1) {
      const cx = icon.x + i * (icon.r * 2.5);
      const r = icon.r;
      const tipY = icon.y;
      const botY = icon.y + r * 2.1;
      const fill = i < icon.count ? c : 'none';
      const d = `M ${n(cx)} ${n(tipY)} C ${n(cx + r)} ${n(botY - r * 0.4)} ${n(cx + r)} ${n(botY + r * 0.9)} ${n(cx)} ${n(botY + r)} C ${n(cx - r)} ${n(botY + r * 0.9)} ${n(cx - r)} ${n(botY - r * 0.4)} ${n(cx)} ${n(tipY)} Z`;
      out.push(`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="0.6"/>`);
    }
    return out.join('');
  }
  if (icon.kind === 'drum') {
    const { x, y, s } = icon;
    return `<g stroke="${c}" fill="none"><rect x="${n(x)}" y="${n(y)}" width="${n(s)}" height="${n(s)}" stroke-width="0.75"/><line x1="${n(x)}" y1="${n(y + s * 0.24)}" x2="${n(x + s)}" y2="${n(y + s * 0.24)}" stroke-width="0.55"/><circle cx="${n(x + s * 0.5)}" cy="${n(y + s * 0.62)}" r="${n(s * 0.26)}" stroke-width="0.75"/></g>`;
  }
  if (icon.kind === 'dishwasher') {
    const { x, y, s } = icon;
    return `<g stroke="${c}" fill="none"><rect x="${n(x)}" y="${n(y)}" width="${n(s)}" height="${n(s)}" stroke-width="0.75"/><line x1="${n(x)}" y1="${n(y + s * 0.24)}" x2="${n(x + s)}" y2="${n(y + s * 0.24)}" stroke-width="0.55"/><circle cx="${n(x + s * 0.42)}" cy="${n(y + s * 0.62)}" r="${n(s * 0.20)}" stroke-width="0.65"/><rect x="${n(x + s * 0.68)}" y="${n(y + s * 0.45)}" width="${n(s * 0.16)}" height="${n(s * 0.34)}" stroke-width="0.65"/></g>`;
  }
  if (icon.kind === 'cup') {
    const { x, y, s } = icon;
    const pts = `${n(x + 1.5)},${n(y)} ${n(x + 3.2)},${n(y + s)} ${n(x + s - 3.2)},${n(y + s)} ${n(x + s - 1.5)},${n(y)}`;
    let ticks = '';
    for (let t = 1; t <= 3; t += 1) {
      const ty = y + s * (0.25 * t);
      ticks += `<line x1="${n(x + s * 0.45)}" y1="${n(ty)}" x2="${n(x + s * 0.72)}" y2="${n(ty)}" stroke-width="0.5"/>`;
    }
    return `<g stroke="${c}" fill="none"><polyline points="${pts}" stroke-width="0.7"/>${ticks}</g>`;
  }
  return '';
}

export function renderLabelSvg(layout) {
  const { widthPt, heightPt, clampedWidthMm, clampedHeightMm } = layout.metrics;
  const p = layout.panel;
  const parts = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${clampedWidthMm}mm" height="${clampedHeightMm}mm" viewBox="0 0 ${n(widthPt)} ${n(heightPt)}">`
  ];

  for (const r of p.rects) {
    const fill = r.fill ? (SVG_COLORS[r.fill] || '#000000') : 'none';
    const stroke = r.stroke ? (SVG_COLORS[r.stroke] || '#000000') : 'none';
    const dash = r.dash ? ` stroke-dasharray="${escXml(r.dash)}"` : '';
    parts.push(`<rect x="${n(r.x)}" y="${n(r.y)}" width="${n(r.w)}" height="${n(r.h)}" fill="${fill}" stroke="${stroke}" stroke-width="${n(r.sw || 0.65)}"${dash}/>`);
  }
  for (const l of p.lines) {
    const stroke = SVG_COLORS[l.color] || '#000000';
    const dash = l.dash ? ` stroke-dasharray="${escXml(l.dash)}"` : '';
    parts.push(`<line x1="${n(l.x1)}" y1="${n(l.y1)}" x2="${n(l.x2)}" y2="${n(l.y2)}" stroke="${stroke}" stroke-width="${n(l.sw || 0.5)}"${dash}/>`);
  }
  for (const ic of p.icons) parts.push(renderIconSvg(ic));
  if (p.qr && p.qr.matrix) {
    const { x, y, size, matrix } = p.qr;
    const ms = size / matrix.size;
    const rects = [];
    for (let r = 0; r < matrix.size; r += 1) {
      for (let c = 0; c < matrix.size; c += 1) {
        if (matrix.modules[r][c]) {
          rects.push(`<rect x="${n(x + c * ms)}" y="${n(y + r * ms)}" width="${n(ms + 0.05)}" height="${n(ms + 0.05)}"/>`);
        }
      }
    }
    parts.push(`<g fill="#000000">${rects.join('')}</g>`);
  }
  for (const t of p.texts) {
    const anchor = t.align === 'center' ? 'middle' : t.align === 'right' ? 'end' : 'start';
    const fill = SVG_COLORS[t.color] || '#000000';
    const weight = t.bold ? '700' : '400';
    parts.push(`<text x="${n(t.x)}" y="${n(t.y)}" font-family="Helvetica,Arial,sans-serif" font-size="${n(t.fs)}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${escXml(t.text)}</text>`);
  }

  parts.push('</svg>');
  return parts.join('\n');
}
