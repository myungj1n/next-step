// Application layer: when reminders go off. Pure functions (no React, no database), so the
// same rules can later run on a server to send email or texts.
//
// Every reminder comes from a source: a key date, or an application still waiting on a reply.
// Each source has a few steps (a week before, 3 days before...). Only a source's latest step
// that has gone off is shown, so a student who was away sees "due tomorrow", not three
// stacked reminders. Steps that were already past when the key date was added are skipped.
import { daysUntil, fromDateKey } from '../lib/dateKeys.js'
import { ApplicationStatus, CLOSED_STATUSES } from '../models/Application.js'
import { ItemKind } from '../models/ApplicationItem.js'
import { countdown, formatTimeOfDay } from './keyDates.js'
import { keyDateEntries } from './overviewStats.js'

export const ReminderKind = Object.freeze({
  DUE: 'due',
  EVENT: 'event',
  THANK_YOU: 'thank-you',
  FOLLOW_UP: 'follow-up',
})

const HOUR = 3_600_000
const DAY = 86_400_000
// Reminders older than this drop out of the inbox.
export const INBOX_DAYS = 30
const THANK_YOU_TYPES = new Set(['phone_screen', 'interview', 'final_round'])

// A local time on a calendar day: at('2026-12-04', 18, 0, -1) is Dec 3 at 6 PM.
function at(dateKey, hours, minutes = 0, dayOffset = 0) {
  const day = fromDateKey(dateKey)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + dayOffset, hours, minutes)
}

// Moves a time that lands overnight (9 PM to 8 AM) to 9 AM the next morning.
function outsideQuietHours(time) {
  const hour = time.getHours()
  if (hour >= 8 && hour < 21) return time
  const morning = new Date(time.getFullYear(), time.getMonth(), time.getDate() + (hour >= 21 ? 1 : 0), 9, 0)
  return morning
}

function shortDay(dateKey) {
  return fromDateKey(dateKey).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

// When a timed event starts, or null when it has no time.
function eventStart(item) {
  if (!item.dueTime) return null
  const [hours, minutes] = item.dueTime.split(':').map(Number)
  return at(item.dueDate, hours, minutes)
}

// Events count as over an hour after a timed start, or at midnight after an untimed one.
function eventOver(item) {
  const start = eventStart(item)
  return start ? new Date(start.getTime() + HOUR) : at(item.dueDate, 0, 0, 1)
}

// The steps for one key date: [{ step, fireAt, until?, kind, title }].
// `until` hides a step once it no longer applies (an event that has ended).
function itemSteps(item) {
  const name = item.displayTitle
  const day = item.dueDate

  if (item.kind === ItemKind.TASK) {
    const by = item.dueTime ? `by ${formatTimeOfDay(item.dueTime)}` : 'by end of day'
    return [
      { step: 'week', fireAt: at(day, 9, 0, -7), kind: ReminderKind.DUE, title: `${name} is due in a week` },
      { step: '3-days', fireAt: at(day, 9, 0, -3), kind: ReminderKind.DUE, title: `${name} is due in 3 days` },
      { step: '1-day', fireAt: at(day, 18, 0, -1), kind: ReminderKind.DUE, title: `${name} is due tomorrow` },
      { step: 'today', fireAt: at(day, 8), kind: ReminderKind.DUE, title: `${name} is due today, ${by}` },
      { step: 'overdue', fireAt: at(day, 9, 0, 1), kind: ReminderKind.DUE, title: `${name} is overdue` },
    ]
  }

  const start = eventStart(item)
  const over = eventOver(item)
  const time = item.dueTime ? ` at ${formatTimeOfDay(item.dueTime)}` : ''
  const steps = [
    { step: '3-days', fireAt: at(day, 9, 0, -3), until: over, kind: ReminderKind.EVENT, title: `${name} in 3 days: time to prep` },
    { step: '1-day', fireAt: at(day, 18, 0, -1), until: over, kind: ReminderKind.EVENT, title: `${name} tomorrow${time}` },
    start
      ? { step: '2-hours', fireAt: new Date(start.getTime() - 2 * HOUR), until: over, kind: ReminderKind.EVENT, title: `${name} in 2 hours` }
      : { step: 'today', fireAt: at(day, 8), until: over, kind: ReminderKind.EVENT, title: `${name} is today` },
  ]

  if (THANK_YOU_TYPES.has(item.type)) {
    const after = start ? new Date(start.getTime() + 3 * HOUR) : at(day, 9, 0, 1)
    steps.push({
      step: 'thank-you',
      fireAt: outsideQuietHours(after),
      kind: ReminderKind.THANK_YOU,
      title: `Send a thank-you note after your ${item.typeLabel.toLowerCase()}`,
    })
  }
  return steps
}

// Follow-ups for an application still at Applied: 3 weeks, then 5 weeks after it was added.
function followUpSteps(application) {
  const added = new Date(application.createdAt)
  const day = new Date(added.getFullYear(), added.getMonth(), added.getDate())
  const plus = (days) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + days, 9, 0)
  return [
    { step: '3-weeks', fireAt: plus(21), kind: ReminderKind.FOLLOW_UP, title: `No reply in 3 weeks: send a follow-up` },
    { step: '5-weeks', fireAt: plus(35), kind: ReminderKind.FOLLOW_UP, title: `Still no reply after 5 weeks` },
  ]
}

