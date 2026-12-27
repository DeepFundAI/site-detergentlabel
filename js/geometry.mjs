// Single Source of Truth 1:1 mm Vector Geometry Engine for DetergentLabel Local v1.0.1
// Strictly enforces >= 6.0pt typography, zero silent truncation, hard TEXT_OVERFLOW on overflow, zero collisions
import { ANNEX_VII_A_BANDS, LABEL_LIMITS } from './catalog.mjs';
import { CLASS_I18N, UI_I18N, labelBandText } from './i18n.mjs';
import { generateQrMatrix } from './qr-vector.mjs';
import { evaluateDetergentCompliance } from './rules.mjs';
import { PT_PER_MM, measureTextPt, wrapTextStrict } from './text-metrics.mjs';

export function formatAnnexVIIAString(annexVIIA, lang) {
  const ui = UI_I18N[lang] || UI_I18N.EN;
  const parts = [];
  for (const band of ANNEX_VII_A_BANDS) {
    const items = annexVIIA.bands[band.id] || [];
    if (!items.length) continue;
    const names = items.map((it) => (CLASS_I18N[it.classId]?.[lang] || it.classId)).join(', ');
    parts.push(`${labelBandText(band.id)}: ${names}`);
  }
  const extras = [];
  for (const c of annexVIIA.irrespective || []) extras.push(CLASS_I18N[c]?.[lang] || c);
  if (annexVIIA.preservatives.length) extras.push(`${ui.preservatives}: ${annexVIIA.preservatives.join(', ')}`);
  if (annexVIIA.allergens.length) extras.push(`${ui.allergens}: ${annexVIIA.allergens.join(', ')}`);
  const main = parts.join('; ');
  const tail = extras.length ? `${ui.contains}: ${extras.join('; ')}.` : '';
  return [main ? `${main}.` : '', tail].filter(Boolean).join(' ') || `${ui.contains}: —`;
}

