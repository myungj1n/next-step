// Application layer: numbers and groupings for the Overview page.
// Pure functions (no React, no database), like applicationQuery.js.
import { ApplicationStatus, CLOSED_STATUSES, REPLIED_STATUSES, STATUS_STAGES } from '../models/Application.js'
import { ItemKind } from '../models/ApplicationItem.js'
import { daysUntil, fromDateKey, toDateKey } from '../lib/dateKeys.js'
import { isWaiting } from './applicationQuery.js'
import { compareItems } from './keyDates.js'

const DAY_MS = 86_400_000

const INTERVIEWING = new Set([
  ApplicationStatus.PHONE_CALL,
  ApplicationStatus.INTERVIEW,
  ApplicationStatus.FINAL_INTERVIEW,
])

// Calendar-day helpers live in lib/dateKeys.js; re-exported for existing imports.
export { daysUntil, fromDateKey, toDateKey }

// Headline counts for the stat tiles.
export function summarize(applications, now = new Date()) {
  const weekAgo = now.getTime() - 7 * DAY_MS
  let active = 0
  let interviewing = 0
  let offers = 0
  let heardBack = 0
  let addedThisWeek = 0

  for (const application of applications) {
    const { status, createdAt } = application
    if (!CLOSED_STATUSES.has(status) && status !== ApplicationStatus.OFFER) active += 1
    if (INTERVIEWING.has(status)) interviewing += 1
    if (status === ApplicationStatus.OFFER) offers += 1
    if (REPLIED_STATUSES.has(status)) heardBack += 1
    if (createdAt && new Date(createdAt).getTime() >= weekAgo) addedThisWeek += 1
  }

  const total = applications.length
  return {
    total,
    active,
    interviewing,
    offers,
    addedThisWeek,
    responseRate: total ? Math.round((heardBack / total) * 100) : 0,
  }
}

// One row per status for the breakdown chart. Withdrawn only appears once something is withdrawn.
export function statusBreakdown(applications) {
  const counts = Object.fromEntries(Object.values(ApplicationStatus).map((status) => [status, 0]))
  for (const { status } of applications) {
    if (status in counts) counts[status] += 1
  }
  return [...STATUS_STAGES, ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN]
    .filter((status) => status !== ApplicationStatus.WITHDRAWN || counts[status] > 0)
    .map((status) => ({ status, count: counts[status] }))
}

// Open key dates on open applications, each with its application: [{ item, application }].
// Done items, and items on rejected or withdrawn applications, are left out.
export function keyDateEntries(applications, items) {
  const byId = new Map(applications.map((application) => [application.id, application]))
  return items
    .filter((item) => !item.done)
    .map((item) => ({ item, application: byId.get(item.applicationId) }))
    .filter(({ application }) => application && !CLOSED_STATUSES.has(application.status))
    .sort((a, b) => compareItems(a.item, b.item))
}

// Entries grouped by day: Map { "2026-11-19" => [{ item, application }] }, in time order.
export function entriesByDay(entries) {
  const byDay = new Map()
  for (const entry of entries) {
    const list = byDay.get(entry.item.dueDate) ?? []
    list.push(entry)
    byDay.set(entry.item.dueDate, list)
  }
  return byDay
}

// What's coming up: overdue tasks first, then everything from today on, soonest first.
// Events that already happened are left out.
export function upcomingEntries(entries, now = new Date(), limit = 5) {
  const today = toDateKey(now)
  return entries
    .filter(({ item }) => item.dueDate >= today || item.kind === ItemKind.TASK)
    .slice(0, limit)
}

// How many open key dates fall in the next `days` days, today included.
export function countDueWithin(entries, now = new Date(), days = 7) {
  return entries.filter(({ item }) => {
    const until = daysUntil(item.dueDate, now)
    return until >= 0 && until <= days
  }).length
}

// How many applications were added in each of the last `weeks` weeks (Monday starts), oldest first.
export function weeklyActivity(applications, now = new Date(), weeks = 8) {
  const today = fromDateKey(toDateKey(now))
  const mondayOffset = (today.getDay() + 6) % 7
  const thisMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset)

  const buckets = Array.from({ length: weeks }, (_, index) => {
    const start = new Date(thisMonday)
    start.setDate(start.getDate() - (weeks - 1 - index) * 7)
    return { start, count: 0 }
  })
  const first = buckets[0].start.getTime()

  for (const { createdAt } of applications) {
    if (!createdAt) continue
    const time = new Date(createdAt).getTime()
    if (Number.isNaN(time) || time < first) continue
    const index = Math.min(weeks - 1, Math.floor((time - first) / (7 * DAY_MS)))
    buckets[index].count += 1
  }
  return buckets
}

// The most recently added applications.
export function recentApplications(applications, limit = 5) {
  const time = (value) => (value ? new Date(value).getTime() || 0 : 0)
  return [...applications].sort((a, b) => time(b.createdAt) - time(a.createdAt)).slice(0, limit)
}

// Still at "Applied" after three weeks: worth a follow-up email. Oldest first.
export function followUps(applications, now = new Date(), limit = 4) {
  return applications
    .filter((application) => isWaiting(application, now))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(0, limit)
}