// Every source with its steps, for open applications only.
function sources(applications, items) {
  const byId = new Map(applications.map((application) => [application.id, application]))
  const list = []
  for (const item of items) {
    const application = byId.get(item.applicationId)
    if (item.done || !application || CLOSED_STATUSES.has(application.status)) continue
    list.push({
      key: `item:${item.id}`,
      application,
      item,
      createdAt: item.createdAt ? new Date(item.createdAt) : null,
      detail: `${application.company} · ${shortDay(item.dueDate)}${item.dueTime ? `, ${formatTimeOfDay(item.dueTime)}` : ''}`,
      steps: itemSteps(item),
    })
  }
  for (const application of applications) {
    if (application.status !== ApplicationStatus.APPLIED || !application.createdAt) continue
    list.push({
      key: `app:${application.id}:follow-up`,
      application,
      item: null,
      createdAt: null,
      detail: `${application.company} · ${application.position}`,
      steps: followUpSteps(application),
    })
  }
  return list
}

// The inbox: the latest step that has gone off for each source, with the student's states
// applied. states: Map { key => { readAt, snoozedUntil, dismissedAt } }.
// Returns reminders, newest first: { key, kind, title, detail, at, unread, applicationId, itemId }.
export function inboxReminders({ applications, items, states = new Map(), now = new Date() }) {
  const oldest = now.getTime() - INBOX_DAYS * DAY
  const reminders = []

  for (const source of sources(applications, items)) {
    const fired = source.steps.filter(
      (step) =>
        step.fireAt <= now &&
        (!step.until || now < step.until) &&
        // Skip steps that were already past when the key date was added.
        (!source.createdAt || step.fireAt >= source.createdAt),
    )
    if (fired.length === 0) continue
    const latest = fired.reduce((a, b) => (b.fireAt > a.fireAt ? b : a))
    const key = `${source.key}:${latest.step}`
    const state = states.get(key) ?? {}
    if (state.dismissedAt) continue

    const snoozedUntil = state.snoozedUntil ? new Date(state.snoozedUntil) : null
    if (snoozedUntil && snoozedUntil > now) continue
    // A snoozed reminder comes back at the end of its snooze, as new.
    const shownAt = snoozedUntil && snoozedUntil > latest.fireAt ? snoozedUntil : latest.fireAt
    if (shownAt.getTime() < oldest) continue

    reminders.push({
      key,
      kind: latest.kind,
      title: latest.title,
      detail: source.detail,
      at: shownAt,
      unread: !state.readAt || new Date(state.readAt) < shownAt,
      applicationId: source.application.id,
      itemId: source.item?.id ?? null,
    })
  }
  return reminders.sort((a, b) => b.at - a.at)
}

// The Upcoming tab: open key dates grouped as Overdue, Today, This week, Later.
// Returns [{ label, entries: [{ item, application, badge }] }], skipping empty groups.
export function upcomingGroups({ applications, items, now = new Date() }) {
  const groups = [
    { label: 'Overdue', entries: [] },
    { label: 'Today', entries: [] },
    { label: 'This week', entries: [] },
    { label: 'Later', entries: [] },
  ]
  for (const entry of keyDateEntries(applications, items)) {
    const days = daysUntil(entry.item.dueDate, now)
    if (entry.item.kind === ItemKind.EVENT && eventOver(entry.item) <= now) continue
    const group = days < 0 ? 0 : days === 0 ? 1 : days <= 7 ? 2 : 3
    groups[group].entries.push({ ...entry, badge: countdown(entry.item, now) })
  }
  return groups.filter((group) => group.entries.length > 0)
}

// Snooze choices: [{ label, until: Date }].
export function snoozeOptions(now = new Date()) {
  const morning = (days) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 9, 0)
  return [
    { label: 'For an hour', until: new Date(now.getTime() + HOUR) },
    { label: 'Until tomorrow morning', until: morning(1) },
    { label: 'For a week', until: morning(7) },
  ]
}