function tryLayout(st, compliance, W, H, cfg) {
  const rects = [], lines = [], icons = [], texts = [];
  const pad = cfg.pad;
  const innerW = W - pad * 2;
  const lh = (fs) => fs * cfg.lead;
  const lang1 = st.primaryLang || 'EN';
  const lang2 = (st.secondaryLang && st.secondaryLang !== 'none' && st.secondaryLang !== lang1) ? st.secondaryLang : null;
  const ui1 = UI_I18N[lang1] || UI_I18N.EN;

  // Outer trim border
  rects.push({ x: 0.75, y: 0.75, w: W - 1.5, h: H - 1.5, fill: 'white', stroke: 'navy', sw: 1.0 });

  // 1. Header Band (Art. 11(2)(a))
  const hdrTitle = st.tradeName && st.tradeName !== st.productName ? `${st.productName} — ${st.tradeName}` : (st.productName || 'Detergent Product');
  const titleWrap = wrapTextStrict(hdrTitle, innerW - 8, cfg.titleFs, true);
  if (!titleWrap.ok) return { ok: false, reason: `Product title token overflows width: "${titleWrap.overflowToken}"` };
  const unitDisplay = (u) => (u === 'tablets' ? (ui1.tabletsUnit || 'tablets') : u);
  const subText = `${st.market} Reg. (EC) 648/2004  |  ${ui1.netContent}: ${st.netQty || '?'} ${unitDisplay(st.doseUnit)}${st.claimedWashes ? `  |  ${st.claimedWashes} ${ui1.washesUnit}` : ''}`;
  const subWrap = wrapTextStrict(subText, innerW - 8, cfg.smallFs, false);
  if (!subWrap.ok) return { ok: false, reason: 'Header metadata overflows width.' };

  const hdrH = 6 + titleWrap.lines.length * lh(cfg.titleFs) + subWrap.lines.length * lh(cfg.smallFs) + 4;
  rects.push({ x: 0.75, y: 0.75, w: W - 1.5, h: hdrH, fill: 'headerBg', stroke: '' });
  let curY = 5.5 + cfg.titleFs * 0.85;
  for (const ln of titleWrap.lines) {
    texts.push({ x: pad + 3, y: curY, text: ln, fs: cfg.titleFs, bold: true, color: 'white', align: 'left' });
    curY += lh(cfg.titleFs);
  }
  for (const ln of subWrap.lines) {
    texts.push({ x: pad + 3, y: curY, text: ln, fs: cfg.smallFs, bold: false, color: 'white', align: 'left' });
    curY += lh(cfg.smallFs);
  }
  let y = hdrH + 7;

  // 2. Annex VII Part A — Composition Block (single or bilingual side-by-side)
  const renderIngColumn = (x0, colW, lang) => {
    const ui = UI_I18N[lang] || UI_I18N.EN;
    const bodyText = formatAnnexVIIAString(compliance.annexVIIA, lang);
    const hWrap = wrapTextStrict(`[${lang}] ${ui.ingredientsTitle}`, colW, cfg.headFs, true);
    const bWrap = wrapTextStrict(bodyText, colW, cfg.bodyFs, false);
    if (!hWrap.ok || !bWrap.ok) return null;
    let cy = y;
    for (const ln of hWrap.lines) {
      texts.push({ x: x0, y: cy + cfg.headFs * 0.82, text: ln, fs: cfg.headFs, bold: true, color: 'navy', align: 'left' });
      cy += lh(cfg.headFs);
    }
    cy += 1;
    for (const ln of bWrap.lines) {
      texts.push({ x: x0, y: cy + cfg.bodyFs * 0.82, text: ln, fs: cfg.bodyFs, bold: false, color: 'black', align: 'left' });
      cy += lh(cfg.bodyFs);
    }
    return cy;
  };

  if (lang2 && innerW >= 250) {
    const gap = 8, colW = (innerW - gap) / 2;
    const y1 = renderIngColumn(pad, colW, lang1);
    const y2 = renderIngColumn(pad + colW + gap, colW, lang2);
    if (y1 === null || y2 === null) return { ok: false, reason: 'Annex VII A bilingual composition overflows column width.' };
    const maxY = Math.max(y1, y2);
    lines.push({ x1: pad + colW + gap / 2, y1: y, x2: pad + colW + gap / 2, y2: maxY - 1, sw: 0.4, color: 'rule' });
    y = maxY + 4;
  } else {
    const y1 = renderIngColumn(pad, innerW, lang1);
    if (y1 === null) return { ok: false, reason: 'Annex VII A composition overflows width.' };
    y = y1 + 3;
    if (lang2) {
      const y2 = renderIngColumn(pad, innerW, lang2);
      if (y2 === null) return { ok: false, reason: 'Annex VII A secondary language composition overflows width.' };
      y = y2 + 3;
    }
  }

  // Optional usage instructions line (Art. 11(3))
  if (st.instructionsNote) {
    const iWrap = wrapTextStrict(st.instructionsNote, innerW, cfg.smallFs, false);
    if (!iWrap.ok) return { ok: false, reason: 'Instructions text overflows width.' };
    for (const ln of iWrap.lines) {
      texts.push({ x: pad, y: y + cfg.smallFs * 0.82, text: ln, fs: cfg.smallFs, bold: false, color: 'slate', align: 'left' });
      y += lh(cfg.smallFs);
    }
    y += 2;
  }

  lines.push({ x1: pad, y1: y, x2: W - pad, y2: y, sw: 0.55, color: 'rule' });
  y += 5;

  // 3. Annex VII Part B — Dosage Icon Table (Laundry or Dishwasher)
  if (st.productType === 'laundry_heavy' || st.productType === 'laundry_light') {
    const loadKg = st.productType === 'laundry_heavy' ? '4.5 kg' : '2.5 kg';
    const cycTxt = st.cycleMode === '2_cycle' ? ui1.cycles2 : ui1.cycles1;
    icons.push({ kind: 'drum', x: pad, y: y - 1, s: 13 });
    const dTitle = `${ui1.dosageTitle}  |  ${ui1.stdLoad}: ${loadKg}  (${cycTxt})`;
    const dtWrap = wrapTextStrict(dTitle, innerW - 17, cfg.headFs, true);
    if (!dtWrap.ok) return { ok: false, reason: 'Dosage title overflows width.' };
    let dy = y;
    for (const ln of dtWrap.lines) {
      texts.push({ x: pad + 17, y: dy + cfg.headFs * 0.82, text: ln, fs: cfg.headFs, bold: true, color: 'navy', align: 'left' });
      dy += lh(cfg.headFs);
    }
    y = Math.max(dy, y + 14) + 2;

    const col0 = Math.max(62, innerW * 0.32);
    const colD = (innerW - col0) / 3;
    const soilHdrs = [ui1.soilLight, ui1.soilNormal, ui1.soilHeavy];
    const whWrap = wrapTextStrict(ui1.waterHardness, col0 - 5, cfg.smallFs, true);
    const hdrWraps = soilHdrs.map((sh) => wrapTextStrict(sh, colD - 4, cfg.smallFs, true));
    if (!whWrap.ok || hdrWraps.some((w) => !w.ok)) return { ok: false, reason: 'Dosage table header overflows narrow label width.' };
    const maxHdrLines = Math.max(whWrap.lines.length, ...hdrWraps.map((w) => w.lines.length));
    const hdrRowH = Math.max(14, maxHdrLines * lh(cfg.smallFs) + 4);
    const rowH = Math.max(13.5, cfg.smallFs * 2.0);
    const tableTopY = y;
    rects.push({ x: pad, y, w: innerW, h: hdrRowH, fill: 'tintBlue', stroke: 'rule', sw: 0.45 });
    whWrap.lines.forEach((ln, li) => {
      texts.push({ x: pad + 3, y: y + 3 + cfg.smallFs * 0.82 + li * lh(cfg.smallFs), text: ln, fs: cfg.smallFs, bold: true, color: 'navy', align: 'left' });
    });
    for (let c = 0; c < 3; c += 1) {
      const cx = pad + col0 + c * colD + colD / 2;
      hdrWraps[c].lines.forEach((ln, li) => {
        texts.push({ x: cx, y: y + 3 + cfg.smallFs * 0.82 + li * lh(cfg.smallFs), text: ln, fs: cfg.smallFs, bold: true, color: 'navy', align: 'center' });
      });
    }
    y += hdrRowH;
    const rows = [
      { label: ui1.soft, drops: 1, vals: [st.doseSoftLight, st.doseSoftNormal, st.doseSoftHeavy] },
      { label: ui1.medium, drops: 2, vals: [st.doseMedLight, st.doseMedNormal, st.doseMedHeavy] },
      { label: ui1.hard, drops: 3, vals: [st.doseHardLight, st.doseHardNormal, st.doseHardHeavy] }
    ];
    for (const r of rows) {
      if (21.5 + measureTextPt(r.label, cfg.smallFs, true) > col0 - 2) {
        return { ok: false, reason: `Dosage water-hardness label "${r.label}" overflows column width.` };
      }
      rects.push({ x: pad, y, w: innerW, h: rowH, fill: '', stroke: 'rule', sw: 0.4 });
      icons.push({ kind: 'droplets', x: pad + 4.5, y: y + 3.2, r: 1.9, count: r.drops });
      texts.push({ x: pad + 21.5, y: y + rowH * 0.70, text: r.label, fs: cfg.smallFs, bold: true, color: 'black', align: 'left' });
      for (let c = 0; c < 3; c += 1) {
        const vx = pad + col0 + c * colD;
        const cellText = `${r.vals[c] || '-'} ${st.doseUnit}`;
        if (measureTextPt(cellText, cfg.bodyFs, c === 1) > colD - 3) {
          return { ok: false, reason: `Dosage cell "${cellText}" overflows column width.` };
        }
        texts.push({ x: vx + colD / 2, y: y + rowH * 0.70, text: cellText, fs: cfg.bodyFs, bold: c === 1, color: 'black', align: 'center' });
      }
      y += rowH;
    }
    for (let c = 0; c < 3; c += 1) {
      const vx = pad + col0 + c * colD;
      lines.push({ x1: vx, y1: tableTopY, x2: vx, y2: y, sw: 0.35, color: 'rule' });
    }
    y += 4;
    const refLine = `${ui1.washesRef}: ${st.claimedWashes || compliance.metrics.computedWashes || '-'}  (${st.productType === 'laundry_heavy' ? ui1.soilNormal : ui1.soilLight}, ${loadKg})`;
    const refWrap = wrapTextStrict(refLine, innerW, cfg.smallFs, true);
    if (!refWrap.ok) return { ok: false, reason: 'Wash count reference line overflows width.' };
    for (const ln of refWrap.lines) {
      texts.push({ x: pad, y: y + cfg.smallFs * 0.82, text: ln, fs: cfg.smallFs, bold: true, color: 'navy', align: 'left' });
      y += lh(cfg.smallFs);
    }
    if (st.hasMeasuringCup) {
      icons.push({ kind: 'cup', x: pad, y: y, s: 10 });
      const cupWrap = wrapTextStrict(`${ui1.cupNote}: ${st.cupCapacity} ${st.doseUnit} (${st.cupMarkingsNote})`, innerW - 14, cfg.smallFs, false);
      if (!cupWrap.ok) return { ok: false, reason: 'Measuring cup note overflows width.' };
      let cy = y;
      for (const ln of cupWrap.lines) {
        texts.push({ x: pad + 14, y: cy + cfg.smallFs * 0.85, text: ln, fs: cfg.smallFs, bold: false, color: 'black', align: 'left' });
        cy += lh(cfg.smallFs);
      }
      y = Math.max(cy, y + 11) + 2;
    }
    lines.push({ x1: pad, y1: y, x2: W - pad, y2: y, sw: 0.55, color: 'rule' });
    y += 5;
  } else if (st.productType === 'dishwasher_auto') {
    icons.push({ kind: 'dishwasher', x: pad, y: y - 1, s: 14 });
    const dwHead = `${ui1.dosageTitle}  |  ${ui1.dishwasherRef}`;
    const dwHWrap = wrapTextStrict(dwHead, innerW - 18, cfg.headFs, true);
    if (!dwHWrap.ok) return { ok: false, reason: 'Dishwasher header overflows width.' };
    let dy = y;
    for (const ln of dwHWrap.lines) {
      texts.push({ x: pad + 18, y: dy + cfg.headFs * 0.82, text: ln, fs: cfg.headFs, bold: true, color: 'navy', align: 'left' });
      dy += lh(cfg.headFs);
    }
    y = Math.max(dy, y + 15) + 3;
    const dwBody = `${ui1.stdDosage}: ${st.dwDoseQty} ${unitDisplay(st.dwDoseUnit)}${st.dwDoseUnit === 'tablets' ? ` (${st.dwTabletWeightG} ${ui1.perTab})` : ''}. ${st.dwWaterNote}`;
    const dwBWrap = wrapTextStrict(dwBody, innerW - 8, cfg.bodyFs, false);
    if (!dwBWrap.ok) return { ok: false, reason: 'Dishwasher dosage note overflows width.' };
    const boxH = dwBWrap.lines.length * lh(cfg.bodyFs) + 8;
    rects.push({ x: pad, y, w: innerW, h: boxH, fill: 'tintBlue', stroke: 'rule', sw: 0.45 });
    let by = y + 4;
    for (const ln of dwBWrap.lines) {
      texts.push({ x: pad + 4, y: by + cfg.bodyFs * 0.82, text: ln, fs: cfg.bodyFs, bold: false, color: 'black', align: 'left' });
      by += lh(cfg.bodyFs);
    }
    y += boxH + 5;
    lines.push({ x1: pad, y1: y, x2: W - pad, y2: y, sw: 0.55, color: 'rule' });
    y += 5;
  }

  // 4. Footer: Responsible Party, Medical Contact, Public URL & Optional Vector QR Code
  let qr = null;
  let qrSize = 0;
  if (st.includeQr && st.publicWebsiteUrl) {
    try {
      const mat = generateQrMatrix(st.publicWebsiteUrl);
      qrSize = Math.min(48, Math.max(36, innerW * 0.22));
      qr = { x: W - pad - qrSize, y, size: qrSize, matrix: mat };
    } catch (e) {
      return { ok: false, code: 'QR_PAYLOAD_TOO_LONG', reason: e?.message || 'QR payload exceeds Version 10 ECC-M capacity (213 bytes).' };
    }
  }
  const footW = qr ? innerW - qrSize - 8 : innerW;
  const footItems = [
    `${ui1.responsible}: ${st.responsibleName}, ${st.responsibleAddress}, Tel: ${st.responsiblePhone}`,
    `${ui1.medicalSheet}: ${st.medicalAddress}${st.medicalEmail ? `, ${st.medicalEmail}` : ''}, Tel: ${st.medicalPhone}`,
    `${ui1.publicList}: ${st.publicWebsiteUrl}`,
    'Art. 11(1) scope: Reg. (EC) 648/2004 detergent panel only; does not replace CLP (EC) 1272/2008, UFI/PCN, or BPR (EU) 528/2012.'
  ];
  let fy = y;
  for (let idx = 0; idx < footItems.length; idx += 1) {
    const fw = wrapTextStrict(footItems[idx], footW, cfg.smallFs, idx === 2);
    if (!fw.ok) return { ok: false, reason: `Footer line overflows width: "${fw.overflowToken}"` };
    for (const ln of fw.lines) {
      texts.push({ x: pad, y: fy + cfg.smallFs * 0.82, text: ln, fs: cfg.smallFs, bold: idx === 2, color: idx === 3 ? 'slate' : 'black', align: 'left' });
      fy += lh(cfg.smallFs);
    }
    fy += 1.5;
  }
  const finalY = Math.max(fy, qr ? qr.y + qrSize + 2 : fy);
  if (finalY > H - 5) return { ok: false, reason: `Vertical overflow (${Math.round(finalY)} pt > ${Math.round(H - 5)} pt available).` };
  return { ok: true, rects, lines, icons, texts, qr, usedHeightPt: finalY, minFontPt: cfg.smallFs };
}

