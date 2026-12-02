import { ApplicationItem } from '../models/ApplicationItem.js'
import { ApplicationItemRepository } from './ApplicationItemRepository.js'
import { SupabaseTable } from './SupabaseTable.js'

const COLUMNS =
  'id, application_id, type, title, due_date, due_time, time_zone, link, notes, done, completed_at, created_at'

// Soonest first; on the same day, timed items in time order, then untimed ones.
const ORDER = [
  ['due_date', { ascending: true }],
  ['due_time', { ascending: true, nullsFirst: false }],
  ['created_at', { ascending: true }],
]

// Domain field -> database column, for the fields the service may change.
const COLUMN_FOR = {
  type: 'type',
  title: 'title',
  dueDate: 'due_date',
  dueTime: 'due_time',
  timeZone: 'time_zone',
  link: 'link',
  notes: 'notes',
  done: 'done',
  completedAt: 'completed_at',
}

function toRow(fields) {
  const row = {}
  for (const [key, value] of Object.entries(fields)) {
    if (key in COLUMN_FOR) row[COLUMN_FOR[key]] = value
  }
  return row
}

function toItem(row) {
  return new ApplicationItem({
    id: row.id,
    applicationId: row.application_id,
    type: row.type,
    title: row.title,
    dueDate: row.due_date,
    // Postgres returns "14:30:00"; the app works with "14:30".
    dueTime: row.due_time ? row.due_time.slice(0, 5) : null,
    timeZone: row.time_zone,
    link: row.link,
    notes: row.notes,
    done: row.done,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  })
}

export class SupabaseApplicationItemRepository extends ApplicationItemRepository {
  #table

  constructor(client) {
    super()
    this.#table = new SupabaseTable(client, { table: 'application_items', columns: COLUMNS, toModel: toItem })
  }

  findAll() {
    return this.#table.findAll(ORDER)
  }

  findByApplication(applicationId) {
    return this.#table.findByApplication(applicationId, ORDER)
  }

  create(applicationId, fields) {
    return this.#table.insert({ application_id: applicationId, ...toRow(fields) })
  }

  update(id, fields) {
    return this.#table.update(id, toRow(fields))
  }

  delete(id) {
    return this.#table.delete(id)
  }
}
