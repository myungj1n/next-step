// Application layer: one key date on an application. Two kinds:
// - events happen at a time (phone screen, interview, info session);
// - tasks are due by a date (online assessment, recorded interview, deadlines).
import { toSafeUrl } from '../lib/url.js'

export const ItemKind = Object.freeze({
  EVENT: 'event',
  TASK: 'task',
})

// Every type the database accepts, in the order the type picker lists them.
export const ITEM_TYPES = Object.freeze([
  { value: 'phone_screen', label: 'Phone screen', kind: ItemKind.EVENT },
  { value: 'interview', label: 'Interview', kind: ItemKind.EVENT },
  { value: 'final_round', label: 'Final round', kind: ItemKind.EVENT },
  { value: 'info_session', label: 'Info session or career fair', kind: ItemKind.EVENT },
  { value: 'coffee_chat', label: 'Coffee chat', kind: ItemKind.EVENT },
  { value: 'online_assessment', label: 'Online assessment', kind: ItemKind.TASK },
  { value: 'video_interview', label: 'Recorded video interview', kind: ItemKind.TASK },
  { value: 'take_home', label: 'Take-home project', kind: ItemKind.TASK },
  { value: 'prescreen', label: 'Pre-screening questions', kind: ItemKind.TASK },
  { value: 'application_deadline', label: 'Application deadline', kind: ItemKind.TASK },
  { value: 'offer_deadline', label: 'Offer reply deadline', kind: ItemKind.TASK },
  { value: 'custom', label: 'Something else', kind: ItemKind.TASK },
])

export const CUSTOM_ITEM_TYPE = 'custom'

const TYPE_BY_VALUE = new Map(ITEM_TYPES.map((type) => [type.value, type]))

export function isItemType(value) {
  return TYPE_BY_VALUE.has(value)
}

export function itemTypeLabel(value) {
  return TYPE_BY_VALUE.get(value)?.label ?? 'Key date'
}

export class ApplicationItem {
  constructor({ id, applicationId, type, title, dueDate, dueTime, timeZone, link, notes, done, completedAt, createdAt }) {
    this.id = id
    this.applicationId = applicationId
    this.type = type
    this.title = title ?? null
    // Local calendar day "2026-12-04" and optional local time "14:30".
    this.dueDate = dueDate
    this.dueTime = dueTime ?? null
    this.timeZone = timeZone ?? null
    this.link = link ?? null
    this.notes = notes ?? null
    this.done = Boolean(done)
    this.completedAt = completedAt ?? null
    this.createdAt = createdAt ?? null
  }

  get kind() {
    return TYPE_BY_VALUE.get(this.type)?.kind ?? ItemKind.TASK
  }

  get typeLabel() {
    return itemTypeLabel(this.type)
  }

  // What the list shows: the student's own title, or the type ("Online assessment").
  get displayTitle() {
    return this.title || this.typeLabel
  }

  getSafeLink() {
    return toSafeUrl(this.link)
  }
}
