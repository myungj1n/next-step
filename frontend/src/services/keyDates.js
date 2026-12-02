// Application layer: ordering and wording for key dates on the details page.
// Pure functions (no React, no database), like applicationQuery.js.
import { ApplicationStatus } from '../models/Application.js'
import { ItemKind } from '../models/ApplicationItem.js'
import { daysUntil, toDateKey } from '../lib/dateKeys.js'

// Soonest first; on the same day, timed items in time order, then untimed ones.
export function compareItems(a, b) {
  return (
    a.dueDate.localeCompare(b.dueDate) ||
    (a.dueTime ?? '99:99').localeCompare(b.dueTime ?? '99:99') ||
    String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''))
  )
}

// { open, done }: open items soonest first, done items most recent first.
export function groupItems(items) {
  const open = items.filter((item) => !item.done).sort(compareItems)
  const done = items.filter((item) => item.done).sort((a, b) => compareItems(b, a))
  return { open, done }
}

// Whether an open item still needs attention: anything from today on, plus tasks that
// slipped past their date. Events that already happened don't count.
function isUpcoming(item, today) {
  return !item.done && (item.dueDate >= today || item.kind === ItemKind.TASK)
}

// Each application's upcoming key dates, soonest first: Map { applicationId => ApplicationItem[] }.
// Applications with nothing upcoming are left out.
export function upcomingByApplication(items, now = new Date()) {
  const today = toDateKey(now)
  const byApplication = new Map()
  for (const item of [...(items ?? [])].sort(compareItems)) {
    if (!isUpcoming(item, today)) continue
    const list = byApplication.get(item.applicationId) ?? []
    list.push(item)
    byApplication.set(item.applicationId, list)
  }
  return byApplication
}

// How urgent a list of upcoming items is, for the dot on the applications list:
// 'overdue' if any task is late, 'soon' if one is within 3 days, otherwise 'later'.
export function urgencyOf(items, now = new Date()) {
  let urgency = 'later'
  for (const item of items) {
    const days = daysUntil(item.dueDate, now)
    if (days < 0) return 'overdue'
    if (days <= 3) urgency = 'soon'
  }
  return urgency
}

// The first open item that is still ahead, or a task that is overdue. null if none.
export function nextItem(items, now = new Date()) {
  return groupItems(items).open.find((item) => item.kind === ItemKind.TASK || daysUntil(item.dueDate, now) >= 0) ?? null
}

// "14:30" -> "2:30 PM".
export function formatTimeOfDay(time) {
  if (!time) return ''
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

// When it is, in words: "2:30 PM", "Due by 11:59 PM", "Due end of day", "Time not set".
export function whenText(item) {
  const time = formatTimeOfDay(item.dueTime)
  if (item.kind === ItemKind.EVENT) return time || 'Time not set'
  return time ? `Due by ${time}` : 'Due end of day'
}

export const CountdownTone = Object.freeze({
  DONE: 'done',
  OVERDUE: 'overdue',
  TODAY: 'today',
  SOON: 'soon',
  LATER: 'later',
  PAST: 'past',
})

// A short badge for the list: { text, tone }.
// Tasks that slip past their date are overdue; events that passed just happened.
export function countdown(item, now = new Date()) {
  if (item.done) return { text: 'Done', tone: CountdownTone.DONE }
  const days = daysUntil(item.dueDate, now)
  if (days < 0) {
    const ago = days === -1 ? 'yesterday' : `${-days} days ago`
    return item.kind === ItemKind.TASK
      ? { text: days === -1 ? 'Overdue since yesterday' : `Overdue by ${-days} days`, tone: CountdownTone.OVERDUE }
      : { text: `Was ${ago}`, tone: CountdownTone.PAST }
  }
  if (days === 0) return { text: 'Today', tone: CountdownTone.TODAY }
  if (days === 1) return { text: 'Tomorrow', tone: CountdownTone.SOON }
  return { text: `In ${days} days`, tone: days <= 7 ? CountdownTone.SOON : CountdownTone.LATER }
}

// The key date type worth asking about when an application moves to a stage:
// Interview -> "When is the interview?". null for stages that have no date.
const TYPE_FOR_STAGE = {
  [ApplicationStatus.PHONE_CALL]: { type: 'phone_screen', question: 'When is the phone call?' },
  [ApplicationStatus.INTERVIEW]: { type: 'interview', question: 'When is the interview?' },
  [ApplicationStatus.FINAL_INTERVIEW]: { type: 'final_round', question: 'When is the final round?' },
  [ApplicationStatus.OFFER]: { type: 'offer_deadline', question: 'When do you need to reply to the offer?' },
}

export function datePromptFor(status) {
  return TYPE_FOR_STAGE[status] ?? null
}

// Quick picks for the date field, as local calendar days.
export function quickDates(now = new Date()) {
  const plus = (days) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${month}-${day}`
  }
  return [
    { label: 'Today', value: plus(0) },
    { label: 'Tomorrow', value: plus(1) },
    { label: 'In 3 days', value: plus(3) },
    { label: 'In a week', value: plus(7) },
  ]
}

// Form state for adding a key date, and for editing an existing one.
export function emptyKeyDateForm(type = 'online_assessment') {
  return { type, title: '', dueDate: '', dueTime: '', link: '', notes: '' }
}

export function keyDateFormFrom(item) {
  return {
    type: item.type,
    title: item.title ?? '',
    dueDate: item.dueDate,
    dueTime: item.dueTime ?? '',
    link: item.link ?? '',
    notes: item.notes ?? '',
  }
}
