import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Flip } from 'gsap/Flip'
import { TextPlugin } from 'gsap/TextPlugin'
import { SplitText } from 'gsap/SplitText'
import type Lenis from 'lenis'
import { CONFIG, isConfigured } from './config'
import { getAttribution, initAnalytics, track } from './analytics'
import { documents, flights, mobileMovements, packRows, questions, specimens } from './data'
import { PaperWorld } from './world'

type ButtonTone = 'primary' | 'secondary'
type BookingStatus = 'loading' | 'ready' | 'missing' | 'error'

declare global {
  interface Window {
    Bookings?: {
      inlineEmbed: (options: { url: string; parent: string; height: string }) => void
    }
  }
}

function appPath(path: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  if (!base) return path
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

function getStoredSource() {
  return getAttribution().source
}

function buildMailto(src: string) {
  const subject = encodeURIComponent(`20-minute numbers call — [your company] — via DCLRX-H1/${src}`)
  const body = encodeURIComponent(
    'Our customs system: [Sequoia / Descartes / other]\nDeclarations per week, roughly: [ ]\nMinutes per declaration today: [ ]\nLoaded clerk cost, roughly: [ ]\nBest contact: [ ]',
  )
  return `mailto:${CONFIG.packEmail}?subject=${subject}&body=${body}`
}

const costPresets = [
  {
    title: 'THE 12-CLERK DESK',
    volume: 480,
    lines: ['480 DECLARATIONS / WK', 'COST / DECLARATION £7.95 → £2.45', 'BOTTOM LINE £137,280 / YR'],
    close: ['THE CAPACITY OF ~3 MORE CLERKS. HIRED BY NOBODY.'],
  },
  {
    title: 'THE 6-CLERK DESK',
    volume: 210,
    lines: ['210 DECLARATIONS / WK', 'COST / DECLARATION £7.95 → £2.45', 'BOTTOM LINE £60,060 / YR'],
    close: ['PEAK SEASON STOPS MEANING OVERTIME.'],
  },
  {
    title: 'THE GROWTH PROBLEM',
    volume: null,
    lines: ['BOOK UP 40% · HEADCOUNT FLAT', 'MORE DECLARATIONS · SAME DESK'],
    close: ['GROW DECLARATIONS, NOT PAYROLL.', 'MORE MARGIN ON EVERY JOB.'],
  },
]


function Button({
  href,
  children,
  tone = 'primary',
  onClick,
  className = '',
  'data-pending-approval': pendingApproval,
  'data-pending-route': pendingRoute,
}: {
  href: string
  children: ReactNode
  tone?: ButtonTone
  onClick?: () => void
  className?: string
  'data-pending-approval'?: string
  'data-pending-route'?: string
}) {
  return (
    <a className={`btn btn-${tone} ${className}`} href={href} onClick={onClick} data-pending-approval={pendingApproval} data-pending-route={pendingRoute}>
      {children}
    </a>
  )
}

function CountUp({
  value,
  formatter = (number) => Math.round(number).toLocaleString('en-GB'),
}: {
  value: number
  formatter?: (number: number) => string
}) {
  const previous = useRef(value)
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    const from = previous.current
    const to = value
    previous.current = value
    if (from === to) {
      setDisplay(to)
      return
    }

    const start = performance.now()
    let frame = 0
    const animate = (now: number) => {
      const progress = Math.min((now - start) / 500, 1)
      const eased = 1 - (1 - progress) ** 3
      setDisplay(from + (to - from) * eased)
      if (progress < 1) frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <>{formatter(display)}</>
}

function PaperGrain() {
  return (
    <svg className="paper-grain" aria-hidden="true">
      <filter id="paper-noise">
        <feTurbulence baseFrequency="0.9" numOctaves="2" seed="9" type="fractalNoise" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#paper-noise)" />
    </svg>
  )
}

function Stamp({
  ring,
  centre,
  className = '',
}: {
  ring: string
  centre: string
  className?: string
}) {
  const id = `stamp-${ring.replace(/[^a-z0-9]/gi, '').slice(0, 14)}`
  return (
    <svg className={`stamp ${className}`} viewBox="0 0 170 170" aria-hidden="true">
      <defs>
        <path id={id} d="M 31 85 a 54 54 0 1 1 108 0 a 54 54 0 1 1 -108 0" />
      </defs>
      <g className="stamp-offset">
        <circle cx="85" cy="85" r="73" />
        <circle cx="85" cy="85" r="58" />
        <text>
          <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
            {ring}
          </textPath>
        </text>
        <line x1="42" y1="85" x2="128" y2="85" />
        {centre.split(' · ').map((line, index) => (
          <text className="stamp-centre" key={line} x="85" y={centre.includes(' · ') ? 74 + index * 30 : 90}>
            {line}
          </text>
        ))}
      </g>
      <g>
        <circle cx="85" cy="85" r="73" />
        <circle cx="85" cy="85" r="58" />
        <text>
          <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
            {ring}
          </textPath>
        </text>
        <line x1="42" y1="85" x2="128" y2="85" />
        {centre.split(' · ').map((line, index) => (
          <text className="stamp-centre" key={line} x="85" y={centre.includes(' · ') ? 74 + index * 30 : 90}>
            {line}
          </text>
        ))}
      </g>
    </svg>
  )
}

function Signature() {
  return (
    <svg className="signature" viewBox="0 0 260 86" aria-label="Declarix signature">
      <path d="M14 54 C42 18, 70 18, 79 48 S105 81, 131 41 C143 23, 162 24, 151 53 C142 76, 178 76, 201 45 C217 24, 238 24, 244 51" />
    </svg>
  )
}

function Header({
  source,
  setSource,
}: {
  source: string
  setSource: (src: string) => void
}) {
  const [barDismissed, setBarDismissed] = useState(
    () => sessionStorage.getItem('dclrx-mm-dismissed') === '1',
  )
  const today = new Date().toISOString().slice(0, 10)
  const multimodalLive = today <= CONFIG.multimodalBarUntil && !barDismissed

  function useMultimodalSource() {
    if (source === 'direct') {
      sessionStorage.setItem('dclrx-src', 'multimodal')
      setSource('multimodal')
    }
  }

  return (
    <>
      <header className="site-header" aria-label="Declarix form header">
        <a className="wordmark" href="#top" aria-label="Declarix home">
          <span className="mark" />
          <span>
            <strong>DECLARIX</strong>
            <small>MORE ENTRIES · NO NEW HEADCOUNT · BETTER MARGINS</small>
          </span>
        </a>
        <div className="header-cell">
          <span>FORM REF</span>
          <strong>DCLRX-H1</strong>
        </div>
        <div className="header-cell">
          <span>ISSUE</span>
          <strong>4.2 · JUL 2026</strong>
        </div>
        <div className="header-cell header-slots">
          <span>FIRST STEP</span>
          <strong>20-MIN NUMBERS CALL</strong>
        </div>
        <nav className="header-nav" aria-label="Page sections">
          <a href="#job">THE 3×</a>
          <a href="#numbers">ROI</a>
          <a href="#system">INTEGRATIONS</a>
          <a href="#security">SECURITY</a>
        </nav>
        <Button href="#book" className="header-cta" onClick={() => track('cta_book_click', { source })}>
          <span className="full-label">Book the 20-minute numbers call</span>
          <span className="short-label">Book the call</span>
        </Button>
      </header>
      {multimodalLive ? (
        <a className="multimodal-bar" href="#book" onClick={useMultimodalSource}>
          <span>
            MET US AT MULTIMODAL (NEC · 30 JUN–2 JUL)? Mention it when you book — we'll pick up
            where the conversation left off. →
          </span>
          <button
            aria-label="Dismiss Multimodal bar"
            type="button"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              sessionStorage.setItem('dclrx-mm-dismissed', '1')
              setBarDismissed(true)
            }}
          >
            ×
          </button>
        </a>
      ) : null}
    </>
  )
}

function SectionTitle({ box, title }: { box: string; title: string }) {
  return (
    <div className="section-title reveal">
      <span data-box-tag={box}>{box}</span>
      <h2>{title}</h2>
    </div>
  )
}

// v2.5 B1.1 / v3.0 §1 — every cell a verifiable fact; unresolved tokens ship dark, never literal
function ProvenanceStrip() {
  const cells = [
    'MULTIMODAL 2026 — NEC, ATTENDED',
    isConfigured(CONFIG.iccFinalistYear) ? `ICC SEAMLESS TRADE FINALIST ${CONFIG.iccFinalistYear}` : '',
    isConfigured(CONFIG.companyNo) ? `UK REGISTERED — CO. ${CONFIG.companyNo}` : 'UK REGISTERED',
    'BUILT IN LEICESTER',
  ].filter(Boolean)
  return (
    <div className="provenance-strip reveal" aria-label="Provenance">
      {cells.map((cell) => (
        <span key={cell}>{cell}</span>
      ))}
    </div>
  )
}

