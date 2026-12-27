// Batch CSV Workbench Controller for DetergentLabel Local v1.0.1 (<= 100 SKUs, RFC-4180)
import { SAMPLE_BATCH_CSV, exportBatchPdfFromCsv, parseBatchCsv } from './csv-batch.mjs';
import { downloadCsvText, downloadPdfBytes, escapeHtml } from './export-utils.mjs';

const $ = (id) => document.getElementById(id);
let lastParsed = null;

function renderBatch(preserveFatal = false) {
  const raw = $('csv-textarea').value;
  const res = parseBatchCsv(raw);
  lastParsed = res;

  const total = res.rows.length;
  const passCnt = res.rows.filter((r) => r.ok).length;
  const failCnt = total - passCnt;

  $('b-kpi-total').textContent = String(total);
  $('b-kpi-pass').textContent = String(passCnt);
  $('b-kpi-fail').textContent = String(failCnt);

  const gateEl = $('b-kpi-gate');
  gateEl.textContent = res.ok ? 'READY' : 'BLOCKED';
  gateEl.className = `kpi-val ${res.ok ? 'ok' : 'err'}`;

  const gb = $('batch-gate-box');
  if (res.fatalError) {
    gb.className = 'gate-box err';
    gb.innerHTML = `<strong>FATAL CSV ERROR (BLOCKED):</strong> ${escapeHtml(res.fatalError)}`;
  } else if (res.ok) {
    gb.className = 'gate-box ok';
    gb.innerHTML = `<strong>PASS — All ${total} SKUs compliant.</strong> Ready to export ${total}-page 1:1 mm DeviceCMYK Batch PDF.`;
  } else {
    gb.className = 'gate-box err';
    gb.innerHTML = `<strong>BLOCKED — ${failCnt} of ${total} SKU rows failed compliance or layout fit.</strong> Fix all errors before batch export.`;
  }

  $('btn-export-batch-pdf').disabled = !res.ok;
  $('batch-tbody').innerHTML = res.rows.map((r) => {
    const m = r.layout.metrics;
    const pTxt = m.phosphorusLimitMg !== null ? `${(m.phosphorusDoseMg / 1000).toFixed(3)} g / <${(m.phosphorusLimitMg / 1000).toFixed(1)} g` : 'N/A';
    const notes = r.errors.length
      ? r.errors.map((e) => `<code>${escapeHtml(e.code)}</code>: ${escapeHtml(e.msg)}`).join('<br>')
      : (r.warnings.length ? r.warnings.map((w) => `Warn: ${escapeHtml(w.msg)}`).join('<br>') : 'All checks passed');
    return `<tr>
      <td>${r.rowNum}</td>
      <td><strong>${escapeHtml(r.skuId)}</strong></td>
      <td>${escapeHtml(r.layout.state.market)} / ${escapeHtml(r.layout.state.productType)}</td>
      <td>${m.clampedWidthMm} x ${m.clampedHeightMm}</td>
      <td>${escapeHtml(pTxt)}</td>
      <td><strong class="${r.ok ? 'status-ok' : 'status-err'}">${r.ok ? 'PASS' : 'BLOCKED'}</strong></td>
      <td>${notes}</td>
    </tr>`;
  }).join('');

  if (!preserveFatal && res.ok) {
    $('batch-status').textContent = `Validated ${total} SKUs locally (0 network calls).`;
  }
}

$('csv-textarea').value = SAMPLE_BATCH_CSV;
$('csv-textarea').addEventListener('input', () => renderBatch(false));

$('btn-load-sample').addEventListener('click', () => {
  $('csv-textarea').value = SAMPLE_BATCH_CSV;
  renderBatch(false);
  $('batch-status').textContent = 'Loaded 3-SKU EU/UK sample CSV.';
});

$('btn-dl-template').addEventListener('click', () => {
  try {
    downloadCsvText(SAMPLE_BATCH_CSV, 'detergentlabel-v1-sample-3skus.csv');
    $('batch-status').textContent = 'Downloaded 3-SKU sample CSV template locally.';
  } catch (err) {
    $('batch-status').textContent = `Template download failed: ${err.message}`;
  }
});

$('input-csv-file').addEventListener('change', async (ev) => {
  const file = ev.target.files?.[0];
  ev.target.value = '';
  if (!file) return;
  try {
    $('csv-textarea').value = await file.text();
    renderBatch(true);
    $('batch-status').textContent = lastParsed?.ok
      ? `Loaded "${file.name}" (${lastParsed.rows.length} compliant SKUs).`
      : `Loaded "${file.name}" — BLOCKED (${lastParsed?.fatalError || 'compliance errors detected'}).`;
  } catch (err) {
    $('batch-status').textContent = `CSV read error: ${err.message}`;
  }
});

$('btn-export-batch-pdf').addEventListener('click', () => {
  try {
    const out = exportBatchPdfFromCsv($('csv-textarea').value);
    if (!out.ok || !out.pdfBytes) {
      renderBatch(true);
      $('batch-status').textContent = `Batch export blocked: ${out.fatalError || 'non-compliant rows'}.`;
      return;
    }
    downloadPdfBytes(out.pdfBytes, `detergentlabel-batch-${out.rows.length}skus-cmyk.pdf`);
    $('batch-status').textContent = `Exported ${out.rows.length}-page 1:1 mm DeviceCMYK Batch PDF locally.`;
  } catch (err) {
    $('batch-status').textContent = `Batch export failed: ${err.message}`;
  }
});

renderBatch(false);
