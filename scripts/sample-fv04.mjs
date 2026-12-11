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

export function sampleRows() {
  const { parties, shipment: sh, goods_items: goods, totals } = shipment
  const rows = []
  const add = (group, label, field, sources, raw) => rows.push({ group, label, value: String(raw ?? val(field)), sources })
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
  const pdf = (id) => `/sample/fv-04/${id}`
  const docTable = docIds
    .map((id) => {
      const n = rows.filter((r) => r.sources.includes(id)).length
      return `<li><a class="doc-link" href="${pdf(id)}" target="_blank" rel="noopener" data-src="${id}"><strong>${esc(DOCS[id])}</strong><span>${n} fields</span><em>Open source PDF ↗</em></a></li>`
    })
    .join('')
  const body = rows
    .map(
      (r, i) =>
        `<tr tabindex="0" data-row="${i}" data-label="${esc(r.label)}" data-value="${esc(r.value)}" data-sources="${r.sources.join(' ')}"${i === 0 ? ' class="active" aria-current="true"' : ''}><td data-col="Group">${esc(r.group)}</td><th scope="row" data-col="Field">${esc(r.label)}</th><td data-col="Value" class="val">${esc(r.value)}</td><td data-col="Source" class="srcs">${r.sources.map((s) => `<a class="src" href="${pdf(s)}" target="_blank" rel="noopener" data-src="${s}">${esc(DOCS[s])} ↗</a>`).join('')}</td></tr>`,
    )
    .join('')
  const first = rows[0]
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
      .trace{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:24px;align-items:start;margin-top:16px}
      .thread{position:sticky;top:16px;border:2px solid #16313d;background:#fff;padding:16px}
      .thread-kicker{margin:0;font:700 11px/1.4 ui-monospace,monospace;letter-spacing:.1em;color:#5a6b73}
      .thread-field{margin:6px 0 2px;font-size:15px;font-weight:700;color:#16313d}
      .thread-value{margin:0 0 12px;font:600 18px/1.35 ui-monospace,monospace;color:#16313d}
      .thread-docs{display:flex;flex-direction:column;gap:8px}
      .thread-open{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 14px;background:#16313d;color:#fff;font-weight:700;text-decoration:none;border:2px solid #16313d}
      .thread-open span{font:600 12px ui-monospace,monospace;opacity:.85}
      .thread-open:hover,.thread-open:focus-visible{background:#d99a1b;border-color:#d99a1b;color:#16313d}
      table.fields{border-collapse:collapse;width:100%;font-size:14px}
      table.fields th,table.fields td{border:1px solid #c9d3d8;padding:8px 10px;text-align:left;vertical-align:top}
      table.fields thead th{background:#eef2f4;font:700 11px/1.4 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase}
      table.fields tr[data-row]{cursor:pointer}
      table.fields tr[data-row]:hover{background:#f6f8f9}
      table.fields tr.active{background:#fde9b8;box-shadow:inset 4px 0 0 #d99a1b}
      table.fields tr.active:hover{background:#fde9b8}
      .val{font-family:ui-monospace,monospace}
      .src{display:inline-block;margin:2px 4px 2px 0;padding:3px 8px;border:1px solid #16313d;color:#16313d;font-size:12px;font-weight:600;text-decoration:none;background:#fff}
      .src:hover,.src:focus-visible,tr.active .src{background:#16313d;color:#fff}
      .docs{list-style:none;margin:8px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
      .doc-link{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid #16313d;color:#16313d;text-decoration:none;background:#fff}
      .doc-link span{font:12px ui-monospace,monospace;opacity:.75}
      .doc-link em{font-style:normal;font-size:13px;font-weight:700}
      .doc-link:hover,.doc-link:focus-visible,.doc-link.hl{background:#16313d;color:#fff}
      @media (max-width:980px){
        .trace{grid-template-columns:1fr}
        .thread{position:sticky;top:auto;bottom:0;z-index:5;order:2;padding:10px 12px;box-shadow:0 -6px 18px rgba(22,49,61,.18)}
        .thread-kicker{display:none}
        .thread-field{margin:0;font-size:13px}
        .thread-value{margin:0 0 8px;font-size:15px}
        .thread-docs{flex-direction:row;flex-wrap:wrap;gap:6px}
        .thread-open{flex:1 1 140px;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 12px;font-size:14px;overflow-wrap:normal}
        .thread-open span{font-size:11px}
        .fields-wrap{order:1}
      }
      @media (max-width:640px){
        .sample{padding:16px}
        table.fields,table.fields tbody{display:block}
        table.fields thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
        table.fields tr[data-row]{display:grid;grid-template-columns:1fr;gap:2px;margin:0 0 10px;padding:12px;border:1px solid #c9d3d8;background:#fff}
        table.fields tr.active{box-shadow:inset 4px 0 0 #d99a1b;border-color:#d99a1b}
        table.fields th,table.fields td{border:0;padding:0}
        table.fields td[data-col="Group"]{font:700 11px/1.4 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#5a6b73}
        table.fields th[data-col="Field"]{font-size:15px}
        table.fields td.val{font-size:15px;margin-bottom:6px}
      }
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
        <div class="trace">
          <div class="fields-wrap">
            <h2 id="fields-h">Fields</h2>
            <table class="fields" aria-labelledby="fields-h"><thead><tr><th>Group</th><th>Field</th><th>Value</th><th>Source document</th></tr></thead><tbody>${body}</tbody></table>
          </div>
          <aside class="thread" aria-labelledby="thread-h" aria-live="polite">
            <p class="thread-kicker" id="thread-h">SOURCE THREAD</p>
            <p class="thread-field" data-thread-field>${esc(first.label)}</p>
            <p class="thread-value" data-thread-value>${esc(first.value)}</p>
            <div class="thread-docs" data-thread-docs>${first.sources.map((s) => `<a class="thread-open" href="${pdf(s)}" target="_blank" rel="noopener">${esc(DOCS[s])}<span>Open source PDF ↗</span></a>`).join('')}</div>
          </aside>
        </div>
        <h2 id="docs-h">Source documents</h2>
        <ul class="docs" aria-labelledby="docs-h">${docTable}</ul>
      </main>
      <footer class="footer"><span>${site.company.toUpperCase()} · COMPANY ${site.companyNumber}</span><nav><a href="/privacy/">PRIVACY</a><a href="/security/">SECURITY</a><a href="/terms/">TERMS</a></nav></footer>
    </div>
    <script>
      (function () {
        var NAMES = ${JSON.stringify(DOCS)};
        var rows = document.querySelectorAll('tr[data-row]');
        var fieldEl = document.querySelector('[data-thread-field]');
        var valueEl = document.querySelector('[data-thread-value]');
        var docsEl = document.querySelector('[data-thread-docs]');
        var docLinks = document.querySelectorAll('.doc-link');
        function pick(row) {
          rows.forEach(function (r) { var on = r === row; r.classList.toggle('active', on); if (on) { r.setAttribute('aria-current', 'true'); } else { r.removeAttribute('aria-current'); } });
          var srcs = row.dataset.sources.split(' ');
          fieldEl.textContent = row.dataset.label;
          valueEl.textContent = row.dataset.value;
          docsEl.textContent = '';
          srcs.forEach(function (id) {
            var a = document.createElement('a');
            a.className = 'thread-open'; a.href = '/sample/fv-04/' + id; a.target = '_blank'; a.rel = 'noopener';
            a.textContent = NAMES[id];
            var s = document.createElement('span'); s.textContent = 'Open source PDF ↗'; a.appendChild(s);
            docsEl.appendChild(a);
          });
          docLinks.forEach(function (d) { d.classList.toggle('hl', srcs.indexOf(d.dataset.src) > -1); });
        }
        rows.forEach(function (r) {
          r.addEventListener('click', function (e) { if (e.target.closest('a')) return; pick(r); });
          r.addEventListener('keydown', function (e) { if (e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(r); } });
          r.addEventListener('focusin', function () { pick(r); });
        });
        if (rows[0]) pick(rows[0]);
      })();
    </script>
  </body>
</html>`
}