// v2.5 B1.3 — sockets ship dark; the day the first pilot quote lands, populate CONFIG.testimonials
function TestimonialStrip() {
  if (CONFIG.testimonials.length === 0) return null
  return (
    <section className="box" aria-label="What desks say">
      <div className="box-inner">
        <div className="testimonial-strip">
          {CONFIG.testimonials.map((item) => (
            <blockquote key={item.name}>
              <p>{item.quote}</p>
              <footer>
                {item.name} · {item.title} · <span>{item.firm}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  )
}

// v3.0 §2 / v4.0 — the ink-duotone film hero: the physical world behind, the
// paperwork in front. The film plays on every viewport (615KB loop, poster is
// still the LCP element); reduced-motion and Save-Data keep the poster still.
function HeroMedia() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [filmAllowed, setFilmAllowed] = useState(false)
  const [smallViewport, setSmallViewport] = useState(false)

  useEffect(() => {
    if (!isConfigured(CONFIG.heroLoopUrl)) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const connection = (navigator as { connection?: { saveData?: boolean } }).connection
    const saveData = Boolean(connection?.saveData)
    // phones fetch the 960px encode (~40% of the bytes, identical at that scale)
    setSmallViewport(window.matchMedia('(max-width: 980px)').matches)
    setFilmAllowed(!reduceMotion && !saveData)
  }, [])

  useEffect(() => {
    // 0.75× — the terminal moves at dawn pace, not showreel pace
    if (filmAllowed && videoRef.current) videoRef.current.playbackRate = 0.75
  }, [filmAllowed])

  useEffect(() => {
    // iOS Low Power Mode rejects autoplay; a real gesture may start playback
    if (!filmAllowed) return
    const tryPlay = () => {
      const video = videoRef.current
      if (video?.paused) video.play().catch(() => undefined)
    }
    window.addEventListener('touchstart', tryPlay, { passive: true })
    window.addEventListener('scroll', tryPlay, { passive: true })
    return () => {
      window.removeEventListener('touchstart', tryPlay)
      window.removeEventListener('scroll', tryPlay)
    }
  }, [filmAllowed])

  return (
    <div className="hero-media" aria-hidden="true">
      {/* the poster is ALWAYS the base layer (and the LCP element); the film
          fades in over it only once frames are genuinely flowing, so no
          autoplay policy or browser quirk can leave the hero blank */}
      <picture>
        <source media="(max-width: 980px)" srcSet={appPath(CONFIG.heroPosterTall)} />
        <img
          className="hero-poster"
          src={appPath(CONFIG.heroPosterWide)}
          alt=""
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      {filmAllowed ? (
        <video
          className="hero-film"
          key={smallViewport ? 'hero-960' : 'hero-1600'}
          ref={videoRef}
          autoPlay
          muted
          playsInline
          loop
          preload="metadata"
          onPlaying={(event) => event.currentTarget.classList.add('is-playing')}
        >
          {/* VP9 first (Chrome/Firefox), H.264 mp4 fallback (Safari/iOS/all) */}
          <source
            src={appPath(CONFIG.heroLoopUrl.replace(/\.mp4$/, smallViewport ? '-960.webm' : '.webm'))}
            type="video/webm"
          />
          <source
            src={appPath(smallViewport ? CONFIG.heroLoopUrl.replace(/\.mp4$/, '-960.mp4') : CONFIG.heroLoopUrl)}
            type="video/mp4"
          />
        </video>
      ) : null}
      <div className="hero-scrim" />
    </div>
  )
}

function ExceptionsPanel() {
  return (
    <aside className="exc-panel" aria-label="Sample job: exceptions first">
      <p className="exc-head">
        <span>SAMPLE JOB · 3 DOCUMENTS · 1 EXCEPTION</span>
        <em>Sample</em>
      </p>
      <div className="exc-field">
        <span className="exc-label">GROSS MASS</span>
        <div className="exc-compare">
          <div className="exc-cell is-ok">
            <small>D1 Commercial invoice</small>
            <strong>8,412 kg</strong>
            <i className="chip chip-ok">✓</i>
          </div>
          <div className="exc-cell is-ok">
            <small>D3 Packing list</small>
            <strong>8,412 kg</strong>
            <i className="chip chip-ok">✓</i>
          </div>
          <div className="exc-cell is-warn">
            <small>D4 Bill of lading</small>
            <strong>8,421 kg</strong>
            <i className="chip chip-warn">⚠</i>
          </div>
        </div>
        <span className="chip chip-conflict">CONFLICT — CLERK DECIDES</span>
      </div>
      <div className="exc-crop" aria-hidden="true">
        <i className="bar w70" />
        <i className="bar w50" />
        <b className="exc-hit">GROSS WT 8,421 KG</b>
        <i className="bar w60" />
        <i className="bar w40" />
      </div>
      <p className="exc-caption">D4 · P.1 · L.13</p>
      <p className="exc-foot">41 fields agreed and traced · 1 exception for your clerk</p>
    </aside>
  )
}

function Hero({ source }: { source: string }) {
  return (
    <section className="hero-section" id="top" aria-labelledby="hero-title">
      <HeroMedia />
      <div className="hero-copy">
        <p className="kicker reveal">
          BUILT IN LEICESTER FOR INDEPENDENT UK CUSTOMS DESKS
          <span className="kicker-line2">
            EXCEPTIONS FIRST: DECLARIX CLEARS WHAT AGREES AND SHOWS YOUR CLERK WHAT DOES NOT.
          </span>
        </p>
        <h1 className="hero-title" id="hero-title">
          <span className="hero-line">
            Make more profit on every UK import declaration — with the same team and same software.
          </span>
        </h1>
        <p className="hero-support reveal">No new headcount. More margin on every declaration.</p>
        <p className="hero-body reveal">
          Declarix sits silently behind your shared imports inbox ahead of Sequoia, Descartes, or BluJay. It builds the draft H1 declaration, runs senior-level cross-checks, writes the client chase email before the 3pm cut-off, and saves a signed 4-year HMRC audit trail.
        </p>
        <p className="price-cue reveal">TYPICAL PROCESSING: ~200 SECONDS · EVERY FIELD LINKED TO ITS SOURCE</p>
        <div className="cta-row reveal">
          <Button href="#job" tone="secondary" onClick={() => track('cta_3x_click', { source })}>
            See where the 3× comes from
          </Button>
          <Button href="#book" onClick={() => track('cta_book_click', { source })}>
            Book a 15-Min Live Pack & Margin Call
          </Button>
          <Button
            href="#free-tools"
            tone="secondary"
            className="pending-owner"
            data-pending-approval="PE-217"
            data-pending-route="/tools/customs-broker-margin-calculator/"
            onClick={() => track('cta_margin_test_click', { source })}
          >
            <span className="pending-tag">ROUTE PENDING</span>
            Run the 3-Min H1 Margin Stress Test (Free)
          </Button>
        </div>
        <p className="trust-micro reveal">
          Keep your existing filing system & port badges · Declarix never submits to HMRC · Your clerk reviews and stays in full control.
        </p>
      </div>
      <ExceptionsPanel />
      <div className="hero-pile" aria-hidden="true">
        {documents.slice(0, 5).map((doc, index) => (
          <div className={`peek-doc peek-${index + 1}`} data-doc-id={`d${index + 1}`} key={doc.tag}>
            <span>{doc.tag}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

function PaperDocument({ doc, index }: { doc: (typeof documents)[number]; index: number }) {
  return (
    <article className={`paper-doc paper-doc-${index + 1}`} data-doc-id={`d${index + 1}`}>
      <header>{doc.tag}</header>
      <strong>{doc.title}</strong>
      {doc.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <div className="doc-rule" />
    </article>
  )
}

function EntryGrid({ selected, setSelected }: { selected: number; setSelected: (index: number) => void }) {
  return (
    <div className="entry-grid" aria-label="Entry pack worked example">
      <header>
        <strong>ENTRY PACK — DRAFT</strong>
        <span>
          JOB REF DX-2216 · LANDED 08:52 · PACK <b className="pack-clock">08:52</b>
        </span>
        <i className="grid-stamp-mark">PACK COMPLETE</i>
      </header>
      <div className="entry-grid-body">
        {packRows.map((row, index) => (
          <button
            className={`entry-grid-row ${index === selected ? 'is-selected' : ''} ${
              index === 2 || row.row.includes('COMMODITY') ? 'flag-row' : ''
            }`}
            key={`${row.row}-${row.value}`}
            type="button"
            onClick={() => {
              setSelected(index)
              track('pack_field_tap', { row: row.row })
            }}
          >
            <span>{row.row}</span>
            <strong>{row.value}</strong>
          </button>
        ))}
      </div>
    </div>
  )
}

function AssemblyScene({ source }: { source: string }) {
  const [selected, setSelected] = useState(2)
  const row = packRows[selected]

  return (
    <section className="box assembly-box" id="job" aria-labelledby="job-title">
      <div className="box-inner">
        <div className="section-title reveal">
          <span>BOX 2</span>
          <h2 id="job-title">Where the 3× comes from.</h2>
        </div>
        <p className="standfirst reveal">
          Customer paperwork in. CDS-ready entry pack out. Watch one real-shaped job go through.
        </p>
      </div>
      <div
        className="assembly-pin"
        aria-label="A messy customs job assembles into a CDS-ready entry pack with evidence pinned to every field."
      >
        <div className="assembly-stage">
          <div className="mobile-story-steps" aria-label="Mobile assembly sequence">
            {mobileMovements.map((movement) => (
              <article className="mobile-story-step" key={movement.tag}>
                <span>{movement.tag}</span>
                <strong>{movement.title}</strong>
                <p>{movement.copy}</p>
                {movement.chips ? (
                  <div className="mobile-scan-values" aria-hidden="true">
                    {movement.chips.map((chip, index) => (
                      <i key={chip} style={{ animationDelay: `${index * 0.18}s` }}>
                        {chip}
                      </i>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
          <div className="assembly-caption">
            <p className="type-caption caption-one">08:52 — THE JOB LANDS.</p>
            <p className="type-caption caption-two">
              ONE JOB: 6 ATTACHMENTS · 3 FORMATS · 43 LINES · 2 INVOICES, AMALGAMATED
            </p>
            <p className="type-caption caption-three">
              KEYED BY HAND, THIS IS ~50 MINUTES OF A CLERK'S MORNING.
            </p>
            <p className="type-caption caption-four">OR NO ONE KEYS IT.</p>
          </div>
          <div className="docs-stage">
            <div className="scan-band" aria-hidden="true" />
            <div className="source-ghost ghost-0" aria-hidden="true" />
            <div className="source-ghost ghost-1" aria-hidden="true" />
            <div className="source-ghost ghost-2" aria-hidden="true" />
            <div className="source-ghost ghost-3" aria-hidden="true" />
            <div className="source-ghost ghost-4" aria-hidden="true" />
            {documents.map((doc, index) => (
              <PaperDocument doc={doc} index={index} key={doc.tag} />
            ))}
          </div>
          <svg className="tether-layer" aria-hidden="true" viewBox="0 0 1000 620" preserveAspectRatio="none">
            {/* v2.5 B4.1 — orthogonal routed connectors: horizontal → elbow → vertical → grid row.
                Routed lines read as engineering; each flight gets its own bus lane so nothing crosses. */}
            {flights.map((flight, index) => {
              const startX = 245 + index * 9
              const startY = 120 + index * 42
              const busX = 640 - index * 12
              const endY = 118 + index * 38
              return (
                <path
                  className={`tether tether-${index}`}
                  d={`M ${startX} ${startY} H ${busX} V ${endY} H 700`}
                  key={flight.row}
                />
              )
            })}
          </svg>
          <div className="pack-side">
            <EntryGrid selected={selected} setSelected={setSelected} />
            <div className="flight-deck" aria-hidden="true">
              {flights.map((flight, index) => (
                <span className={`flight-chip flight-${index}`} key={flight.row}>
                  {flight.value}
                  {flight.note ? <small>{flight.note}</small> : null}
                </span>
              ))}
            </div>
            <div className="flag-cards">
              <article>
                <span>PROPOSED — FOR YOUR CLERK'S CONFIRMATION</span>
                <p>
                  6912 00 — ceramic tableware, stoneware. Reasoned from the line descriptions and
                  the other documents in this job. Indicative duty shown from the UK tariff.
                </p>
                <em>CHECKED AGAINST THE SOURCE</em>
              </article>
              <article>
                <span>INCOTERM — CONFLICT</span>
                <p>Invoice says CIF; the 14:22 email says CIP. Flagged, not guessed.</p>
              </article>
            </div>
            <div className="evidence-copy" id="evidence">
              <h3>Every field shows its working.</h3>
              <p>
                Tap any value and its source lights up — document, page and line. Your clerk can
                check the job without hunting back through the original paperwork.
              </p>
            </div>
            <div className="handover-card">
              <div>
                <strong>ENTRY PACK DX-2216</strong>
                <span>43 LINES · CDS-READY EXPORT</span>
                <small>PREPARED BY DECLARIX · CHECKED BY __________ (YOUR CLERK)</small>
              </div>
              <div className="slot-toggle">
                <button type="button">SEQUOIA</button>
                <button type="button">DESCARTES E-CUSTOMS</button>
                <button type="button">CUSTOMER INTEGRATION</button>
              </div>
              <Stamp className="stamp-animated" ring="DECLARIX · PACK COMPLETE · 09:07" centre="CDS · READY" />
            </div>
            <div className="handover-caption">
              <strong>Keep Sequoia. Keep Descartes. Lose the keying.</strong>
              <span>
                LANDED 08:52 → PACK 08:56 → CHECKED &amp; SUBMITTED 09:05. THE OTHER 40 MINUTES GO
                BACK TO THE DESK.
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="box-inner aftermath">
        <div className="live-pack reveal">
          <div>
            <SectionTitle box="WORKED EXAMPLE" title="The pack stays live for checking." />
            <p>
              Every row can be opened. The source reference, document, page and line stay attached
              to the value your clerk approves.
            </p>
          </div>
          <div className="live-grid-card">
            <EntryGrid selected={selected} setSelected={setSelected} />
            <div className="evidence-popover">
              <span>{row.ref}</span>
              <strong>{row.row}</strong>
              <p>{row.value}</p>
              <small>SOURCE: {row.source}</small>
              <a href="#job">↗ view in place</a>
            </div>
          </div>
        </div>
        <div className="cta-row centred">
          <Button href="#numbers" tone="secondary" onClick={() => track('cta_roi_click', { source })}>
            See the desk economics
          </Button>
          <Button href="#book" onClick={() => track('cta_book_click', { source })}>
            Book the 20-minute numbers call
          </Button>
        </div>
        <p className="mono-note">THE PRODUCT OUTPUT ABOVE IS A WORKED EXAMPLE. YOUR CLERK STILL CHECKS AND APPROVES.</p>
      </div>
    </section>
  )
}

function AnyFile({ source }: { source: string }) {
  return (
    <section className="box" id="files" aria-labelledby="files-title">
      <div className="box-inner two-col">
        <div>
          <SectionTitle box="BOX 4" title="It reads what your customers actually send." />
          <p>
            PDF invoices, spreadsheets with merged cells, scans, phone photos of delivery notes,
            forwarded email chains, the 300-line packing list. If a clerk can read it, Declarix can
            turn it into a job they can check.
          </p>
          <h3>Bring the workflow that eats the morning.</h3>
          <a className="text-link" href="#book" onClick={() => track('cta_book_click', { source })}>
            map it on the 20-minute call →
          </a>
        </div>
        <div className="specimen-marquee" aria-label="Example customer files">
          <div>
            {[...specimens, ...specimens].map((item, index) => (
              <article className={`specimen ${item.includes('D6 · FROM THE JOB ABOVE') ? 'specimen-from-job' : ''}`} key={`${item}-${index}`}>
                <span>{item}</span>
                <p>DECLARIX INTAKE · ANY FILE</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function SystemSection() {
  return (
    <section className="box" id="system" aria-labelledby="system-title">
      <div className="box-inner">
        <SectionTitle box="BOX 5" title="Keep your customs system. Remove the manual build." />
        <p className="wide-copy">
          Declarix returns CDS-ready exports for Sequoia, Descartes e-Customs and customer
          integrations. Your team keeps the filing system, badge and approval process it already knows.
        </p>
        <div className="integration-wall reveal" aria-label="Customs system integrations">
          <div>
            <span>SEQUOIA</span>
            <span>DESCARTES E-CUSTOMS</span>
            <span>CDS / CUSTOMER INTEGRATION</span>
          </div>
          <p className="mono-note">THE SYSTEMS UK DESKS ALREADY RUN.</p>
        </div>
        <div className="flow-strip reveal">
          <span className="flow-pack-token" aria-hidden="true">PACK</span>
          {['CUSTOMER PAPERWORK', 'DECLARIX', "YOUR CLERK'S CHECK", 'SEQUOIA / DESCARTES', 'HMRC CDS'].map(
            (node) => (
              <div className={node === 'DECLARIX' ? 'flow-node flow-cleared' : 'flow-node'} key={node}>
                <span>{node}</span>
                {node === 'DECLARIX' ? (
                  <>
                    <small>~200 SECONDS</small>
                    <small>CDS-READY, SOURCE-LINKED OUTPUT</small>
                  </>
                ) : null}
                {node === "YOUR CLERK'S CHECK" ? <small>STILL YOURS</small> : null}
              </div>
            ),
          )}
        </div>
        <p className="mono-note">
          NO REPLACEMENT PROJECT. DOCUMENTS IN. CHECKED ENTRY DATA OUT.
        </p>
        <p className="mono-note intake-note">ON THE CALL: MAP YOUR SYSTEM, EXPORT ROUTE AND FIRST DECLARATION WORKFLOW.</p>
      </div>
    </section>
  )
}

function SecuritySection() {
  return (
    <section className="box dark-box" id="security" aria-labelledby="security-title">
      {/* v2.5 B3.2 — container stacks, ink-dominant duotone, fixed at 10-12%: depth without noise */}
      <img
        className="dark-box-backdrop"
        src={appPath('/exhibits/box6-stacks.jpg')}
        alt=""
        loading="lazy"
        decoding="async"
        aria-hidden="true"
      />
      <div className="schedule-tag schedule-tag-top">CONTINUATION SHEET · SECURITY SCHEDULE — FORM DCLRX-H1</div>
      <div className="box-inner two-col">
        <div>
          <SectionTitle box="BOX 6" title="Your data is not the product." />
          <p>
            Customer documents are processed for the job, returned with the entry pack and never
            used to train models. Before live data moves, your team receives the deployment details
            it needs for security and data review.
          </p>
        </div>
        <div className="shred-stage" aria-hidden="true">
          {documents.slice(0, 5).map((doc, index) => (
            <div className={`shred-doc shred-${index}`} key={doc.tag}>
              <span>{doc.tag}</span>
              {Array.from({ length: 6 }).map((_, strip) => (
                <i key={strip} />
              ))}
            </div>
          ))}
          <div className="shred-ghost shred-ghost-1" />
          <div className="shred-ghost shred-ghost-2" />
          <div className="shred-ghost shred-ghost-3" />
          <div className="ledger">
            <p>
              <span>CUSTOMER DOCUMENTS</span>
              <strong>PROCESSED FOR THE JOB</strong>
            </p>
            <p>
              <span>PACK &amp; EVIDENCE</span>
              <strong>
                RETURNED TO YOUR DESK
                <small>YOUR TEAM KEEPS THE CUSTOMS RECORD</small>
              </strong>
            </p>
            <p>
              <span>TRAINING ON CUSTOMER DATA</span>
              <strong>NONE</strong>
            </p>
            <p>
              <span>SECURITY REVIEW</span>
              <strong>DEPLOYMENT DETAILS PROVIDED</strong>
            </p>
            <p>
              <span>HMRC SUBMISSION</span>
              <strong>YOUR EXISTING SYSTEM</strong>
            </p>
            <p>
              <span>DATA TERMS</span>
              <strong>AGREED BEFORE LIVE DATA</strong>
            </p>
            <p className="ledger-link-row">
              <span>FULL SECURITY NOTES</span>
              <strong>
                <a href={appPath('/security/')}>→ /SECURITY</a>
              </strong>
            </p>
          </div>
        </div>
      </div>
      <div className="schedule-tag schedule-tag-bottom">END OF SCHEDULE — CONTINUE OVERLEAF →</div>
    </section>
  )
}

function DeskMathSection({ source }: { source: string }) {
  const [entries, setEntries] = useState(120)
  const annualSaving = Math.round(entries * 5.5 * 52)

  function applyPreset(volume: number | null) {
    if (!volume) return
    setEntries(volume)
    track('roi_slider_change', { entries: volume, annual_saving: Math.round(volume * 5.5 * 52), preset: true })
    window.setTimeout(() => {
      document.getElementById('cost-outputs')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 40)
  }

  return (
    <section className="box" id="numbers" aria-labelledby="numbers-title">
      <div className="box-inner desk-maths">
        <SectionTitle box="BOX 3" title="One declaration, costed." />
        <div className="cost-docket reveal">
          <span className="docket-clock">09:05</span>
          <span className="docket-scan" aria-hidden="true" />
          <p className="cost-docket-title">ONE DECLARATION, COSTED</p>
          <div className="cost-columns">
            <div>
              <h3>TODAY</h3>
              <p><span>KEYING &amp; ASSEMBLY</span><strong className="docket-minutes" data-text="~46 MIN">~46 MIN</strong></p>
              <p><span>CHASES &amp; REKEYS</span><strong>BUILT IN</strong></p>
              <p><span>LOADED CLERK COST</span><strong>£7.95</strong></p>
              <p className="total-row"><span>TOTAL</span><strong>£7.95</strong></p>
            </div>
            <div>
              <h3>WITH DECLARIX</h3>
              <p><span>CHECK &amp; SUBMIT</span><strong className="docket-minutes" data-text="~9 MIN">~9 MIN</strong></p>
              <p><span>FLAGS &amp; EVIDENCE</span><strong>IN THE PACK</strong></p>
              <p><span>LOADED CLERK COST</span><strong>£2.45</strong></p>
              <p><span>DECLARIX RATE</span><strong><a href="/pricing/">FROM £500 / MONTH</a></strong></p>
              <p className="total-row"><span>TOTAL</span><strong>UNDER TODAY'S — OR THERE'S NO DEAL WORTH DOING.</strong></p>
            </div>
          </div>
        </div>
        <p className="desk-intro">
          This is the worked desk model. Bring your weekly volume, current minutes and loaded clerk
          cost to the call. We replace every assumption with your numbers and show you the margin.
        </p>
        <div className="numbers-grid">
          <div className="calculator-panel">
            <p className="mono-note">HOW MANY DECLARATIONS DOES THE DESK PROCESS?</p>
          <label className="range-label" htmlFor="entries">
            <span>DECLARATIONS PER WEEK</span>
            <strong>{entries}</strong>
          </label>
          <input
            id="entries"
            max="600"
            min="40"
            onChange={(event) => {
              const value = Number(event.currentTarget.value)
              setEntries(value)
              track('roi_slider_change', { entries: value, annual_saving: Math.round(value * 5.5 * 52) })
            }}
            step="5"
            type="range"
            value={entries}
          />
        </div>
        <div className="roi-output" id="cost-outputs" aria-live="polite">
          <article>
            <span>COST PER DECLARATION</span>
            <strong>£7.95 <em>→</em> £2.45</strong>
            <small>LABOUR ONLY · SEE PUBLISHED PACKAGES</small>
          </article>
          <article>
            <span>BOTTOM LINE, PER YEAR</span>
            <strong>£<CountUp value={annualSaving} /></strong>
          </article>
          <article>
            <span>SAME TEAM</span>
            <strong>UP TO 3× MORE DECLARATIONS</strong>
          </article>
        </div>
      </div>
        <p className="mono-note assumption-note">
          WORKED MODEL: £5.50 LABOUR SAVING PER DECLARATION × 52 WEEKS. ILLUSTRATIVE, NOT A QUOTE.
          YOUR NUMBERS REPLACE THESE ON THE CALL. UP TO 3× DEPENDS ON JOB MIX AND REVIEW TIME.
        </p>
        <div className="preset-cards">
          {costPresets.map((preset) => (
            <button
              className="preset-card"
              key={preset.title}
              type="button"
              onClick={() => applyPreset(preset.volume)}
            >
              <span>{preset.title}</span>
              {preset.lines.map((line) => (
                <strong key={line}>{line}</strong>
              ))}
              {preset.close.map((line) => (
                <em key={line}>{line}</em>
              ))}
            </button>
          ))}
        </div>
        <div className="persona-strip">
          <article>
            <span>MD / OWNER</span>
            <p>Margin per entry up. Fixed costs flat. No software replacement on the risk register.</p>
          </article>
          <article>
            <span>OPS MANAGER</span>
            <p>Peaks absorbed without panic hires. Capacity the sales team can quote against.</p>
          </article>
          <article>
            <span>HEAD OF CUSTOMS</span>
            <p>Fewer rekeys, fewer queries, evidence pinned to every field the clerk approves.</p>
          </article>
          <article>
            <span>SENIOR CLERK</span>
            <p>You check, you approve, your name stays on the entry — minus the manual build.</p>
          </article>
        </div>
        <div className="desk-cta">
          <Button href="#book" onClick={() => track('cta_book_click', { source })}>
            Calculate my real ROI
          </Button>
          <p className="mono-note">BRING A REAL WEEK'S VOLUME. LEAVE WITH THE ROI, INTEGRATION ROUTE AND BEST FIRST WORKFLOW.</p>
        </div>
      </div>
    </section>
  )
}

function WorkedMarginSection({ source }: { source: string }) {
  return (
    <section className="box" id="worked-margin" aria-labelledby="worked-margin-title">
      <div className="box-inner">
        <div className="section-title reveal">
          <span data-box-tag="BOX 3B">BOX 3B</span>
          <h2 id="worked-margin-title">Worked margin: one broker desk</h2>
        </div>
        <table className="margin-table">
          <caption className="sr-only">Worked margin for one broker desk</caption>
          <tbody>
            <tr><th scope="row">Declarations per week</th><td>480</td></tr>
            <tr><th scope="row">Cost per declaration today</th><td>£7.95</td></tr>
            <tr><th scope="row">Cost per declaration with Declarix</th><td>£2.45</td></tr>
            <tr><th scope="row">Saved per declaration</th><td>£5.50</td></tr>
            <tr className="total-row"><th scope="row">£5.50 × 480 × 52 weeks</th><td>£137,280 / year</td></tr>
          </tbody>
        </table>
        <div className="desk-cta">
          <Button href="#book" onClick={() => track('cta_book_click', { source })}>
            Put your own numbers in
          </Button>
        </div>
      </div>
    </section>
  )
}

function ProblemSection() {
  return (
    <section className="box" id="problem" aria-labelledby="problem-title">
      <div className="box-inner">
        <div className="section-title reveal">
          <h2 id="problem-title">Your entry fees are flat. Messy client packs are not.</h2>
        </div>
        <p className="standfirst reveal">
          Independent UK customs desks charge £20 to £50 an entry while paying £30,000 to £40,000 a year for experienced clerks who are nearly impossible to hire. Clean single-line imports make healthy margin. Messy multi-document jobs — missing EORIs, separate FOB freight bills, 9 kg packing-list clashes, and vague "parts/spares" descriptions — wipe it out.
        </p>
      </div>
    </section>
  )
}

function AgitateSection() {
  const cards = [
    ['The 2:30pm Chase Trap:', "Broken client emails sit unread in the shared inbox until mid-day. By the time a clerk spots a missing freight bill or origin proof, you miss HMRC's 3pm NCH sea cut-off — pushing the box into another day at the port."],
    ['Silent AI Guessing & Junior Rework:', 'Generic OCR tools guess silently when documents disagree. Under indirect representation, your firm shares joint HMRC C18 liability — so senior declarants end up manually double-checking juniors anyway.'],
    ['"What" Was Filed vs. "Why" It Was Chosen:', 'Sequoia, Descartes, and Multifreight store the XML you submitted, not why your clerk chose that DE 4/9 freight split or overrode a weight clash. With BSI PAS 41201:2026 and HMRC tightening broker oversight, digging through old Outlook threads during an audit is a liability.'],
  ]
  return (
    <section className="box" id="agitate" aria-labelledby="agitate-title">
      <div className="box-inner">
        <div className="section-title reveal">
          <h2 id="agitate-title">Where half your desk's morning disappears before Sequoia even opens</h2>
        </div>
        <div className="credit-cards">
          {cards.map(([title, text]) => (
            <article className="start-card" key={title}>
              <p><strong>{title}</strong></p>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function SolveSection() {
  const steps = [
    ['Silently Monitors Your Shared Inbox (imports@):', 'Connects in 60 seconds via a standard Microsoft 365 or Google Workspace auto-copy rule. No desktop software, no manual per-email forwarding by clerks. Client replies on the same thread attach automatically to the same job.'],
    ['Runs Senior-Level Cross-Checks (Zero Silent Guesses):', 'Reads PDFs, Outlook .msg/.eml threads, and spreadsheets together. Flags missing mandatory docs, EORI gaps (DE 3/16), weight/arithmetic clashes (DE 6/1 vs 6/5), missing FOB/EXW freight (DE 4/9), and origin proof gaps (DE 4/17) — highlighting the exact conflicting line on screen.'],
    ['Drafts the Client Chase Email Instantly:', 'Generates a clear, polite client query draft the minute a messy pack lands, so missing info gets chased at 09:05am instead of 2:30pm.'],
    ['Quick Clerk Approval -> Your CMS + 4-Year HMRC Proof File:', 'Choose single-senior-clerk sign-off for speed or two-person maker-checker for juniors and AEO/PAS 41201 desks. Export offline XSD-validated ASM Sequoia XML or a screen-ordered Keying Sheet for Descartes, BluJay (e2open), Multifreight, or CargoWise — alongside a signed 4-year Evidence Pack PDF.'],
  ]
  return (
    <section className="box" id="solve" aria-labelledby="solve-title">
      <div className="box-inner">
        <div className="section-title reveal">
          <h2 id="solve-title">One monitored inbox in front of your existing filing software</h2>
        </div>
        <p className="standfirst reveal">
          Declarix reads the whole customs job — emails, invoices, scans, packing lists and
          spreadsheets — then builds a CDS-ready entry pack for Sequoia, Descartes or your customer
          integration. Your clerk checks the evidence instead of building the entry field by field.
        </p>
        <ol className="solve-steps">
          {steps.map(([title, text]) => (
            <li className="start-card" key={title}>
              <p><strong>{title}</strong></p>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function FreeToolsSection() {
  const tools = [
    ['3-Min Underwater H1 Margin Stress Test', '/tools/customs-broker-margin-calculator'],
    ['30-Sec UK CDS DE 4/9 (AP/AQ) & 9WKS Worksheet Calculator', '/tools/cds-de-4-9-calculator'],
    ['60-Sec BSI PAS 41201:2026 & 1–10 HMRC Audit Scale', '/tools/pas-41201-readiness-check'],
    ['Free GB EORI Checker', '/tools/uk-eori-checker'],
  ]
  return (
    <section className="box" id="free-tools" aria-labelledby="free-tools-title">
      <div className="box-inner">
        <div className="section-title reveal">
          <h2 id="free-tools-title">Try our free UK customs tools first — zero client files, zero login</h2>
        </div>
        <div className="credit-cards">
          {tools.map(([name, route]) => (
            <article className="start-card pending-owner" data-pending-approval="PE-217" data-pending-route={route} key={name}>
              <span className="pending-tag">ROUTE PENDING</span>
              <p><strong>{name}</strong></p>
            </article>
          ))}
          <article className="start-card">
            <p><strong><a href="/sample/fv-04/">fv-04 synthetic sample walkthrough</a></strong></p>
          </article>
        </div>
      </div>
    </section>
  )
}

function DdShieldLinkSection() {
  return (
    <section className="box" id="dd-shield-link" aria-labelledby="dd-shield-link-title">
      <div className="box-inner">
        <h2 className="sr-only" id="dd-shield-link-title">Declarix D&amp;D Shield for sea freight forwarders</h2>
        <p className="standfirst">
          Move sea containers on your own Master B/Ls? See how Declarix D&D Shield prevents avoidable quay rent and audits Maersk, MSC, and Felixstowe D&D bills from the exact same inbox -&gt; <a href="/dd-shield/">Explore D&D Shield</a> (/dd-shield)
        </p>
      </div>
    </section>
  )
}

function FoundingPilotSection() {
  return (
    <section className="box" id="founding-pilot" aria-labelledby="founding-pilot-title">
      <div className="box-inner">
        <div className="section-title reveal">
          <span data-box-tag="BOX 8B">BOX 8B</span>
          <h2 id="founding-pilot-title">Founding 3 UK Desks Pilot</h2>
        </div>
        <p className="guarantee">
          <strong>Binary Guarantee:</strong> If the economics work, join one of 3 Founding UK Desk
          14-day pilot slots (5 to 25 agreed standard UK import PDF packs): if Declarix does not cut
          total maker+checker clerk handling time by at least 40% OR fails to link every proposed
          value to a highlighted source line and flag cross-document contradictions clearly, you pay
          £0. If it beats both marks, the pilot is capped at £500 total — and 100% credited into
          Month 1 if you continue.
        </p>
        <div className="pending-owner" data-pending-approval="PE-217">
          <span className="pending-tag">PENDING OWNER WORDS</span>
          <p><strong>First 3–5 Founding UK Desks: 14 Days + 25 Free Credits (£0 Cash)</strong> — conditional on running ≥10 real H1 packs, two 10-minute feedback calls, and an honest quote + 2 peer intros if Declarix beats ≥40% clerk prep-time cut with full source-line trace.</p>
        </div>
      </div>
    </section>
  )
}

function TwoTierCtaSection({ source }: { source: string }) {
  return (
    <section className="box" id="two-tier-cta" aria-labelledby="two-tier-title">
      <div className="box-inner">
        <h2 className="sr-only" id="two-tier-title">Two ways to start</h2>
        <p className="two-tier-lead">
          Start with a 20-minute numbers call or send 1 already-cleared, redacted UK import PDF pack
          for a free 48-hour benchmark.
        </p>
        <div className="start-cards">
          <article className="start-card primary-card">
            <span>TIER 1</span>
            <p><strong>Book the 20-minute numbers call</strong></p>
            <Button href="#book" onClick={() => track('cta_book_click', { source })}>
              Book the 20-minute numbers call
            </Button>
          </article>
          <article className="start-card">
            <span>TIER 2</span>
            <span className="pending-owner" data-pending-approval="PE-217"><span className="pending-tag">PENDING OWNER WORDS</span>48-hour redacted pack</span>
            <p>
              <strong>
                Send 1 already-cleared, redacted UK import PDF pack for a free 48-hour benchmark.
              </strong>
            </p>
            <Button
              href="#book"
              tone="secondary"
              onClick={() => track('cta_pack_check_click', { source })}
            >
              Send 1 redacted pack
            </Button>
          </article>
        </div>
      </div>
    </section>
  )
}

function CreditPricingSection() {
  const tiers = [
    { name: 'Founding Desk', price: '£295', credits: '100 credits; extra £2.75', perPack: '£2.95/pack' },
    { name: 'Founding Team', price: '£1,450', credits: '750 credits; extra £1.75', perPack: '£1.93/pack' },
    { name: 'Founding Scale', price: '£2,750', credits: '2,000 credits; extra £1.25', perPack: '£1.38/pack' },
  ]
  return (
    <section className="box" id="credit-pricing" aria-labelledby="credit-pricing-title">
      <div className="box-inner">
        <div className="section-title reveal">
          <span data-box-tag="BOX 8C">BOX 8C</span>
          <h2 id="credit-pricing-title">Credit pricing</h2>
        </div>
        <p className="credit-lead">
          Post-pilot Founding Desk credit plans (upfront monthly billing via written quote).
        </p>
        <div className="credit-cards">
          {tiers.map((t) => (
            <article className="start-card" key={t.name}>
              <span>{t.name.toUpperCase()}</span>
              <strong className="credit-price">{t.price} <small>/ month</small></strong>
              <p className="mono-note">{t.credits}</p>
              <p className="mono-note pending-owner" data-pending-approval="PE-217">
                <span className="pending-tag">PENDING OWNER WORDS</span>
                {t.perPack}
              </p>
            </article>
          ))}
        </div>
        <p className="mono-note">
          One credit covers one standard UK import job up to 15 invoice lines / 25 pages.
        </p>
        <p className="mono-note">Phase 2: 3 free packs every month.</p>
      </div>
    </section>
  )
}

function QuestionsSection() {
  const [open, setOpen] = useState(0)

  return (
    <section className="box" id="questions" aria-labelledby="questions-title">
      <div className="box-inner">
        <SectionTitle box="BOX 7" title="Questions desks ask." />
        <div className="accordion">
          {questions.map((item, index) => (
            <article className="accordion-row" key={item.q}>
              <button
                aria-expanded={open === index}
                onClick={() => setOpen(open === index ? -1 : index)}
                type="button"
              >
                <span>Q</span>
                <strong>{item.q}</strong>
                <em>{open === index ? '×' : '+'}</em>
              </button>
              <div className="accordion-panel" aria-hidden={open !== index}>
                <p>{item.a}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function PilotSection() {
  return (
    <section className="box" id="pilot" aria-labelledby="pilot-title">
      <div className="box-inner two-col">
        <div>
          <SectionTitle box="BOX 8" title="When the numbers work, prove it on one job." />
          <div className="pilot-docket">
            <p>THE PILOT — TERMS OF ENGAGEMENT</p>
            <ol>
              <li>THE CALL .......... MAPS THE ROI, INTEGRATION AND FIRST WORKFLOW</li>
              <li>YOU SEND .......... ONE ANONYMISED, GENUINELY UGLY JOB</li>
              <li>WE RETURN ......... THE CDS-READY PACK, WITHIN ONE WORKING DAY</li>
              <li>YOUR CLERK ....... CHECKS IT SIDE-BY-SIDE AGAINST THE MANUAL RUN</li>
              <li>IF IT FAILS ....... YOU PAY NOTHING</li>
              <li>PILOT RATE ....... £1 PER DECLARATION, CAPPED AT £500</li>
            </ol>
          </div>
        </div>
        <div className="pilot-proof">
          <div className="pilot-stamp-wrap">
            <Stamp ring="FREE IF IT FAILS · CAPPED IF IT WORKS" centre="£0 · £500" />
            <span>SECOND IMPRESSION</span>
          </div>
          {isConfigured(CONFIG.founderPortrait) ? (
            <figure className="pilot-exhibit exhibit-frame">
              <img src={CONFIG.founderPortrait} alt={CONFIG.founderName} loading="lazy" decoding="async" />
              <figcaption>EXHIBIT — THE DESK IT'S BUILT AT</figcaption>
            </figure>
          ) : null}
          <p>
            Declarix is built in the UK by a team of PhD engineers focused on document-reading
            systems for regulated industries. We'd rather prove it on your paperwork than pitch it
            on ours.
          </p>
          <p className="mono-note">
            {isConfigured(CONFIG.companyNo)
              ? `${CONFIG.companyLegal} · CO. ${CONFIG.companyNo} · ENGLAND & WALES`
              : `DECLARIX · BUILT IN ${CONFIG.companyLocation.toUpperCase()}`}
          </p>
        </div>
      </div>
    </section>
  )
}

// v4.0 — the Zoho diary is a third-party iframe that can't inherit our ink/paper
// system, so it stays hidden until the visitor commits to booking: the panel reads
// on-brand by default and the live calendar mounts inline on click (no new tab).
function ZohoBookingEmbed({ source }: { source: string }) {
  const configured =
    isConfigured(CONFIG.zohoBookingUrl) && isConfigured(CONFIG.zohoBookingScriptUrl)
  const [revealed, setRevealed] = useState(false)
  const [status, setStatus] = useState<BookingStatus>(configured ? 'loading' : 'missing')

  useEffect(() => {
    if (!revealed || !configured) return

    const scriptId = 'zoho-bookings-embed-script'
    let cancelled = false

    const mountEmbed = () => {
      if (cancelled) return
      const parent = document.querySelector('#inline-container')
      if (!parent || !window.Bookings?.inlineEmbed) {
        setStatus('error')
        return
      }
      parent.innerHTML = ''
      window.Bookings.inlineEmbed({
        url: CONFIG.zohoBookingUrl,
        parent: '#inline-container',
        height: CONFIG.bookingEmbedHeight,
      })
      setStatus('ready')
      track('booking_frame_load', { provider: 'zoho', source })
      window.setTimeout(
        () => document.querySelector('#inline-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
        120,
      )
    }

    if (window.Bookings?.inlineEmbed) {
      mountEmbed()
      return
    }

    let script = document.getElementById(scriptId) as HTMLScriptElement | null
    const onError = () => {
      if (!cancelled) setStatus('error')
    }

    if (!script) {
      script = document.createElement('script')
      script.id = scriptId
      script.async = true
      script.src = CONFIG.zohoBookingScriptUrl
      document.head.append(script)
    }

    script.addEventListener('load', mountEmbed)
    script.addEventListener('error', onError)

    return () => {
      cancelled = true
      script?.removeEventListener('load', mountEmbed)
      script?.removeEventListener('error', onError)
    }
  }, [revealed, configured, source])

  if (!configured) {
    // no live diary configured — the public booking page is still one click away
    return (
      <div className="cal-reveal">
        <Button
          href="https://declarixlimited.zohobookings.eu/#/declarixlimited"
          onClick={() => track('cta_book_click', { source, mode: 'external' })}
        >
          See available times
        </Button>
        <p className="mono-note">OPENS THE DECLARIX DIARY.</p>
      </div>
    )
  }

  if (!revealed) {
    return (
      <div className="cal-reveal">
        <Stamp className="booking-stamp-crop" ring="DECLARIX · WORKFLOW REVIEW · 20 MIN" centre="BOOK · A CALL" />
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => {
            setRevealed(true)
            track('booking_reveal', { source })
          }}
        >
          See available times
        </button>
        <p className="mono-note">PICK A SLOT INLINE — NO NEW TAB, NO LOGIN.</p>
      </div>
    )
  }

  return (
    <div className="cal-inline-widget zoho-booking-widget">
      {status !== 'ready' ? (
        <div className="cal-status">
          <span>{status === 'error' ? 'BOOKING WIDGET COULD NOT LOAD' : 'LOADING THE DIARY...'}</span>
          {status === 'error' ? <p>Email {CONFIG.packEmail} with two times that suit.</p> : null}
        </div>
      ) : null}
      <div id="inline-container" className="zoho-inline-container" />
    </div>
  )
}

function BookSection({
  mailto,
  source,
}: {
  mailto: string
  source: string
}) {
  return (
    <section className="box book-box" id="book" aria-labelledby="book-title">
      <div className="box-inner">
        <SectionTitle box="BOX 9" title="20 minutes. Three answers. No pitch deck required." />
        <div className="start-cards">
          <article className="start-card">
            <span>BRING FOUR NUMBERS</span>
            <p>
              Weekly declarations. Minutes per declaration today. Loaded clerk cost. The system
              your team files through. If you only know two of them, bring those — we can still build
              a useful range.
            </p>
            <div className="card-actions">
              <Button href={mailto} tone="secondary" onClick={() => track('cta_numbers_mailto', { source })}>
                Send the numbers by email
              </Button>
            </div>
            <p className="mono-note">
              NO DOCUMENTS NEEDED. NO SOFTWARE DEMO. START WITH THE COMMERCIAL DECISION.
            </p>
          </article>
          <article className="start-card primary-card">
            <span>LEAVE WITH THREE ANSWERS</span>
            <p>
              Your estimated annual ROI. The Sequoia, Descartes or customer-integration route. The
              first declaration workflow most likely to pay for itself. If the maths does not work,
              we will tell you on the call.
            </p>
            <ZohoBookingEmbed source={source} />
            <a className="text-link" href={`mailto:${CONFIG.packEmail}`}>
              Calendar tools not your thing? Email {CONFIG.packEmail} with two times that suit. →
            </a>
          </article>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <p>DECLARIX · FORM DCLRX-H1 · ISSUE 4.2 · UP TO 3× MORE DECLARATIONS PER CLERK · ZOHO LOADS AFTER VISITOR ACTION.</p>
      <nav>
        <a href={appPath('/privacy/')}>PRIVACY</a>
        <a href={appPath('/security/')}>SECURITY</a>
        <a href={appPath('/supported-scope/')}>SUPPORTED SCOPE</a>
        <a href={appPath('/pricing/')}>PRICING</a>
        <a href={appPath('/pricing-policy/')}>PRICING POLICY</a>
        <a href={appPath('/how-it-works/')}>HOW IT WORKS</a>
        <a href={appPath('/tools/customs-document-pack-check/')}>FREE PACK CHECK</a>
        <a href={appPath('/customs-declaration-software/')}>CUSTOMS SOFTWARE</a>
        <a href={appPath('/customs-clearance-software/')}>CLEARANCE SOFTWARE</a>
        <a href={appPath('/customs-intermediary-registration-2026/')}>REGISTRATION 2026</a>
        <a href={appPath('/pilot/')}>PILOT</a>
        <a href={appPath('/about/')}>ABOUT</a>
        <a href={appPath('/terms/')}>TERMS</a>
        <a href={appPath('/editorial-policy/')}>SOURCES &amp; CORRECTIONS</a>
        {isConfigured(CONFIG.linkedin) ? <a href={CONFIG.linkedin}>LINKEDIN</a> : null}
      </nav>
      <div>
        <em>I declare the particulars given on this page to be true and complete.</em>
        <Signature />
        <span>DECLARIX, JULY 2026</span>
      </div>
    </footer>
  )
}

function MobileCta({ source }: { source: string }) {
  const [visible, setVisible] = useState(false)
  const [hiddenForBook, setHiddenForBook] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      setVisible(scrollable > 0 && window.scrollY / scrollable > 0.4)
      const book = document.getElementById('book')
      if (book) {
        const rect = book.getBoundingClientRect()
        setHiddenForBook(rect.top < window.innerHeight && rect.bottom > 0)
      }
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className={`mobile-cta ${visible && !hiddenForBook ? 'is-visible' : ''}`}>
      <Button href="#book" onClick={() => track('cta_book_click', { source })}>
        Book the 20-minute call
      </Button>
    </div>
  )
}

function PrivacyPage() {
  useEffect(() => {
    document.title = 'Privacy — Declarix'
  }, [])
  return (
    <div className="document-frame privacy-page">
      <PaperGrain />
      <Header source="direct" setSource={() => undefined} />
      <main className="box">
        <div className="box-inner">
          <SectionTitle box="PRIVACY" title="Know what happens before you send data." />
          <p>
            This public site does not accept document uploads. Do not attach live customer documents
            to an initial email. Before a pilot, Declarix agrees the transfer channel, data purpose,
            access, vendors, locations, retention classes, deletion behavior, and incident contacts.
          </p>
          <p>
            Declarix uses PostHog, hosted in the EU, to count page views and button clicks on this
            site. Declarix does not use marketing cookies. Zoho Bookings loads only after a visitor
            asks to view the diary and then handles the booking information entered there.
          </p>
          <p>
            Customs records and short-lived operational artefacts may have different obligations.
            The deployment schedule controls the pilot. For privacy requests, contact {CONFIG.packEmail}.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}

// v2.5 B1.8 — the page an ops manager forwards to IT. Small, real, token-gated truths only.
function SecurityPage() {
  useEffect(() => {
    document.title = 'Security — Declarix'
  }, [])
  return (
    <div className="document-frame privacy-page">
      <PaperGrain />
      <Header source="direct" setSource={() => undefined} />
      <main className="box">
        <div className="box-inner">
          <SectionTitle box="SECURITY" title="Your customer data is not the product." />
          <p>
            Declarix reads customer documents and returns a CDS-ready entry pack with the evidence
            attached. Customer data is never used to train models. Before live data moves, your team
            receives the deployment details it needs for security and data review.
          </p>
          <div className="security-ledger">
            <p>
              <span>DOCUMENT TRANSFER</span>
              <strong>APPROVED CHANNEL BEFORE PILOT</strong>
            </p>
            <p>
              <span>RETENTION AND DELETION</span>
              <strong>DEFINED BY DATA CLASS AND LEGAL BASIS</strong>
            </p>
            <p>
              <span>DATA USE TERMS</span>
              <strong>CONFIRMED IN WRITING</strong>
            </p>
            <p>
              <span>ACCESS TO HMRC</span>
              <strong>NONE — WE NEVER SUBMIT</strong>
            </p>
            <p>
              <span>VENDORS AND LOCATIONS</span>
              <strong>CURRENT DEPLOYMENT INVENTORY BEFORE PILOT</strong>
            </p>
          </div>
          <p>
            For the deployment packet, data-processing terms, vendor inventory, locations,
            retention rules, or security questionnaire, contact {CONFIG.packEmail}.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}

// v3.0 §3 — anchor scrolls take 900ms on the --ease-inout curve; nothing snaps
function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

function HomePage() {
  const [source, setSource] = useState(() => getStoredSource())
  const mailto = useMemo(() => buildMailto(source), [source])

  useEffect(() => {
    initAnalytics()
    gsap.registerPlugin(ScrollTrigger, Flip, TextPlugin, SplitText)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = window.matchMedia('(pointer: coarse)').matches
    const wide = window.matchMedia('(min-width: 981px)').matches
    let sceneComplete = false
    let cancelled = false
    let lenis: Lenis | null = null

    const ctx = gsap.context(() => {
      // v3.0 §3 — page-load choreography: one orchestration, 900ms total, runs once.
      // Frame draws -> header cells rise -> H1 line-masks -> kicker/body/CTAs.
      const heroReveals = gsap.utils.toArray<HTMLElement>('.hero-copy .reveal')
      if (!reduceMotion) {
        document.body.classList.add('js-choreo')
        const load = gsap.timeline({ defaults: { ease: 'power3.out' } })
        load
          .fromTo('.fd-top, .fd-bottom', { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: 'power2.inOut' }, 0)
          .fromTo('.fd-left, .fd-right', { scaleY: 0 }, { scaleY: 1, duration: 0.3, ease: 'power2.inOut' }, 0)
          .fromTo(
            '.site-header > *',
            { y: 10, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.3, stagger: 0.06 },
            0.15,
          )
          .fromTo('.hero-line > span', { yPercent: 110 }, { yPercent: 0, duration: 0.45 }, 0.35)
          .fromTo(
            heroReveals,
            { autoAlpha: 0, y: 14 },
            { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06 },
            0.5,
          )
      } else {
        gsap.set('.hero-line > span', { yPercent: 0 })
        gsap.set('.hero-copy .reveal', { autoAlpha: 1 })
      }

      gsap.utils.toArray<HTMLElement>('.reveal').forEach((element) => {
        if (heroReveals.includes(element)) return
        gsap.fromTo(
          element,
          { autoAlpha: 0, y: reduceMotion ? 0 : 24 },
          {
            autoAlpha: 1,
            y: 0,
            duration: reduceMotion ? 0.2 : 0.45,
            ease: 'power3.out',
            scrollTrigger: { trigger: element, start: 'top 78%', once: true },
          },
        )
      })

      gsap.utils.toArray<HTMLElement>('.box').forEach((box) => {
        if (reduceMotion) {
          box.style.setProperty('--rule-scale', '1')
          return
        }
        gsap.fromTo(
          box,
          { '--rule-scale': 0 },
          {
            '--rule-scale': 1,
            duration: 0.45,
            ease: 'power3.out',
            scrollTrigger: { trigger: box, start: 'top 85%', once: true },
          },
        )
      })

      gsap.utils.toArray<HTMLElement>('[data-box-tag]').forEach((tag) => {
        const text = tag.dataset.boxTag || tag.textContent || ''
        if (reduceMotion) {
          tag.textContent = text
          return
        }
        gsap.fromTo(
          tag,
          { text: '' },
          {
            text,
            duration: Math.max(text.length / 24, 0.18),
            ease: 'none',
            scrollTrigger: { trigger: tag, start: 'top 88%', once: true },
          },
        )
      })

      ScrollTrigger.create({
        start: 80,
        onEnter: () => document.body.classList.add('is-scrolled'),
        onLeaveBack: () => document.body.classList.remove('is-scrolled'),
      })

      if (!reduceMotion) {
        gsap.utils.toArray<HTMLElement>('.docket-minutes').forEach((element, index) => {
          gsap.fromTo(
            element,
            { text: '' },
            {
              text: element.dataset.text || element.textContent || '',
              duration: 0.45,
              delay: index * 0.12,
              ease: 'none',
              scrollTrigger: { trigger: '.cost-docket', start: 'top 72%', once: true },
            },
          )
        })
        gsap.fromTo(
          '.docket-scan',
          { xPercent: -115, autoAlpha: 0 },
          {
            xPercent: 115,
            autoAlpha: 1,
            duration: 0.42,
            ease: 'none',
            scrollTrigger: { trigger: '.cost-docket', start: 'top 72%', once: true },
          },
        )
        gsap.fromTo(
          '.flow-pack-token',
          { x: 0, autoAlpha: 0 },
          {
            x: () => {
              const strip = document.querySelector<HTMLElement>('.flow-strip')
              return strip ? strip.clientWidth * 0.62 : 0
            },
            autoAlpha: 1,
            ease: 'none',
            scrollTrigger: { trigger: '.flow-strip', start: 'top 78%', end: 'top 30%', scrub: 0.55 },
          },
        )
        gsap.to('.flow-node:nth-child(5)', {
          borderWidth: 2,
          // the node only declares border-right; widening all edges must not
          // surface the preflight-gray default on the other three
          borderColor: '#16313d',
          scrollTrigger: { trigger: '.flow-strip', start: 'top 42%', once: true },
        })
        gsap.fromTo(
          '.dark-box',
          { clipPath: 'inset(0 0 100% 0)' },
          {
            clipPath: 'inset(0 0 0% 0)',
            ease: 'none',
            scrollTrigger: { trigger: '.dark-box', start: 'top 86%', end: 'top 46%', scrub: 0.55 },
          },
        )
        gsap.fromTo(
          '.shred-ghost',
          { autoAlpha: 0 },
          {
            autoAlpha: 0.55,
            duration: 0.16,
            stagger: 0.06,
            yoyo: true,
            repeat: 1,
            scrollTrigger: { trigger: '.shred-stage', start: 'top 70%', once: true },
          },
        )
      }

      if (!reduceMotion && !touch) {
        // v3.0 §3 — Lenis lerp 0.08 on desktop. Loaded as its own async chunk so
        // the touch / reduced-motion / Save-Data paths never fetch it; until it
        // resolves, anchor rides fall back to native smooth scroll (see below).
        void import('lenis').then(({ default: Lenis }) => {
          if (cancelled) return
          lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 1 })
          lenis.on('scroll', ScrollTrigger.update)
          const tick = (time: number) => lenis!.raf(time * 1000)
          gsap.ticker.add(tick)
          gsap.ticker.lagSmoothing(0)
          window.addEventListener('beforeunload', () => lenis!.destroy(), { once: true })
        })
      }

      if (!reduceMotion && wide) {
        gsap.set(
          '.entry-grid, .flight-chip, .flag-cards article, .evidence-copy, .handover-card, .handover-caption, .stamp-animated',
          {
            autoAlpha: 0,
          },
        )
        gsap.set('.live-grid-card .entry-grid', { autoAlpha: 1 })
        gsap.set('.stamp-animated', { scale: 1.6, rotate: -8 })
        gsap.set('.source-ghost', { autoAlpha: 0 })
        gsap.set('.paper-doc', { opacity: 0.88 })
        gsap.set('.paper-doc-5', { opacity: 1 })

        gsap.to('.peek-doc', {
          y: 64,
          rotate: 0,
          autoAlpha: 0,
          ease: 'none',
          scrollTrigger: { trigger: '.assembly-pin', start: 'top bottom', end: 'top top', scrub: 0.55 },
        })

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: '.assembly-pin',
            start: 'top top',
            end: '+=420%',
            pin: true,
            scrub: 0.55,
            onEnter: () => gsap.set('.assembly-stage', { willChange: 'transform' }),
            onLeave: () => gsap.set('.assembly-stage', { willChange: 'auto' }),
            onUpdate: (self) => {
              if (self.progress >= 0.99 && !sceneComplete) {
                sceneComplete = true
                track('scene_complete', { source })
              }
            },
          },
        })

        timeline
          .to('.docs-stage', { rotate: -1, x: -10, duration: 0.12 }, 0)
          .to('.caption-one', { text: '08:52 — THE JOB LANDS.', duration: 0.05 }, 0)
          .from('.paper-doc', { y: -18, rotate: 0, autoAlpha: 0, duration: 0.08, stagger: 0.008 }, 0.02)
          .to('.caption-two', { autoAlpha: 1, duration: 0.05 }, 0.06)
          .to('.caption-three', { autoAlpha: 1, duration: 0.05 }, 0.11)
          .to('.caption-four', { autoAlpha: 1, duration: 0.05 }, 0.16)
          .to('.entry-grid', { autoAlpha: 1, duration: 0.08 }, 0.18)
          .to('.scan-band', { yPercent: 560, duration: 0.31, ease: 'none' }, 0.16)
          .to('.paper-doc-5', { y: 4, opacity: 0.88, duration: 0.07, ease: 'power3.out' }, 0.22)
          .to('.paper-doc-1', { opacity: 1, duration: 0.025 }, 0.2)
          .to('.paper-doc-1', { y: 4, opacity: 0.88, duration: 0.07, ease: 'power3.out' }, 0.29)
          .to('.paper-doc-2', { opacity: 1, duration: 0.025 }, 0.27)
          .to('.paper-doc-2', { y: 4, opacity: 0.88, duration: 0.07, ease: 'power3.out' }, 0.36)
          .to('.paper-doc-3', { opacity: 1, duration: 0.025 }, 0.34)
          .to('.paper-doc-3', { y: 4, opacity: 0.88, duration: 0.07, ease: 'power3.out' }, 0.43)
          .to('.paper-doc-4', { opacity: 1, duration: 0.025 }, 0.41)
          .to('.paper-doc-4', { y: 4, opacity: 0.88, duration: 0.07, ease: 'power3.out' }, 0.49)
          .to('.pack-clock', { text: '08:53', duration: 0.02 }, 0.28)
          .to('.pack-clock', { text: '08:54', duration: 0.02 }, 0.42)
          .to('.pack-clock', { text: '08:55', duration: 0.02 }, 0.58)
          .to('.pack-clock', { text: '08:56', duration: 0.02 }, 0.74)
          .to('.pack-clock', { text: '09:05', duration: 0.02 }, 0.88)
          .to('.source-ghost', { autoAlpha: 1, duration: 0.04, stagger: 0.025 }, 0.28)

        // v2.5 B4.2 — one thing moves at a time: strictly sequential flights,
        // the next launches only when the previous has landed.
        flights.forEach((_, index) => {
          const slot = 0.2 + index * 0.042
          timeline
            .to(`.flight-${index}`, { autoAlpha: 1, x: 32 + index * 2, y: 16 + index * 3, duration: 0.034, ease: 'power3.out' }, slot)
            .to(`.tether-${index}`, { strokeDashoffset: 0, duration: 0.03 }, slot + 0.006)
            .to(`.entry-grid-row:nth-child(${index + 1})`, { borderBottomColor: 'rgb(22 49 61 / 1)', duration: 0.008, yoyo: true, repeat: 1 }, slot + 0.036)
        })

        timeline
          .to('.flag-cards article', { autoAlpha: 1, x: 0, duration: 0.08, stagger: 0.04 }, 0.56)
          .to('.evidence-copy', { autoAlpha: 1, y: -10, duration: 0.1 }, 0.66)
          .to('.ghost-2', { borderColor: 'var(--cleared)', borderStyle: 'solid', duration: 0.04 }, 0.66)
          .to('.entry-grid-row:nth-child(3), .entry-grid-row:nth-child(4)', { scale: 1.015, duration: 0.08 }, 0.7)
          .to('.handover-card', { autoAlpha: 1, x: 0, duration: 0.08 }, 0.82)
          .to('.entry-grid', { scale: 0.9, x: 16, duration: 0.1 }, 0.82)
          .to('.handover-caption', { autoAlpha: 1, y: 0, duration: 0.08 }, 0.88)
          .to('.stamp-animated', { autoAlpha: 0.92, scale: 1, rotate: -3, duration: 0.035, ease: 'back.out(3)' }, 0.965)
          .to('.handover-card', { y: 3, duration: 0.02, yoyo: true, repeat: 1 }, 0.97)
      }

      gsap.fromTo(
        '.shred-doc i',
        { y: 0, autoAlpha: 1 },
        {
          y: reduceMotion ? 0 : 30,
          autoAlpha: reduceMotion ? 0.15 : 0,
          duration: reduceMotion ? 0.01 : 0.45,
          stagger: 0.04,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.shred-stage', start: 'top 65%', once: true },
        },
      )

      gsap.fromTo(
        '.signature path',
        { strokeDasharray: 380, strokeDashoffset: 380 },
        {
          strokeDashoffset: 0,
          duration: reduceMotion ? 0.2 : 0.6,
          // the footer is the page's last inch: fire as soon as the signature enters the viewport
          scrollTrigger: { trigger: '.signature', start: 'top bottom-=32', once: true },
        },
      )
    })

    // v3.0 §3 — every anchor ride takes 900ms on --ease-inout, through Lenis when it runs
    const scrollToTarget = (target: HTMLElement) => {
      if (reduceMotion) {
        target.scrollIntoView({ behavior: 'auto', block: 'start' })
        return
      }
      if (lenis) {
        lenis.scrollTo(target, { offset: -120, duration: 0.9, easing: easeInOutCubic })
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }

    const onAnchorClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="#"]')
      if (!anchor) return
      const hash = anchor.hash
      if (!hash || (anchor.pathname !== window.location.pathname && anchor.pathname !== '')) return
      const target = document.querySelector<HTMLElement>(hash)
      if (!target) return
      event.preventDefault()
      history.pushState(null, '', hash)
      scrollToTarget(target)
    }
    document.addEventListener('click', onAnchorClick)

    // A cold deep link (e.g. shared #book) must survive the world mounting its
    // pins AFTER the async frame manifest loads — that grows the page ~6000px and
    // moves every target below the world. Re-align as layout settles and on each
    // ScrollTrigger refresh, but never fight a user who has already scrolled.
    let userScrolled = false
    const markScrolled = () => {
      userScrolled = true
    }
    window.addEventListener('wheel', markScrolled, { passive: true })
    window.addEventListener('touchstart', markScrolled, { passive: true })
    window.addEventListener('keydown', markScrolled)

    const scrollToHash = () => {
      if (!window.location.hash || userScrolled) return
      // tolerate '#book?src=x' — anything after ? is not part of the anchor
      const hash = window.location.hash.split('?')[0]
      if (hash.length < 2) return
      const target = document.querySelector<HTMLElement>(hash)
      if (target) scrollToTarget(target)
    }
    const hashTimers = [60, 500, 1200, 2200, 3400, 5000].map((delay) =>
      window.setTimeout(scrollToHash, delay),
    )
    ScrollTrigger.addEventListener('refresh', scrollToHash)
    const onHashChange = () => {
      userScrolled = false
      scrollToHash()
    }
    window.addEventListener('hashchange', onHashChange)

    return () => {
      cancelled = true
      document.removeEventListener('click', onAnchorClick)
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('wheel', markScrolled)
      window.removeEventListener('touchstart', markScrolled)
      window.removeEventListener('keydown', markScrolled)
      ScrollTrigger.removeEventListener('refresh', scrollToHash)
      hashTimers.forEach((timer) => window.clearTimeout(timer))
      ctx.revert()
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill())
    }
  }, [source])

  return (
    <div className="document-frame">
      {/* v3.0 §3 — the frame draws itself first: four edges, scaleX/Y from centre, 300ms */}
      <div className="frame-draw" aria-hidden="true">
        <i className="fd-top" />
        <i className="fd-bottom" />
        <i className="fd-left" />
        <i className="fd-right" />
      </div>
      <PaperGrain />
      <Header source={source} setSource={setSource} />
      <main>
        <Hero source={source} />
        <ProblemSection />
        <AgitateSection />
        <SolveSection />
        <PaperWorld source={source} />
        <AssemblyScene source={source} />
        <DeskMathSection source={source} />
        <WorkedMarginSection source={source} />
        <FreeToolsSection />
        <DdShieldLinkSection />
        <AnyFile source={source} />
        <SystemSection />
        <SecuritySection />
        <TestimonialStrip />
        <QuestionsSection />
        <ProvenanceStrip />
        <PilotSection />
        <FoundingPilotSection />
        <TwoTierCtaSection source={source} />
        <CreditPricingSection />
        <BookSection mailto={mailto} source={source} />
      </main>
      <Footer />
      <MobileCta source={source} />
    </div>
  )
}

function App() {
  const path = window.location.pathname
  if (path.endsWith('/privacy') || path.endsWith('/privacy/')) return <PrivacyPage />
  if (path.endsWith('/security') || path.endsWith('/security/')) return <SecurityPage />
  return <HomePage />
}

export default App
