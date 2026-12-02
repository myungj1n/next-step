import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SymbolIcon from '../components/Icon.jsx'
import StepTrack from '../components/StepTrack.jsx'
import { daysAgo } from '../lib/formatDate.js'
import { ApplicationStatus, statusSlug } from '../models/Application.js'
import { SortOption, WAITING_DAYS } from '../services/applicationQuery.js'
import { ItemKind } from '../models/ApplicationItem.js'
import { countdown, whenText } from '../services/keyDates.js'
import {
  countDueWithin,
  daysUntil,
  entriesByDay,
  followUps,
  fromDateKey,
  keyDateEntries,
  recentApplications,
  statusBreakdown,
  summarize,
  toDateKey,
  upcomingEntries,
  weeklyActivity,
} from '../services/overviewStats.js'
import './Overview.css'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

function greeting(now) {
  const hour = now.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

// UI layer: the Overview dashboard. The route passes in the applications, every key date
// (keyDatesError is a message if those failed to load), and how to open an application.
// Every number comes from services/overviewStats.js; this file only lays them out.
function Overview({ applications, keyDates = [], keyDatesError = null, onOpen }) {
  // Captured once per visit so every card agrees on what "today" is.
  const [now] = useState(() => new Date())
  const stats = useMemo(() => summarize(applications, now), [applications, now])
  const entries = useMemo(() => keyDateEntries(applications, keyDates), [applications, keyDates])
  const dueThisWeek = useMemo(() => countDueWithin(entries, now, 7), [entries, now])

  return (
    <section className="ov">
      <h1 className="visually-hidden">Overview</h1>
      <div className="ov-grid">
        <WelcomeCard now={now} stats={stats} dueThisWeek={dueThisWeek} />

        <StatCard
          className="ov-stat-total"
          icon="work"
          label="Applications"
          value={stats.total}
          note={stats.addedThisWeek > 0 ? `+${stats.addedThisWeek} this week` : 'None added this week'}
        />
        <ResponseCard rate={stats.responseRate} total={stats.total} />

        <CalendarCard entries={entries} error={keyDatesError} now={now} onOpen={onOpen} />

        <StatCard
          className="ov-stat-interviewing"
          icon="forum"
          label="Interviewing"
          value={stats.interviewing}
          note="Phone calls through final rounds"
        />
        <StatCard
          className="ov-stat-offers"
          icon="trophy"
          label="Offers"
          value={stats.offers}
          note={stats.offers > 0 ? 'Congratulations!' : 'Keep going'}
          to={`/applications?status=${encodeURIComponent(ApplicationStatus.OFFER)}`}
        />

        <ActivityCard applications={applications} now={now} />
        <BreakdownCard applications={applications} />
        <RecentCard applications={applications} onOpen={onOpen} />
        <QuickActionsCard />
        <FollowUpCard applications={applications} now={now} onOpen={onOpen} />
      </div>
    </section>
  )
}

function WelcomeCard({ now, stats, dueThisWeek }) {
  const date = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  let summary
  if (stats.total === 0) {
    summary = 'Add your first application and this page fills in with your progress, key dates, and next steps.'
  } else {
    summary = `You have ${plural(stats.active, 'active application')}`
    summary += dueThisWeek > 0 ? ` and ${plural(dueThisWeek, 'key date')} in the next 7 days.` : '.'
  }

  return (
    <article className="ov-card ov-welcome">
      <p className="ov-welcome-date">{date}</p>
      <h2 className="ov-welcome-title">{greeting(now)}</h2>
      <p className="ov-welcome-text">{summary}</p>
      <div className="ov-welcome-actions">
        <Link to="/applications/add" className="ov-btn ov-btn-light">
          <Icon name="add" /> Add application
        </Link>
        <Link to="/applications" className="ov-btn ov-btn-ghost">
          View all
        </Link>
      </div>
      <span className="ov-welcome-orb ov-welcome-orb-1" aria-hidden="true" />
      <span className="ov-welcome-orb ov-welcome-orb-2" aria-hidden="true" />
    </article>
  )
}

function StatCard({ className, icon, label, value, note, to }) {
  const body = (
    <>
      <span className="ov-stat-icon">
        <Icon name={icon} />
      </span>
      <span className="ov-stat-value num">{value}</span>
      <span className="ov-stat-label">{label}</span>
      <span className="ov-stat-note">{note}</span>
    </>
  )
  return to ? (
    <Link to={to} className={`ov-card ov-stat ov-stat-link ${className}`}>
      {body}
    </Link>
  ) : (
    <article className={`ov-card ov-stat ${className}`}>{body}</article>
  )
}

// A ring meter: the share of applications that got any reply.
function ResponseCard({ rate, total }) {
  const radius = 26
  const circumference = 2 * Math.PI * radius
  return (
    <article className="ov-card ov-stat ov-response">
      <svg className="ov-ring" viewBox="0 0 64 64" role="img" aria-label={`${rate}% response rate`}>
        <circle className="ov-ring-track" cx="32" cy="32" r={radius} />
        <circle
          className="ov-ring-fill"
          cx="32"
          cy="32"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - rate / 100)}
        />
      </svg>
      <span className="ov-stat-value num">
        {rate}
        <span className="ov-stat-unit">%</span>
      </span>
      <span className="ov-stat-label">Response rate</span>
      <span className="ov-stat-note">{total ? 'Heard back past “Applied”' : 'No applications yet'}</span>
    </article>
  )
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

