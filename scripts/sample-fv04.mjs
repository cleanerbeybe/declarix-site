import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const sampleFv04Route = {
  path: '/sample/fv-04/',
  title: 'Sample job SYNTH-FV04 | Declarix',
  h1: 'Job SYNTH-FV04',
  description: 'Synthetic sample data: five source documents and the fields read from them.',
}

const shipment = JSON.parse(readFileSync(fileURLToPath(new URL('./data/synth-fv04-shipment.json', import.meta.url)), 'utf8'))

const DOCS = {
  'commercial_invoice.pdf': 'Commercial invoice',
  'packing_list.pdf': 'Packing list',
  'bill_of_lading.pdf': 'Bill of lading',
  'certificate_of_origin.pdf': 'Certificate of origin',
  'freight_invoice.pdf': 'Freight invoice',
}
const INV = 'commercial_invoice.pdf', PL = 'packing_list.pdf', BL = 'bill_of_lading.pdf', COO = 'certificate_of_origin.pdf', FR = 'freight_invoice.pdf'

const val = (field) => (field && typeof field === 'object' && 'value' in field ? field.value : field)
const conf = (field) => (field && typeof field === 'object' && 'confidence' in field ? field.confidence : null)

export function sampleRows() {
  const { parties, shipment: sh, goods_items: goods, totals } = shipment
  const rows = []
  const add = (group, label, field, sources, raw) => rows.push({ group, label, value: String(raw ?? val(field)), confidence: conf(field), sources })
  const imp = parties.importer, exp = parties.exporter
  add('Importer', 'Importer name', imp.name, [INV, BL, COO, FR])
  add('Importer', 'Importer EORI', imp.eori_number, [INV])
  add('Importer', 'Importer address', null, [INV, FR], [imp.address.line1, imp.address.city, imp.address.postal_code, imp.address.country_code].join(', '))
  add('Exporter', 'Exporter name', exp.name, [INV, PL, BL, COO])
  add('Exporter', 'Exporter address', null, [INV], [exp.address.line1, exp.address.city, exp.address.postal_code, exp.address.country_code].join(', '))
  add('Transport', 'Transport mode', sh.transport_mode, [BL])
  add('Transport', 'Vessel', sh.vessel_name, [BL])
  add('Transport', 'Voyage', sh.voyage_number, [BL])
  add('Transport', 'Container', null, [BL, PL, FR], sh.container_numbers.join(', '))
  add('Transport', 'Bill of lading number', sh.bill_of_lading_number, [BL, FR])
  add('Ports', 'Port of loading', sh.port_of_loading, [BL])
  add('Ports', 'Port of discharge', sh.port_of_discharge, [BL])
  add('Ports', 'Departure date', sh.departure_date, [BL])
  add('Ports', 'Arrival date', sh.arrival_date, [BL])
  add('Invoice', 'Invoice number', sh.invoice_number, [INV, PL, COO, FR])
  add('Invoice', 'Invoice date', sh.invoice_date, [INV])
  add('Invoice', 'Incoterms', sh.incoterms, [INV], `${sh.incoterms.value} ${sh.incoterms_location}`)
  add('Invoice', 'Currency', sh.currency, [INV])
  add('Invoice', 'Country of origin', sh.country_of_origin, [INV, COO])
  for (const g of goods) {
    const n = `Line ${g.item_number}`
    add(n, 'Description', g.description, [INV, COO])
    add(n, 'HS code', g.hs_code, [INV])
    add(n, 'Quantity', g.quantity, [INV], `${g.quantity.value} ${g.unit}`)
    add(n, 'Net weight kg', g.net_weight_kg, [INV, PL])
    add(n, 'Gross weight kg', g.gross_weight_kg, [PL])
    add(n, 'Item value', g.item_value, [INV], `${g.item_value.value} ${g.currency}`)
    add(n, 'Packages', null, [PL], `${g.package_count} ${g.package_type}`)
  }
  add('Totals', 'Invoice total', totals.invoice_total, [INV], `${totals.invoice_total.value} ${totals.invoice_currency}`)
  add('Totals', 'Freight cost', totals.freight_cost, [FR], `${totals.freight_cost.value} ${totals.freight_currency}`)
  add('Totals', 'Total gross weight kg', totals.total_gross_weight_kg, [PL, BL])
  add('Totals', 'Total net weight kg', totals.total_net_weight_kg, [PL])
  add('Totals', 'Total packages', totals.total_packages, [PL, BL])
  return rows
}

