import { useEffect, useId, useRef, useState } from 'react'
import { fromDateKey } from '../lib/dateKeys.js'
import { countdown, urgencyOf, whenText } from '../services/keyDates.js'
import './UpcomingDot.css'

const SHOWN = 3
const TIP_WIDTH = 280
const GAP = 8

// Where to put the tooltip: below the dot, or above it near the bottom of the window.
// Fixed positioning keeps it from being clipped by the list's scroll container.
function placeTip(button, rows) {
  const rect = button.getBoundingClientRect()
  const left = Math.min(Math.max(GAP, rect.left - 14), window.innerWidth - TIP_WIDTH - GAP)
  const estimatedHeight = 52 + rows * 50
  return rect.bottom + GAP + estimatedHeight > window.innerHeight
    ? { left, bottom: window.innerHeight - rect.top + GAP }
    : { left, top: rect.bottom + GAP }
}

// UI layer: a glowing dot beside a company on the applications list when it has key dates
// coming up. Hovering, focusing, or tapping it shows what's next. items: that application's
// upcoming ApplicationItem[], soonest first (from upcomingByApplication in keyDates.js).
function UpcomingDot({ company, items }) {
  const [position, setPosition] = useState(null)
  const buttonRef = useRef(null)
  const tipId = useId()
  // Captured once so the badges don't shift between renders.
  const [now] = useState(() => new Date())
  const urgency = urgencyOf(items, now)
  const shown = items.slice(0, SHOWN)
  const open = position !== null

  const show = () => setPosition(placeTip(buttonRef.current, shown.length))
  const hide = () => setPosition(null)

  // The fixed tooltip would drift away from the dot on scroll, so scrolling closes it.
  useEffect(() => {
    if (!open) return undefined
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => {
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
    }
  }, [open])

  const summary =
    urgency === 'overdue'
      ? 'something overdue'
      : `${items.length} key date${items.length === 1 ? '' : 's'} coming up`

  return (
    <span className="up" onMouseEnter={show} onMouseLeave={hide}>
      <button
        ref={buttonRef}
        type="button"
        className={`up-dot is-${urgency}`}
        aria-label={`${company}: ${summary}`}
        aria-describedby={open ? tipId : undefined}
        aria-expanded={open}
        onFocus={show}
        onBlur={hide}
        // The row opens the application on click and Enter; the dot shouldn't.
        onClick={(event) => {
          event.stopPropagation()
          if (open) hide()
          else show()
        }}
        onKeyDown={(event) => {
          event.stopPropagation()
          if (event.key === 'Escape') hide()
        }}
      />
      {open && (
        <span id={tipId} role="tooltip" className="up-tip" style={{ ...position, width: TIP_WIDTH }}>
          <span className="up-tip-title">Coming up</span>
          {shown.map((item) => {
            const badge = countdown(item, now)
            const day = fromDateKey(item.dueDate).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })
            return (
              <span key={item.id} className="up-tip-row">
                <span className="up-tip-text">
                  <span className="up-tip-name">{item.displayTitle}</span>
                  <span className="up-tip-meta">
                    {day} · {whenText(item)}
                  </span>
                </span>
                <span className={`up-tip-badge is-${badge.tone}`}>{badge.text}</span>
              </span>
            )
          })}
          {items.length > SHOWN && <span className="up-tip-more">+{items.length - SHOWN} more</span>}
        </span>
      )}
    </span>
  )
}

export default UpcomingDot