// Month calendar of open key dates (assessments, interviews, deadlines) across applications.
function CalendarCard({ entries, error, now, onOpen }) {
  const todayKey = toDateKey(now)
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() })
  const [selected, setSelected] = useState(null)
  const byDay = useMemo(() => entriesByDay(entries), [entries])
  const upcoming = useMemo(() => upcomingEntries(entries, now, 5), [entries, now])

  const first = new Date(view.year, view.month, 1)
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate()
  const monthLabel = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const isCurrentMonth = view.year === now.getFullYear() && view.month === now.getMonth()
  const monthPrefix = `${view.year}-${String(view.month + 1).padStart(2, '0')}`
  const inThisMonth = [...byDay.entries()]
    .filter(([key]) => key.startsWith(monthPrefix))
    .reduce((sum, [, list]) => sum + list.length, 0)

  const shiftMonth = (delta) => {
    const next = new Date(view.year, view.month + delta, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
    setSelected(null)
  }

  const cells = []
  for (let blank = 0; blank < first.getDay(); blank += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(toDateKey(new Date(view.year, view.month, day)))

  const selectedEntries = selected ? (byDay.get(selected) ?? []) : null
  const listTitle = selected
    ? fromDateKey(selected).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
    : 'Coming up'
  const listEntries = selectedEntries ?? upcoming

  return (
    <article className="ov-card ov-calendar" aria-labelledby="ov-calendar-title">
      <header className="ov-card-header">
        <div>
          <h2 id="ov-calendar-title" className="ov-card-title">
            Key dates
          </h2>
          <p className="ov-card-sub">
            {inThisMonth > 0 ? `${plural(inThisMonth, 'date')} this month` : 'Nothing scheduled this month'}
          </p>
        </div>
        <div className="ov-cal-nav">
          {!isCurrentMonth && (
            <button
              type="button"
              className="ov-cal-today"
              onClick={() => {
                setView({ year: now.getFullYear(), month: now.getMonth() })
                setSelected(null)
              }}
            >
              Today
            </button>
          )}
          <button type="button" className="ov-icon-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            <Icon name="chevron_left" />
          </button>
          <button type="button" className="ov-icon-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
            <Icon name="chevron_right" />
          </button>
        </div>
      </header>

      <p className="ov-cal-month" aria-live="polite">
        {monthLabel}
      </p>
      <div className="ov-cal-grid">
        {WEEKDAYS.map((day, index) => (
          <span key={index} className="ov-cal-weekday" aria-hidden="true">
            {day}
          </span>
        ))}
        {cells.map((key, index) => {
          if (!key) return <span key={`blank-${index}`} />
          const due = byDay.get(key) ?? []
          const classes = ['ov-cal-day']
          if (key === todayKey) classes.push('is-today')
          if (key === selected) classes.push('is-selected')
          if (key < todayKey) classes.push('is-past')
          if (due.length) classes.push('has-due')
          const day = Number(key.slice(-2))
          const label = fromDateKey(key).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
          return (
            <button
              key={key}
              type="button"
              className={classes.join(' ')}
              onClick={() => setSelected(key === selected ? null : key)}
              aria-pressed={key === selected}
              aria-label={due.length ? `${label}, ${plural(due.length, 'key date')}` : label}
            >
              <span className="num">{day}</span>
              {due.length > 0 && (
                <span className="ov-cal-dots" aria-hidden="true">
                  {due.slice(0, 3).map(({ item }) => (
                    <span key={item.id} className={`ov-cal-dot kind-${item.kind}`} />
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <p className="ov-cal-legend" aria-hidden="true">
        <span>
          <span className={`ov-cal-dot kind-${ItemKind.TASK}`} /> Due dates
        </span>
        <span>
          <span className={`ov-cal-dot kind-${ItemKind.EVENT}`} /> Interviews and events
        </span>
      </p>

      <div className="ov-cal-list">
        <div className="ov-cal-list-head">
          <h3 className="ov-cal-list-title">{listTitle}</h3>
          {selected && (
            <button type="button" className="ov-text-btn" onClick={() => setSelected(null)}>
              Show upcoming
            </button>
          )}
        </div>
        {error ? (
          <p className="ov-empty-line" role="alert">
            Couldn't load key dates. {error}
          </p>
        ) : listEntries.length === 0 ? (
          <p className="ov-empty-line">
            {selected
              ? 'Nothing on this day.'
              : 'Nothing coming up. Add assessments, interviews, and deadlines from any application.'}
          </p>
        ) : (
          <ul className="ov-deadlines">
            {listEntries.map(({ item, application }) => {
              const date = fromDateKey(item.dueDate)
              const days = daysUntil(item.dueDate, now)
              const badge = countdown(item, now)
              return (
                <li key={item.id}>
                  <button type="button" className="ov-deadline" onClick={() => onOpen(application.id)}>
                    <span
                      className={`ov-date-chip${days < 0 ? ' is-overdue' : days <= 3 ? ' is-soon' : ''}`}
                    >
                      <span className="ov-date-chip-month">
                        {date.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                      <span className="ov-date-chip-day num">{date.getDate()}</span>
                    </span>
                    <span className="ov-deadline-text">
                      <span className="ov-deadline-company">
                        {item.displayTitle}
                        <span className={`ov-kind-dot kind-${item.kind}`} aria-hidden="true" />
                      </span>
                      <span className="ov-deadline-position">
                        {application.company} · {whenText(item)}
                      </span>
                    </span>
                    <span className={`ov-deadline-when is-${badge.tone}`}>{badge.text}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </article>
  )
}

// Column chart: applications added per week, last 8 weeks. One series, so no legend.
function ActivityCard({ applications, now }) {
  const weeks = useMemo(() => weeklyActivity(applications, now, 8), [applications, now])
  const [hovered, setHovered] = useState(null)
  const max = Math.max(1, ...weeks.map((week) => week.count))
  const total = weeks.reduce((sum, week) => sum + week.count, 0)
  const weekLabel = (start) => start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <article className="ov-card ov-activity" aria-labelledby="ov-activity-title">
      <header className="ov-card-header">
        <div>
          <h2 id="ov-activity-title" className="ov-card-title">
            Weekly activity
          </h2>
          <p className="ov-card-sub">Applications added, last 8 weeks</p>
        </div>
        <p className="ov-activity-total">
          <span className="num">{total}</span> total
        </p>
      </header>

      <div className="ov-columns" onMouseLeave={() => setHovered(null)}>
        {weeks.map((week, index) => {
          const isLast = index === weeks.length - 1
          return (
            <div
              key={week.start.getTime()}
              className={`ov-column${hovered === index ? ' is-hovered' : ''}${isLast ? ' is-current' : ''}`}
              tabIndex={0}
              aria-label={`Week of ${weekLabel(week.start)}: ${plural(week.count, 'application')}`}
              onMouseEnter={() => setHovered(index)}
              onFocus={() => setHovered(index)}
              onBlur={() => setHovered(null)}
            >
              {hovered === index && (
                <span className="ov-tooltip" role="tooltip">
                  <strong className="num">{week.count}</strong> added
                  <span>Week of {weekLabel(week.start)}</span>
                </span>
              )}
              <span className="ov-column-plot">
                {/* Label only the current week's value; the tooltip carries the rest. */}
                {isLast && hovered === null && <span className="ov-column-value num">{week.count}</span>}
                <span
                  className="ov-column-bar"
                  style={{ height: week.count ? `${(week.count / max) * 100}%` : '2px' }}
                />
              </span>
              <span className="ov-column-label" aria-hidden="true">
                {isLast ? 'Now' : index % 2 === 1 ? weekLabel(week.start) : ''}
              </span>
            </div>
          )
        })}
      </div>
    </article>
  )
}

// Horizontal bars, one per status. Each row is labeled with its name and count, so
// identity never depends on color alone. Rows link to the filtered list.
function BreakdownCard({ applications }) {
  const rows = useMemo(() => statusBreakdown(applications), [applications])
  const max = Math.max(1, ...rows.map((row) => row.count))

  return (
    <article className="ov-card ov-breakdown" aria-labelledby="ov-breakdown-title">
      <header className="ov-card-header">
        <div>
          <h2 id="ov-breakdown-title" className="ov-card-title">
            By status
          </h2>
          <p className="ov-card-sub">Where every application stands</p>
        </div>
      </header>
      <ul className="ov-bars">
        {rows.map(({ status, count }) => (
          <li key={status}>
            <Link
              to={`/applications?status=${encodeURIComponent(status)}`}
              className={`ov-bar-row tone-${statusSlug(status)}`}
              aria-label={`${status}: ${plural(count, 'application')}`}
            >
              <span className="ov-bar-name">{status}</span>
              <span className="ov-bar-track">
                <span
                  className="ov-bar-fill"
                  style={{ width: count ? `${(count / max) * 100}%` : '0%' }}
                />
              </span>
              <span className="ov-bar-count num">{count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </article>
  )
}

function RecentCard({ applications, onOpen }) {
  const recent = useMemo(() => recentApplications(applications, 5), [applications])

  return (
    <article className="ov-card ov-recent" aria-labelledby="ov-recent-title">
      <header className="ov-card-header">
        <div>
          <h2 id="ov-recent-title" className="ov-card-title">
            Recent applications
          </h2>
          <p className="ov-card-sub">The latest you've added</p>
        </div>
        <Link to="/applications" className="ov-text-btn">
          View all <span aria-hidden="true">→</span>
        </Link>
      </header>
      {recent.length === 0 ? (
        <p className="ov-empty-line">Nothing here yet. Applications you add show up first.</p>
      ) : (
        <ul className="ov-recent-list">
          {recent.map((app) => (
            <li key={app.id}>
              <button type="button" className="ov-recent-row" onClick={() => onOpen(app.id)}>
                <span className={`ov-avatar tone-${statusSlug(app.status)}`} aria-hidden="true">
                  {app.company.trim().charAt(0).toUpperCase() || '?'}
                </span>
                <span className="ov-recent-text">
                  <span className="ov-recent-company">{app.company}</span>
                  <span className="ov-recent-position">{app.position}</span>
                </span>
                <span className="ov-recent-progress">
                  <StepTrack status={app.status} />
                  <span className="ov-recent-meta">
                    {app.status}
                    {app.createdAt && <> · {daysAgo(app.createdAt)}</>}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

const QUICK_ACTIONS = [
  { to: '/applications/add', icon: 'add', title: 'Add application', text: 'Track a new role' },
  { to: '/applications', icon: 'search', title: 'Search', text: 'Find any application' },
  {
    to: `/applications?sort=${SortOption.NEXT_DATE}`,
    icon: 'calendar_month',
    title: 'By key date',
    text: 'Soonest coming up first',
  },
  {
    to: `/applications?status=${encodeURIComponent(ApplicationStatus.APPLIED)}`,
    icon: 'schedule',
    title: 'Awaiting reply',
    text: 'Still at Applied',
  },
]

function QuickActionsCard() {
  return (
    <article className="ov-card ov-actions" aria-labelledby="ov-actions-title">
      <header className="ov-card-header">
        <h2 id="ov-actions-title" className="ov-card-title">
          Quick actions
        </h2>
      </header>
      <div className="ov-actions-grid">
        {QUICK_ACTIONS.map((action) => (
          <Link key={action.title} to={action.to} className="ov-action">
            <span className="ov-action-icon">
              <Icon name={action.icon} />
            </span>
            <span className="ov-action-title">{action.title}</span>
            <span className="ov-action-text">{action.text}</span>
          </Link>
        ))}
      </div>
    </article>
  )
}

function FollowUpCard({ applications, now, onOpen }) {
  const waiting = useMemo(() => followUps(applications, now, 4), [applications, now])

  return (
    <article className="ov-card ov-followup" aria-labelledby="ov-followup-title">
      <header className="ov-card-header">
        <div>
          <h2 id="ov-followup-title" className="ov-card-title">
            Time to follow up
          </h2>
          <p className="ov-card-sub">No reply after {WAITING_DAYS / 7} weeks</p>
        </div>
      </header>
      {waiting.length === 0 ? (
        <div className="ov-caught-up">
          <span className="ov-caught-up-icon">
            <Icon name="check" />
          </span>
          <p>
            <strong>You're all caught up.</strong> Nothing has been waiting over {WAITING_DAYS / 7} weeks.
          </p>
        </div>
      ) : (
        <ul className="ov-followup-list">
          {waiting.map((app) => (
            <li key={app.id}>
              <button type="button" className="ov-followup-row" onClick={() => onOpen(app.id)}>
                <span className="ov-followup-text">
                  <span className="ov-recent-company">{app.company}</span>
                  <span className="ov-recent-position">{app.position}</span>
                </span>
                <span className="ov-followup-age">Applied {daysAgo(app.createdAt).toLowerCase()}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

// The shared Material Symbols icon at the Overview's size (see .ov-icon).
function Icon({ name }) {
  return <SymbolIcon name={name} className="ov-icon" />
}

export default Overview
