// Application layer: rules for key dates (interviews, assessments, deadlines...).
// Depends only on the ApplicationItemRepository abstraction, passed in by services/index.js.
import { CUSTOM_ITEM_TYPE, isItemType } from '../models/ApplicationItem.js'
import { deleteResult, invalid, saveResult } from './results.js'
import { parseDateKey, parseLink, parseText, parseTimeOfDay } from './validation.js'

export const MAX_ITEM_TITLE_LENGTH = 120
export const MAX_ITEM_NOTES_LENGTH = 1000

// The student's time zone ("America/Chicago"), saved with each key date so reminders
// can later work out the exact moment. null if the browser won't say.
function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null
  } catch {
    return null
  }
}

export class ApplicationItemService {
  #repository
  #timeZone

  constructor(repository, { timeZone = browserTimeZone } = {}) {
    this.#repository = repository
    this.#timeZone = timeZone
  }

  // Every key date across the student's applications (for Overview, the list, Progress).
  // Resolves to ApplicationItem[]; rejects with an Error the UI can show.
  listMyItems() {
    return this.#repository.findAll()
  }

  // Resolves to ApplicationItem[]; rejects with an Error the UI can show.
  listItems(applicationId) {
    return this.#repository.findByApplication(applicationId)
  }

  // Checks a key date without saving it, for drafts on the add application page.
  // Returns { fields } or { error }.
  validateItem(input) {
    return this.#parse(input)
  }

  // Validates the form fields: { type, title, dueDate, dueTime, link, notes }.
  // Returns { fields } or { error }.
  #parse({ type, title, dueDate, dueTime, link, notes }) {
    if (!isItemType(type)) return { error: 'Choose what kind of date this is.' }

    const parsedTitle = parseText(title, {
      max: MAX_ITEM_TITLE_LENGTH,
      label: type === CUSTOM_ITEM_TYPE ? 'a name for it' : 'the name',
      required: type === CUSTOM_ITEM_TYPE,
    })
    if (parsedTitle.error) return parsedTitle

    const date = parseDateKey(dueDate, { required: true, label: 'date' })
    if (date.error) return date

    const time = parseTimeOfDay(dueTime)
    if (time.error) return time

    const parsedLink = parseLink(link)
    if (parsedLink.error) return parsedLink

    const parsedNotes = parseText(notes, { max: MAX_ITEM_NOTES_LENGTH, label: 'notes' })
    if (parsedNotes.error) return parsedNotes

    return {
      fields: {
        type,
        title: parsedTitle.value,
        dueDate: date.value,
        dueTime: time.value,
        timeZone: this.#timeZone(),
        link: parsedLink.value,
        notes: parsedNotes.value,
      },
    }
  }

  // Resolves to { success, record, error }.
  async addItem(applicationId, input) {
    const { fields, error } = this.#parse(input)
    if (error) return invalid(error)
    return saveResult(() => this.#repository.create(applicationId, fields), 'date')
  }

  // Resolves to { success, record, error }.
  async updateItem(id, input) {
    const { fields, error } = this.#parse(input)
    if (error) return invalid(error)
    return saveResult(() => this.#repository.update(id, fields), 'date')
  }

  // Ticks a key date off (or back on). Resolves to { success, record, error }.
  setItemDone(id, done) {
    return saveResult(
      () => this.#repository.update(id, { done, completedAt: done ? new Date().toISOString() : null }),
      'date',
    )
  }

  // Resolves to { success, error }.
  deleteItem(id) {
    return deleteResult(() => this.#repository.delete(id), 'date')
  }
}
