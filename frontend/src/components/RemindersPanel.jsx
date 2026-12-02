import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { fromDateKey } from '../lib/dateKeys.js'
import { ReminderKind, snoozeOptions } from '../services/reminderRules.js'
import { whenText } from '../services/keyDates.js'
import Icon from './Icon.jsx'
import './RemindersPanel.css'

const KIND_ICON = {
  [ReminderKind.DUE]: 'task_alt',
  [ReminderKind.EVENT]: 'event_upcoming',
  [ReminderKind.THANK_YOU]: 'edit_note',
  [ReminderKind.FOLLOW_UP]: 'mail',
}

// "Just now", "25 min ago", "Today, 6:00 PM", "Yesterday", "Nov 26".
function whenShown(at, now) {
  const minutes = Math.round((now - at) / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const time = at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  if (at >= startOfToday) return `Today, ${time}`
  if (at >= new Date(startOfToday.getTime() - 86_400_000)) return `Yesterday, ${time}`
  return at.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function InboxItem({ reminder, now, onOpen, onDone, onSnooze }) {
  const [snoozing, setSnoozing] = useState(false)
  const [busy, setBusy] = useState(false)
  const run = async (action) => {
    setBusy(true)
    await action()
    setBusy(false)
  }

  return (
    <li className={`rp-item${reminder.unread ? ' is-unread' : ''}`}>
      <span className={`rp-kind kind-${reminder.kind}`} aria-hidden="true">
        <Icon name={KIND_ICON[reminder.kind]} size={20} />
      </span>
      <div className="rp-body">
        <p className="rp-title">
          {reminder.unread && <span className="visually-hidden">New: </span>}
          {reminder.title}
        </p>
        <p className="rp-detail">{reminder.detail}</p>
        <p className="rp-when">{whenShown(reminder.at, now)}</p>

        {snoozing ? (
          <div className="rp-snooze" role="group" aria-label="Snooze for">
            {snoozeOptions(now).map((option, index) => (
              <button
                key={option.label}
                type="button"
                className="rp-chip"
                disabled={busy}
                // Work the time out at the click, not when the list was drawn.
                onClick={() => run(() => onSnooze(reminder.key, snoozeOptions(new Date())[index].until))}
              >
                {option.label}
              </button>
            ))}
            <button type="button" className="rp-text-button" onClick={() => setSnoozing(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <div className="rp-actions">
            <button type="button" className="rp-chip" disabled={busy} onClick={() => run(() => onDone(reminder))}>
              <Icon name="check" size={16} />
              {reminder.itemId ? 'Done' : 'Dismiss'}
            </button>
            <button type="button" className="rp-chip" disabled={busy} onClick={() => setSnoozing(true)}>
              <Icon name="snooze" size={16} />
              Snooze
            </button>
            <button type="button" className="rp-chip rp-chip-open" onClick={() => onOpen(reminder)}>
              Open
              <Icon name="arrow_forward" size={16} />
            </button>
          </div>
        )}
      </div>
      {reminder.unread && <span className="rp-unread-dot" aria-hidden="true" />}
    </li>
  )
}

// UI layer: the Reminders panel that slides out beside the sidebar. Inbox lists reminders
// that have gone off; Upcoming lists every open key date. reminders comes from useReminders.
// Closing marks everything that was new as read (it stays "new" while the panel is open).
function RemindersPanel({ open, onClose, reminders, onOpenApplication }) {
  const [tab, setTab] = useState('inbox')
  const closeRef = useRef(null)
  const panelRef = useRef(null)
  const titleId = useId()
  const { inbox, upcoming, error, loading, now } = reminders

  // Focus the panel when it opens; Escape closes it.
  useEffect(() => {
    if (!open) return undefined
    closeRef.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  // Keep Tab inside the panel while it's open.
  const trapFocus = (event) => {
    if (event.key !== 'Tab') return
    const focusable = panelRef.current.querySelectorAll('button:not([disabled]), a[href]')
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const unread = inbox.filter((reminder) => reminder.unread)
  const earlier = inbox.filter((reminder) => !reminder.unread)
  const done = (reminder) =>
    reminder.itemId ? reminders.completeItem(reminder.itemId) : reminders.dismiss(reminder.key)
  const openReminder = (reminder) => {
    reminders.markRead([reminder.key])
    onOpenApplication(reminder.applicationId)
  }

  const renderList = (list) => (
    <ul className="rp-list">
      {list.map((reminder) => (
        <InboxItem
          key={reminder.key}
          reminder={reminder}
          now={now}
          onOpen={openReminder}
          onDone={done}
          onSnooze={reminders.snooze}
        />
      ))}
    </ul>
  )

  return (
    <>
      <div className={`rp-backdrop${open ? ' is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        className={`rp${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-hidden={!open}
        inert={!open}
        onKeyDown={trapFocus}
      >
        <header className="rp-header">
          <h2 id={titleId} className="rp-heading">
            Reminders
          </h2>
          <button ref={closeRef} type="button" className="rp-close" onClick={onClose} aria-label="Close reminders">
            <Icon name="close" size={22} />
          </button>
        </header>

        <div className="rp-tabs" role="tablist" aria-label="Reminders view">
          {[
            { id: 'inbox', label: 'Inbox', count: unread.length },
            { id: 'upcoming', label: 'Upcoming' },
          ].map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={tab === option.id}
              className={`rp-tab${tab === option.id ? ' is-active' : ''}`}
              onClick={() => setTab(option.id)}
            >
              {option.label}
              {option.count > 0 && <span className="rp-tab-count">{option.count}</span>}
            </button>
          ))}
        </div>

        <div className="rp-content" role="tabpanel">
          {loading ? (
            <p className="rp-state">Loading reminders…</p>
          ) : error ? (
            <p className="rp-state rp-state-error" role="alert">
              Couldn't load reminders. {error}
            </p>
          ) : tab === 'inbox' ? (
            inbox.length === 0 ? (
              <div className="rp-empty">
                <span className="rp-empty-icon">
                  <Icon name="done_all" size={28} />
                </span>
                <p className="rp-empty-title">You're all caught up</p>
                <p className="rp-empty-text">
                  Reminders show up here before assessments, interviews, and deadlines, and when an application
                  needs a follow-up.
                </p>
              </div>
            ) : (
              <>
                {unread.length > 0 && (
                  <section>
                    <h3 className="rp-group">New</h3>
                    {renderList(unread)}
                  </section>
                )}
                {earlier.length > 0 && (
                  <section>
                    <h3 className="rp-group">Earlier</h3>
                    {renderList(earlier)}
                  </section>
                )}
              </>
            )
          ) : upcoming.length === 0 ? (
            <div className="rp-empty">
              <span className="rp-empty-icon">
                <Icon name="calendar_month" size={28} />
              </span>
              <p className="rp-empty-title">Nothing coming up</p>
              <p className="rp-empty-text">Add assessments, interviews, and deadlines from any application.</p>
            </div>
          ) : (
            upcoming.map((group) => (
              <section key={group.label}>
                <h3 className="rp-group">{group.label}</h3>
                <ul className="rp-list">
                  {group.entries.map(({ item, application, badge }) => {
                    const date = fromDateKey(item.dueDate)
                    return (
                      <li key={item.id}>
                        <button type="button" className="rp-upcoming" onClick={() => onOpenApplication(application.id)}>
                          <span className={`rp-date is-${badge.tone}`} aria-hidden="true">
                            <span className="rp-date-month">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                            <span className="rp-date-day num">{date.getDate()}</span>
                          </span>
                          <span className="rp-upcoming-text">
                            <span className="rp-title">{item.displayTitle}</span>
                            <span className="rp-detail">
                              {application.company} · {whenText(item)}
                            </span>
                          </span>
                          <span className={`rp-badge is-${badge.tone}`}>{badge.text}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))
          )}
        </div>

        <footer className="rp-footer">
          {tab === 'inbox' && unread.length > 0 ? (
            <button type="button" className="rp-text-button" onClick={() => reminders.markRead(unread.map((r) => r.key))}>
              <Icon name="done_all" size={18} />
              Mark all read
            </button>
          ) : (
            <span />
          )}
          <Link to="/settings" className="rp-text-button" onClick={onClose}>
            <Icon name="settings" size={18} />
            Settings
          </Link>
        </footer>
      </aside>
    </>
  )
}

export default RemindersPanel
