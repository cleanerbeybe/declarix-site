export const ddShieldRoute = {
  path: '/dd-shield/',
  title: 'D&D Shield for UK sea freight forwarders | Declarix',
  h1: 'Enterprise demurrage & detention protection — built into your shared inbox at a fraction of £30,000+ platforms.',
  description:
    'Stop letting calendar-day UK quay rent hit £131 to £248 a day on uncollected boxes, stop absorbing client goodwill write-offs, and catch carrier free-day and timestamp errors before you pay Maersk, MSC, or CMA CGM.',
}

const esc = (v) => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const eyebrow = 'FOR INDEPENDENT UK SEA FREIGHT FORWARDERS & NVOCCS'
const primaryCta = 'Get a Free 48-Hour Check on 3 UK D&D Bills'
const secondaryCta = 'Calculate Felixstowe / UK Quay Rent Exposure'
const trust = 'Keep 100% of any carrier overcharge we find · Zero IT project · Works alongside Sequoia, Descartes, and CargoWise.'

const problem = {
  heading: 'UK carriers bill in calendar days. One delayed container can wipe out an entire account\'s margin.',
  paras: [
    'In the UK, major lines including Maersk, CMA CGM, and MSC count free days and escalating tiers in calendar days — weekends and bank holidays included.',
    'On Maersk UK\'s public 2026 schedules, Terminal Storage (5 free days) and Combined Detention (7 free days) run concurrently: a single 40\' dry container sitting past Day 7 accrues £131/day (Days 8–10), £177/day (Days 11–12), £212/day (Days 13–14), and up to £248/day from Day 18+. Container xChange\'s benchmark puts Felixstowe at an average $488 USD per 20\' box by Day 14.',
    'The exposure is so severe that BIFA\'s 2025 Standard Trading Conditions cut the unpaid-goods disposal notice period from 21 days to 7 days just to cap spiralling storage liabilities.',
  ],
}

const agitate = {
  heading: 'Big enterprise forwarders spend $30k to $60k+ a year fighting D&D. Independent UK forwarders eat it.',
  cards: [
    ['Carrier Billing Drift Goes Unchecked:', 'U.S. FMC data (2020–2022) showed nine major ocean carriers billed ~$8.9B in D&D vs. ~$6.9B collected — a ~$2.0B (~22.5%) waived or uncollected gap. Across general freight billing, Gartner/Cass/Trax cite 5%–15% invoice error rates (~80% favoring the carrier). Yet without 45 minutes per bill to check Named-Account free days against actual discharge (DISC) and gate-out (GTOT) timestamps, independent desks just pay the invoice to avoid carrier credit holds.'],
    ['The "Goodwill Write-Off" Squeeze:', 'Even with BIFA Clause 20 indemnity, TT Club and BIFA document how forwarders routinely absorb late-arriving carrier bills as "goodwill" concessions when SME clients blame customs or forwarding delays — because the desk has no timestamped pre-expiry warning to prove otherwise.'],
    ['Locked Out of Enterprise Tools:', 'Visibility and audit platforms like Project44, FourKites, BlueCargo, and Gnosis sit behind $30,000–$60,000+/yr quote-only enterprise contracts and months of ERP integration — completely out of reach for a 10-to-150-person UK forwarder.'],
  ],
}