export function buildLabelLayout(rawState) {
  const compliance = evaluateDetergentCompliance(rawState);
  const st = compliance.state;
  const wMm = Number.isFinite(compliance.metrics.labelWidthMm)
    ? Math.min(LABEL_LIMITS.maxWidthMm, Math.max(LABEL_LIMITS.minWidthMm, compliance.metrics.labelWidthMm))
    : 115;
  const hMm = Number.isFinite(compliance.metrics.labelHeightMm)
    ? Math.min(LABEL_LIMITS.maxHeightMm, Math.max(LABEL_LIMITS.minHeightMm, compliance.metrics.labelHeightMm))
    : 165;
  const W = wMm * PT_PER_MM;
  const H = hMm * PT_PER_MM;

  const tiers = [
    { titleFs: 10.2, headFs: 7.4, bodyFs: 7.0, smallFs: 6.4, lead: 1.24, pad: 8 },
    { titleFs: 9.2, headFs: 6.8, bodyFs: 6.5, smallFs: 6.1, lead: 1.20, pad: 7 },
    { titleFs: 8.4, headFs: 6.4, bodyFs: 6.1, smallFs: 6.0, lead: 1.16, pad: 6 }
  ];

  let chosen = null, lastReason = '', lastCode = 'TEXT_OVERFLOW';
  for (const cfg of tiers) {
    const res = tryLayout(st, compliance, W, H, cfg);
    if (res.ok) { chosen = res; break; }
    lastReason = res.reason;
    lastCode = res.code || 'TEXT_OVERFLOW';
    if (lastCode === 'QR_PAYLOAD_TOO_LONG') break;
  }

  const errors = [...compliance.errors];
  if (!chosen) {
    if (lastCode === 'QR_PAYLOAD_TOO_LONG') {
      if (!errors.some((e) => e.code === 'QR_PAYLOAD_TOO_LONG')) {
        errors.push({ code: 'QR_PAYLOAD_TOO_LONG', field: 'publicWebsiteUrl', msg: `${lastReason} Shorten the URL or disable QR code.` });
      }
    } else {
      errors.push({ code: 'TEXT_OVERFLOW', field: 'labelHeightMm', msg: `Label text overflows at minimum 6.0pt (${lastReason}). Increase label dimensions or shorten copy.` });
    }
    chosen = { rects: [{ x: 0.75, y: 0.75, w: W - 1.5, h: H - 1.5, fill: 'white', stroke: 'navy', sw: 1.0 }], lines: [], icons: [], texts: [], qr: null, usedHeightPt: H, minFontPt: 6.0 };
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings: compliance.warnings,
    state: st,
    annexVIIA: compliance.annexVIIA,
    annexVIIC: compliance.annexVIIC,
    metrics: { ...compliance.metrics, clampedWidthMm: wMm, clampedHeightMm: hMm, widthPt: W, heightPt: H, minFontPt: chosen.minFontPt },
    panel: chosen
  };
}