const esc = (v) => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function renderSampleFv04(site, { navHtml, webmasterHtml }) {
  const rows = sampleRows()
  const docIds = Object.keys(DOCS)
  const docList = docIds
    .map((id, i) => `<button type="button" class="doc-tab" role="tab" data-doc="${id}" aria-selected="false" id="tab-${i}">${esc(DOCS[id])}<small>${id}</small></button>`)
    .join('')
  const docPanels = docIds
    .map((id) => {
      const mine = rows.filter((r) => r.sources.includes(id))
      return `<section class="doc-panel" data-doc-panel="${id}" hidden><h2>${esc(DOCS[id])}</h2><p class="mono">${id} · ${mine.length} fields</p><p><a href="/sample/fv-04/${id}" target="_blank" rel="noopener">Open source PDF</a></p><ul>${mine.map((r) => `<li>${esc(r.group)} · ${esc(r.label)}: ${esc(r.value)}</li>`).join('')}</ul></section>`
    })
    .join('')
  const body = rows
    .map(
      (r, i) =>
        `<tr tabindex="0" data-row="${i}" data-sources="${r.sources.join(' ')}"><td>${esc(r.group)}</td><th scope="row">${esc(r.label)}</th><td>${esc(r.value)}</td><td>${r.confidence === null ? '' : r.confidence}</td><td>${r.sources.map((s) => `<span class="src" data-src="${s}">${esc(DOCS[s])}</span>`).join(' ')}</td></tr>`,
    )
    .join('')
  return `<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="${esc(sampleFv04Route.description)}" />
    <meta name="robots" content="noindex,follow" />
    <meta name="theme-color" content="#16313d" />
    ${webmasterHtml}
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="stylesheet" href="/static-routes.css" />
    <title>${esc(sampleFv04Route.title)}</title>
    <style>
      .sample{max-width:1200px;margin:0 auto;padding:24px 16px;overflow-wrap:anywhere}
      .sample-label{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}
      .sample-label span{padding:4px 10px;font:700 12px/1.4 ui-monospace,monospace;letter-spacing:.08em;background:#16313d;color:#fff}
      .pending-owner{outline:2px dashed #d99a1b;outline-offset:3px;display:block;margin:12px 0;padding:2px}
      .pending-owner .pending-tag{display:block;width:max-content;max-width:100%;margin:0 0 4px;padding:1px 6px;font:700 10px/1.4 ui-monospace,monospace;letter-spacing:.08em;color:#6b4300;background:#fde9b8}
      .doc-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}
      .doc-tab{display:flex;flex-direction:column;align-items:flex-start;padding:8px 12px;border:1px solid #16313d;background:#fff;color:#16313d;font:inherit;cursor:pointer}
      .doc-tab small{font:11px ui-monospace,monospace;opacity:.7}
      .doc-tab[aria-selected="true"]{background:#16313d;color:#fff}
      .doc-panel{border:1px solid #16313d;padding:12px 16px;margin-bottom:16px}
      .doc-panel ul{margin:8px 0 0;padding-left:18px}
      .table-wrap{overflow-x:auto;max-width:100%}
      table.fields{border-collapse:collapse;width:100%;font-size:14px}
      table.fields th,table.fields td{border:1px solid #c9d3d8;padding:6px 8px;text-align:left;vertical-align:top}
      table.fields tr[data-row]{cursor:pointer}
      table.fields tr.active{background:#fde9b8;outline:2px solid #d99a1b}
      .src{display:inline-block;margin:1px 2px;padding:0 6px;border:1px solid #c9d3d8;font-size:12px}
      .src.hl{background:#16313d;color:#fff;border-color:#16313d}
      @media (max-width:640px){.sample{padding:16px}table.fields{font-size:13px}}
    </style>
  </head>
  <body>
    <div class="docket">
      <header class="masthead">
        <a class="wordmark" href="/">DECLARIX</a>
        <div class="masthead-cell"><span>JOB</span><strong>SYNTH-FV04</strong></div>
        <a class="masthead-cta" href="/?src=static_sample_fv-04#book">BOOK A CALL</a>
      </header>
      <nav class="route-nav" aria-label="Primary">${navHtml}</nav>
      <main class="sample" id="sample-fv04">
        <p class="sample-label"><span>SYNTHETIC SAMPLE DATA</span><span>Job SYNTH-FV04</span></p>
        <h1>${esc(sampleFv04Route.h1)}</h1>
        <p class="pending-owner" data-pending-approval="P1-3"><span class="pending-tag">PENDING OWNER WORDS</span>[OWNER WORDS: one-line explainer for this sample]</p>
        <h2>Source documents</h2>
        <div class="doc-tabs" role="tablist" aria-label="Source documents">${docList}</div>
        ${docPanels}
        <h2>Fields</h2>
        <div class="table-wrap"><table class="fields"><thead><tr><th>Group</th><th>Field</th><th>Value</th><th>Confidence</th><th>Source document</th></tr></thead><tbody>${body}</tbody></table></div>
      </main>
      <footer class="footer"><span>${site.company.toUpperCase()} · COMPANY ${site.companyNumber}</span><nav><a href="/privacy/">PRIVACY</a><a href="/security/">SECURITY</a><a href="/terms/">TERMS</a></nav></footer>
    </div>
    <script>
      (function () {
        var tabs = document.querySelectorAll('.doc-tab');
        var panels = document.querySelectorAll('.doc-panel');
        var rows = document.querySelectorAll('tr[data-row]');
        function showDoc(id) {
          tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.doc === id)); });
          panels.forEach(function (p) { p.hidden = p.dataset.docPanel !== id; });
        }
        function pick(row) {
          rows.forEach(function (r) { r.classList.toggle('active', r === row); });
          var srcs = row.dataset.sources.split(' ');
          document.querySelectorAll('.src').forEach(function (s) { s.classList.toggle('hl', row.contains(s) && srcs.indexOf(s.dataset.src) > -1); });
          showDoc(srcs[0]);
        }
        tabs.forEach(function (t) { t.addEventListener('click', function () { showDoc(t.dataset.doc); }); });
        rows.forEach(function (r) {
          r.addEventListener('click', function () { pick(r); });
          r.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(r); } });
        });
      })();
    </script>
  </body>
</html>`
}