const solve = {
  heading: 'Prevention before free time expires. Day-by-day forensic proof when an invoice lands.',
  modules: [
    ['Mode 1 — 48-Hour Pre-Expiry Watchdog (Prevention):', 'Because Declarix already reads your pre-arrival Master B/Ls in your shared imports inbox for customs prep, it captures every container number automatically. When HMRC clears the entry and free time nears expiry without gate-out, Declarix prepares a 48-hour warning for the importer and haulier with the exact Day-1 quay-rent rate.'],
    ['Timestamped Client Liability Certificate (Margin Protection):', 'If the importer still fails to collect on time, you hold an airtight timeline — Discharge timestamp, HMRC MRN clearance timestamp, and your 48-hour pre-expiry warning — letting you re-bill valid charges cleanly instead of eating goodwill write-offs.'],
    ['Mode 2 — Stateful Day-by-Day Calendar Ledger & Maersk MyFinance 20-Second Card (Recovery):', 'Drop any multi-container carrier D&D or quay-rent PDF into Declarix. Our ledger checks every single calendar day against actual discharge (DISC), gate-out (GTOT), empty return (GTIN), terminal VBS/wind closures, and your stored Named-Account free days — with zero double-counting across progressive tiers. Outputs a penny-accurate Forensic Dispute PDF and a 20-second Maersk MyFinance portal card (or forwarder-domain email draft) so you dispute cleanly without risking carrier credit holds.'],
  ],
}

const complianceNote =
  'Built strictly for UK/EU maritime reality: calendar-day UK carrier schedules, split Port Storage vs. Combined Detention, zero third-party dispute emails that carriers ignore, and zero inapplicable U.S. FMC 30-day void claims.'

const primaryOfferLead = 'Free 48-Hour Forensic Check on 3 Recent UK D&D or Quay-Rent Invoices'
const primaryOfferRest = ' — send 3 recent Maersk, MSC, CMA CGM, or Felixstowe bills + your contracted free days (client name blanked out if preferred) → get back the full Day-by-Day Ledger audit + ready-to-submit MyFinance / carrier dispute pack. '
const primaryOfferKeep = 'Keep 100% of any overcharge found.'
const founding1 = 'Join 1 of 3–5 Conditional Free Founding UK Forwarder slots: 14 days · 25 Free Customs Credits + 10 Free D&D Shield Audits/Watched Boxes (£0 cash)'
const founding2 = 'Founding Forwarder Bundle (£499/mo)'
const founding3 = ' or unified credit tiers (£295 / £1,450 / £2,750/mo, upfront monthly via written quote, cancel anytime).'

