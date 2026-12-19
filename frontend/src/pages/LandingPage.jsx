import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import SymbolIcon from '../components/Icon.jsx'
import LogoMark from '../components/LogoMark.jsx'
import { useLandingMotion } from '../hooks/useLandingMotion.js'
import { getSession } from '../services/authService.js'
import './LandingPage.css'

// The shared Material Symbols icon at the landing page's sizes (see .lp-icon).
function Icon({ name }) {
  return <SymbolIcon name={name} className="lp-icon" />
}

function statusClass(status) {
  return `lp-status-${status.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
}

// Status shown as a small colored dot with dark text, so color stays a small accent.
function StatusBadge({ status }) {
  return (
    <span className={`lp-status ${statusClass(status)}`}>
      <span className="lp-status-dot" aria-hidden="true" />
      {status}
    </span>
  )
}

const STAGES = ['Applied', 'Phone call', 'Interview', 'Final interview', 'Offer']

// One application followed through every stage in the pinned "pipeline" section.
const pipeline = [
  {
    stage: 'Applied',
    title: 'Log it the moment you apply',
    text: 'Company, role, job link, and the resume you sent: saved in seconds.',
    date: 'Online assessment',
    when: 'Fri, Oct 9 · Due end of day',
    badge: { text: 'In 3 days', tone: 'soon' },
  },
  {
    stage: 'Phone call',
    title: 'Never miss the first call',
    text: 'Add the recruiter screen as a key date and see it counting down.',
    date: 'Recruiter screen',
    when: 'Tue, Oct 20 · 2:30 PM',
    badge: { text: 'Tomorrow', tone: 'soon' },
  },
  {
    stage: 'Interview',
    title: 'Walk in prepared',
    text: 'Keep interview notes next to the application they belong to.',
    date: 'Technical interview',
    when: 'Thu, Nov 5 · 11:00 AM',
    badge: { text: 'In 6 days', tone: 'later' },
  },
  {
    stage: 'Final interview',
    title: 'Know exactly where you stand',
    text: 'Every stage you have passed stays visible, so the next step is obvious.',
    date: 'Final round',
    when: 'Mon, Nov 23 · 1:00 PM',
    badge: { text: 'Today', tone: 'today' },
  },
  {
    stage: 'Offer',
    title: 'Decide with the dates in view',
    text: 'Track the offer deadline so you can respond on your own schedule.',
    date: 'Offer deadline',
    when: 'Tue, Dec 15 · Due end of day',
    badge: { text: 'In 2 weeks', tone: 'later' },
  },
]

const steps = [
  { title: 'Create an account', text: 'Sign up with your email and a password. It’s free.' },
  { title: 'Add your applications', text: 'Company, role, status, job link, and the resume you used.' },
  { title: 'Take the next step', text: 'Key dates count down, reminders nudge you, progress adds up.' },
]

// Sample rows for the decorative dashboard preview in the hero.
const previewRows = [
  { company: 'Google', position: 'SWE Intern', status: 'Final interview' },
  { company: 'Microsoft', position: 'SWE Intern', status: 'Applied' },
  { company: 'Capital One', position: 'Technology Intern', status: 'Offer' },
  { company: 'Amazon', position: 'SDE Intern', status: 'Phone call' },
  { company: 'Meta', position: 'Software Engineer Intern', status: 'Rejected' },
]

const progressBars = [
  { stage: 'Applied', count: 24 },
  { stage: 'Phone call', count: 11 },
  { stage: 'Interview', count: 6 },
  { stage: 'Final interview', count: 3 },
  { stage: 'Offer', count: 1 },
]

const currentYear = new Date().getFullYear()

// Five dots joined by a line, filled up to the current stage (like StepTrack in the app).
function MiniTrack({ reached }) {
  return (
    <span className="lp-track" aria-hidden="true">
      {STAGES.map((stage, index) => (
        <span key={stage} className={`lp-track-dot${index <= reached ? ' is-on' : ''}`} />
      ))}
    </span>
  )
}

// Public home page: what Next Step does and how to start.
function LandingPage() {
  const [loggedIn, setLoggedIn] = useState(false)
  const rootRef = useRef(null)
  const smoother = useLandingMotion(rootRef)

  useEffect(() => {
    getSession().then(({ data }) => setLoggedIn(Boolean(data.session)))
  }, [])

  const ctaTarget = loggedIn ? '/overview' : '/login'
  const ctaState = loggedIn ? undefined : { mode: 'signup' }
  const ctaLabel = loggedIn ? 'Go to my applications' : 'Get started free'

  // Section links scroll through the smoother when it's running, so the jump stays smooth.
  const goTo = (event) => {
    const id = event.currentTarget.getAttribute('href')
    const target = document.querySelector(id)
    if (!target) return
    event.preventDefault()
    if (smoother.current) smoother.current.scrollTo(target, true, 'top 72px')
    else target.scrollIntoView()
  }

  return (
    <div className="lp" ref={rootRef}>
      <header className="lp-header">
        <div className="lp-header-inner">
          <Link to="/" className="lp-brand">
            <span className="lp-brand-mark" aria-hidden="true">
              <LogoMark />
            </span>
            Next Step
          </Link>
          <nav className="lp-nav" aria-label="Page sections">
            <a href="#pipeline" onClick={goTo}>
              How it works
            </a>
            <a href="#features" onClick={goTo}>
              Features
            </a>
          </nav>
          <nav className="lp-header-actions" aria-label="Account">
            {loggedIn ? (
              <Link to="/overview" className="lp-btn lp-btn-primary">
                My dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="lp-btn lp-btn-ghost">
                  Log in
                </Link>
                <Link to="/login" state={{ mode: 'signup' }} className="lp-btn lp-btn-primary">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <div id="smooth-wrapper" className="lp-smooth-wrapper">
        <div id="smooth-content">
          <main>
            {/* ---------- Hero ---------- */}
            <section className="lp-hero">
              <div className="lp-hero-grid" aria-hidden="true" />
              <div className="lp-container lp-hero-copy">
                <p className="lp-eyebrow lp-hero-eyebrow">
                  <span className="lp-eyebrow-dot" aria-hidden="true" />
                  Internship application tracker
                </p>
                <h1 className="lp-hero-title">
                  <span className="lp-line">Every application.</span>
                  <span className="lp-line">
                    One <span className="lp-accent">next step.</span>
                  </span>
                </h1>
                <p className="lp-hero-text">
                  Track your applications, key dates, and interview notes in one private place, from the
                  day you apply to the day you sign.
                </p>
                <div className="lp-hero-actions">
                  <Link to={ctaTarget} state={ctaState} className="lp-btn lp-btn-primary lp-btn-lg lp-magnetic">
                    {ctaLabel} <Icon name="arrow_forward" />
                  </Link>
                  <a href="#pipeline" onClick={goTo} className="lp-btn lp-btn-ghost lp-btn-lg">
                    See how it works
                  </a>
                </div>
              </div>

              <div className="lp-stage">
                <div className="lp-preview" aria-hidden="true">
                  <div className="lp-preview-bar">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="lp-preview-body">
                    <div className="lp-preview-list">
                      <p className="lp-preview-heading">My Applications</p>
                      {previewRows.map((row, index) => (
                        <div
                          key={row.company}
                          className={`lp-preview-row${index === 0 ? ' lp-preview-row-active' : ''}`}
                        >
                          <span className="lp-preview-logo">{row.company[0]}</span>
                          <span className="lp-preview-text">
                            <strong>{row.company}</strong>
                            <small>{row.position}</small>
                          </span>
                          <StatusBadge status={row.status} />
                        </div>
                      ))}
                    </div>

                    <div className="lp-preview-detail">
                      <p className="lp-preview-detail-title">Google</p>
                      <p className="lp-preview-detail-sub">SWE Intern</p>
                      <MiniTrack reached={3} />
                      <dl className="lp-preview-fields">
                        <div>
                          <dt>Status</dt>
                          <dd>
                            <StatusBadge status="Final interview" />
                          </dd>
                        </div>
                        <div>
                          <dt>Next up</dt>
                          <dd>Final round · Nov 23</dd>
                        </div>
                        <div>
                          <dt>Job link</dt>
                          <dd className="lp-preview-link">
                            <Icon name="link" /> careers.google.com
                          </dd>
                        </div>
                        <div>
                          <dt>Resume</dt>
                          <dd>Resume v3</dd>
                        </div>
                        <div className="lp-preview-notes">
                          <dt>Notes</dt>
                          <dd>Technical interview Nov 5. Review graphs and system design.</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>

                {/* Floating chips drift at their own speed as the page scrolls. */}
                <div className="lp-chip lp-chip-a" data-speed="1.15" aria-hidden="true">
                  <span className="lp-countdown is-soon">Tomorrow</span>
                  Recruiter screen
                </div>
                <div className="lp-chip lp-chip-b" data-speed="0.85" aria-hidden="true">
                  <StatusBadge status="Offer" />
                  Capital One
                </div>
                <div className="lp-chip lp-chip-c" data-speed="1.25" aria-hidden="true">
                  <Icon name="description" />
                  Resume v3 attached
                </div>
              </div>
            </section>

            {/* ---------- Stage marquee ---------- */}
            <div className="lp-marquee" aria-hidden="true">
              <div className="lp-marquee-track">
                {[0, 1].map((copy) => (
                  <div className="lp-marquee-group" key={copy}>
                    {[...STAGES, ...STAGES].map((stage, index) => (
                      <span className="lp-marquee-item" key={`${stage}-${index}`}>
                        <span className={`lp-marquee-dot ${statusClass(stage)}`} />
                        {stage}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* ---------- Statement (words light up on scroll) ---------- */}
            <section className="lp-statement" aria-label="Why Next Step">
              <div className="lp-container">
                <p className="lp-eyebrow">The problem</p>
                <p className="lp-statement-text">
                  Dozens of applications. Portals, inboxes, spreadsheets, and sticky notes. Assessments due
                  Friday, an interview on Tuesday, and a resume you can’t remember sending.{' '}
                  <span className="lp-accent">Next Step keeps it all in one place.</span>
                </p>
              </div>
            </section>

            {/* ---------- Pipeline (pinned on desktop) ---------- */}
            <section id="pipeline" className="lp-pipeline" aria-labelledby="pipeline-heading">
              <div className="lp-container lp-pipeline-inner">
                <div className="lp-pipeline-copy">
                  <p className="lp-eyebrow">How it works</p>
                  <h2 id="pipeline-heading" className="lp-section-title">
                    From <em>Applied</em> to <em>Offer</em>, one step at a time.
                  </h2>
                  <ol className="lp-pipeline-list">
                    {pipeline.map((item, index) => (
                      <li key={item.stage} className="lp-pipeline-item">
                        <span className="lp-pipeline-num" aria-hidden="true">
                          0{index + 1}
                        </span>
                        <span>
                          <span className="lp-pipeline-head">
                            <StatusBadge status={item.stage} />
                            <strong className="lp-pipeline-title">{item.title}</strong>
                          </span>
                          <span className="lp-pipeline-text">{item.text}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="lp-pipeline-visual" aria-hidden="true">
                  <div className="lp-app-card">
                    <div className="lp-app-card-head">
                      <span className="lp-preview-logo lp-app-card-logo">C</span>
                      <span>
                        <strong>Capital One</strong>
                        <small>Technology Intern</small>
                      </span>
                    </div>
                    <div className="lp-app-track">
                      <span className="lp-app-track-line">
                        <span className="lp-app-track-fill" />
                      </span>
                      {STAGES.map((stage) => (
                        <span key={stage} className="lp-app-track-dot">
                          <span className="lp-app-track-label">{stage}</span>
                        </span>
                      ))}
                    </div>
                    {/* One status and one key date per stage, stacked; the first shows until
                        motion takes over and swaps them as the page scrolls. */}
                    <p className="lp-app-label">Status</p>
                    <div className="lp-app-stack lp-app-stack-status">
                      {pipeline.map((item) => (
                        <div key={item.stage} className="lp-app-status">
                          <StatusBadge status={item.stage} />
                        </div>
                      ))}
                    </div>
                    <p className="lp-app-label">Coming up</p>
                    <div className="lp-app-stack">
                      {pipeline.map((item) => (
                        <div key={item.stage} className="lp-app-date">
                          <span>
                            <strong>{item.date}</strong>
                            <small>{item.when}</small>
                          </span>
                          <span className={`lp-countdown is-${item.badge.tone}`}>{item.badge.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ---------- Features (bento) ---------- */}
            <section id="features" className="lp-features" aria-labelledby="features-heading">
              <div className="lp-container">
                <div className="lp-section-head">
                  <p className="lp-eyebrow">Features</p>
                  <h2 id="features-heading" className="lp-section-title">
                    Everything your search needs. Nothing it doesn’t.
                  </h2>
                </div>

                <div className="lp-bento">
                  <article className="lp-tile lp-tile-wide">
                    <div className="lp-tile-copy">
                      <h3>Every application, one list</h3>
                      <p>Company, role, and status for every application, private to your account.</p>
                    </div>
                    <div className="lp-tile-visual lp-mini-list" aria-hidden="true">
                      {previewRows.slice(0, 3).map((row) => (
                        <div key={row.company} className="lp-mini-row">
                          <span className="lp-preview-logo">{row.company[0]}</span>
                          <strong>{row.company}</strong>
                          <StatusBadge status={row.status} />
                        </div>
                      ))}
                    </div>
                  </article>

                  <article className="lp-tile">
                    <div className="lp-tile-copy">
                      <h3>Key dates that count down</h3>
                      <p>Assessments, interviews, and deadlines with reminders before they’re due.</p>
                    </div>
                    <div className="lp-tile-visual lp-mini-dates" aria-hidden="true">
                      <span className="lp-countdown is-overdue">Overdue by 2 days</span>
                      <span className="lp-countdown is-today">Today</span>
                      <span className="lp-countdown is-soon">In 3 days</span>
                      <span className="lp-countdown is-later">In 2 weeks</span>
                    </div>
                  </article>

                  <article className="lp-tile">
                    <div className="lp-tile-copy">
                      <h3>Remember what you sent</h3>
                      <p>The job link, the resume version, and your notes, ready before the interview.</p>
                    </div>
                    <div className="lp-tile-visual lp-mini-details" aria-hidden="true">
                      <span className="lp-mini-pill">
                        <Icon name="link" /> careers.example.com
                      </span>
                      <span className="lp-mini-pill">
                        <Icon name="description" /> Resume v3
                      </span>
                    </div>
                  </article>

                  <article className="lp-tile lp-tile-wide">
                    <div className="lp-tile-copy">
                      <h3>See your progress add up</h3>
                      <p>How your applications move through each stage, and how long they spend there.</p>
                    </div>
                    <div className="lp-tile-visual lp-mini-bars" aria-hidden="true">
                      {progressBars.map((bar) => (
                        <div key={bar.stage} className="lp-bar-row">
                          <span className="lp-bar-label">{bar.stage}</span>
                          <span className="lp-bar">
                            <span
                              className={`lp-bar-fill ${statusClass(bar.stage)}`}
                              style={{ '--w': `${(bar.count / progressBars[0].count) * 100}%` }}
                            />
                          </span>
                          <span className="lp-bar-count">{bar.count}</span>
                        </div>
                      ))}
                    </div>
                  </article>
                </div>
              </div>
            </section>

            {/* ---------- Steps (a rising staircase, like the logo) ---------- */}
            <section className="lp-steps-section" aria-labelledby="steps-heading">
              <div className="lp-container">
                <div className="lp-section-head">
                  <p className="lp-eyebrow">Get started</p>
                  <h2 id="steps-heading" className="lp-section-title">
                    Three steps up.
                  </h2>
                </div>
                <ol className="lp-stairs">
                  {steps.map((step, index) => (
                    <li key={step.title} className="lp-stair">
                      <span className="lp-stair-num" aria-hidden="true">
                        0{index + 1}
                      </span>
                      <h3>{step.title}</h3>
                      <p>{step.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            {/* ---------- Closing CTA ---------- */}
            <section className="lp-cta-section">
              <div className="lp-cta">
                <LogoMark size={56} />
                <h2 className="lp-cta-title">Take the next step.</h2>
                <p className="lp-cta-text">Bring your whole internship search into one place. Free.</p>
                <Link to={ctaTarget} state={ctaState} className="lp-btn lp-btn-white lp-btn-lg lp-magnetic">
                  {loggedIn ? 'Go to my applications' : 'Create your account'} <Icon name="arrow_forward" />
                </Link>
              </div>
            </section>
          </main>

          <footer className="lp-footer">
            <div className="lp-container">
              <div className="lp-footer-grid">
                <div className="lp-footer-about">
                  <span className="lp-brand">
                    <span className="lp-brand-mark" aria-hidden="true">
                      <LogoMark />
                    </span>
                    Next Step
                  </span>
                  <p>An internship application tracker that keeps your whole search organized in one place.</p>
                </div>

                <nav className="lp-footer-col" aria-label="Footer">
                  <h2 className="lp-footer-heading">Product</h2>
                  <ul>
                    <li>
                      <a href="#pipeline" onClick={goTo}>
                        How it works
                      </a>
                    </li>
                    <li>
                      <a href="#features" onClick={goTo}>
                        Features
                      </a>
                    </li>
                    <li>
                      <Link to="/login">Log in</Link>
                    </li>
                    <li>
                      <Link to="/login" state={{ mode: 'signup' }}>
                        Sign up
                      </Link>
                    </li>
                  </ul>
                </nav>
              </div>

              <div className="lp-footer-bottom">
                <span>© {currentYear} Next Step</span>
                <span>Made by Quan Huynh, Ferris Abouelfadl, Joseph Park, and Adit Reddy</span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}

export default LandingPage
