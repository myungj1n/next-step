// Shared Supabase plumbing for the small per-application tables (key dates, links).
// Row Level Security limits every query to the logged-in student's rows, and user_id
// defaults to auth.uid() in the database, so neither is passed from here.

// Postgres error for a malformed uuid. No such row can exist.
const INVALID_UUID = '22P02'
// PostgREST error when the table hasn't been created yet (migration not run).
const MISSING_TABLE = 'PGRST205'

// Turns a Supabase error into an Error with a message the UI can show.
export function toError(error, table) {
  if (error.code === MISSING_TABLE || error.code === '42P01') {
    return new Error(`The ${table} table is missing. Run the Supabase migration in supabase/migrations.`)
  }
  return new Error(error.message)
}

export class SupabaseTable {
  #client
  #table
  #columns
  #toModel

  // toModel maps one database row to a domain model.
  constructor(client, { table, columns, toModel }) {
    this.#client = client
    this.#table = table
    this.#columns = columns
    this.#toModel = toModel
  }

  // Every row the student can see. orderBy: [[column, { ascending, nullsFirst }], ...]
  async findAll(orderBy) {
    let query = this.#client.from(this.#table).select(this.#columns)
    for (const [column, options] of orderBy) query = query.order(column, options)
    const { data, error } = await query
    if (error) throw toError(error, this.#table)
    return data.map(this.#toModel)
  }

  async findByApplication(applicationId, orderBy) {
    let query = this.#client.from(this.#table).select(this.#columns).eq('application_id', applicationId)
    for (const [column, options] of orderBy) query = query.order(column, options)
    const { data, error } = await query
    if (error?.code === INVALID_UUID) return []
    if (error) throw toError(error, this.#table)
    return data.map(this.#toModel)
  }

  async insert(row) {
    const { data, error } = await this.#client.from(this.#table).insert(row).select(this.#columns).single()
    if (error) throw toError(error, this.#table)
    return this.#toModel(data)
  }

  async update(id, changes) {
    const { data, error } = await this.#client
      .from(this.#table)
      .update(changes)
      .eq('id', id)
      .select(this.#columns)
      .maybeSingle()
    if (error?.code === INVALID_UUID) return null
    if (error) throw toError(error, this.#table)
    return data ? this.#toModel(data) : null
  }

  // Asks for the deleted row back: a delete blocked by Row Level Security returns no error and no rows.
  async delete(id) {
    const { data, error } = await this.#client.from(this.#table).delete().eq('id', id).select('id')
    if (error?.code === INVALID_UUID) return false
    if (error) throw toError(error, this.#table)
    return data.length > 0
  }
}