export function renderDdShield(site, { navHtml, webmasterHtml }) {
  const canonical = `${site.origin}${ddShieldRoute.path}`
  const book = '/?src=static_dd-shield#book'
  const card = ([t, x]) => `<article class="dd-card"><p><strong>${esc(t)}</strong></p><p>${esc(x)}</p></article>`
  return `<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="${esc(ddShieldRoute.description)}" />
    <meta name="robots" content="index,follow,max-image-preview:large" />
    <meta name="theme-color" content="#16313d" />
    ${webmasterHtml}
    <link rel="canonical" href="${canonical}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="stylesheet" href="/static-routes.css" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Declarix" />
    <meta property="og:title" content="${esc(ddShieldRoute.title)}" />
    <meta property="og:description" content="${esc(ddShieldRoute.description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${site.origin}/og.jpg" />
    <title>${esc(ddShieldRoute.title)}</title>
    <style>
      .dd{max-width:1100px;margin:0 auto;padding:24px 16px 48px;overflow-wrap:anywhere}
      .dd section{margin:0 0 32px}
      .dd h1{font-size:clamp(28px,4.4vw,48px);line-height:1.12;margin:8px 0 16px}
      .dd h2{font-size:clamp(22px,2.8vw,30px);line-height:1.2;margin:0 0 16px}
      .dd-eyebrow{margin:0;font:700 12px/1.4 ui-monospace,monospace;letter-spacing:.1em;color:#5a6b73}
      .dd-sub{font-size:18px;line-height:1.55;max-width:70ch}
      .dd-cta{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0 12px}
      .dd-btn{display:inline-flex;flex-direction:column;align-items:flex-start;min-height:44px;justify-content:center;padding:12px 18px;border:2px solid #16313d;background:#16313d;color:#fff;font-weight:700;text-decoration:none;max-width:100%}
      .dd-btn.alt{background:#fff;color:#16313d}
      .dd-btn:hover,.dd-btn:focus-visible{background:#d99a1b;border-color:#d99a1b;color:#16313d}
      .dd-trust{margin:8px 0 0;font-size:14px;line-height:1.5;max-width:70ch;color:#3b4d55}
      .dd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px}
      .dd-card{border:2px solid #16313d;background:#fff;padding:16px}
      .dd-card p{margin:0 0 8px;line-height:1.55}
      .dd p{line-height:1.6}
      .pending-owner{outline:2px dashed #d99a1b;outline-offset:3px;display:block;margin:12px 0;padding:2px;max-width:100%}
      .pending-owner .pending-tag{display:block;width:max-content;max-width:100%;margin:0 0 4px;padding:1px 6px;font:700 10px/1.4 ui-monospace,monospace;letter-spacing:.08em;color:#6b4300;background:#fde9b8}
      .dd-btn.pending-owner{display:inline-flex;margin:0}
      .dd-note{border-left:4px solid #16313d;padding:8px 16px;background:#eef2f4}
    </style>
  </head>
  <body>
    <div class="docket">
      <header class="masthead">
        <a class="wordmark" href="/">DECLARIX</a>
        <div class="masthead-cell"><span>PRODUCT</span><strong>D&amp;D SHIELD</strong></div>
        <a class="masthead-cta" href="${book}">BOOK A CALL</a>
      </header>
      <nav class="route-nav" aria-label="Primary">${navHtml}</nav>
      <main class="dd" id="dd-shield">
        <section id="hero" aria-labelledby="dd-h1">
          <p class="dd-eyebrow">${esc(eyebrow)}</p>
          <h1 id="dd-h1">${esc(ddShieldRoute.h1)}</h1>
          <p class="dd-sub">${esc(ddShieldRoute.description)}</p>
          <div class="dd-cta">
            <a class="dd-btn" href="${book}">${esc(primaryCta)}</a>
            <a class="dd-btn alt pending-owner" href="#exposure" data-pending-approval="PE-217" data-pending-route="TBC"><span class="pending-tag">ROUTE PENDING</span>${esc(secondaryCta)}</a>
          </div>
          <p class="dd-trust">${esc(trust)}</p>
        </section>
        <section id="exposure" aria-labelledby="exposure-h">
          <h2 id="exposure-h">${esc(problem.heading)}</h2>
          ${problem.paras.map((p) => `<p>${esc(p)}</p>`).join('\n          ')}
        </section>
        <section id="agitate" aria-labelledby="agitate-h">
          <h2 id="agitate-h">${esc(agitate.heading)}</h2>
          <div class="dd-grid">${agitate.cards.map(card).join('')}</div>
        </section>
        <section id="solve" aria-labelledby="solve-h">
          <h2 id="solve-h">${esc(solve.heading)}</h2>
          <div class="dd-grid">${solve.modules.map(card).join('')}</div>
        </section>
        <section id="compliance" aria-labelledby="compliance-h">
          <h2 id="compliance-h">UK compliance note</h2>
          <p class="dd-note">${esc(complianceNote)}</p>
        </section>
        <section id="offer" aria-labelledby="offer-h">
          <div class="pending-owner" data-pending-approval="PE-217"><span class="pending-tag">PENDING OWNER WORDS</span><h2 id="offer-h">Zero-risk entry offer</h2></div>
          <p><strong>${esc(primaryOfferLead)}</strong>${esc(primaryOfferRest)}<strong>${esc(primaryOfferKeep)}</strong></p>
          <div class="pending-owner" data-pending-approval="PE-217">
            <span class="pending-tag">PENDING OWNER WORDS</span>
            <p>${esc(founding1)} → post-pilot <strong>${esc(founding2)}</strong>${esc(founding3)}</p>
          </div>
        </section>
      </main>
      <footer class="footer"><span>${site.company.toUpperCase()} · COMPANY ${site.companyNumber}</span><nav><a href="/privacy/">PRIVACY</a><a href="/security/">SECURITY</a><a href="/terms/">TERMS</a></nav></footer>
    </div>
  </body>
</html>`
}
