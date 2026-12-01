import { ReminderStateRepository } from './ReminderStateRepository.js'
import { toError } from './SupabaseTable.js'

const COLUMN_FOR = { readAt: 'read_at', snoozedUntil: 'snoozed_until', dismissedAt: 'dismissed_at' }

export class SupabaseReminderStateRepository extends ReminderStateRepository {
  #client

  constructor(client) {
    super()
    this.#client = client
  }

  async findAll() {
    const { data, error } = await this.#client
      .from('reminder_states')
      .select('reminder_key, read_at, snoozed_until, dismissed_at')
    if (error) throw toError(error, 'reminder_states')
    return new Map(
      data.map((row) => [
        row.reminder_key,
        { readAt: row.read_at, snoozedUntil: row.snoozed_until, dismissedAt: row.dismissed_at },
      ]),
    )
  }

  // Upserts one row per key. Only the columns in `changes` are written on conflict,
  // so marking something read doesn't clear its snooze.
  async save(keys, changes) {
    if (keys.length === 0) return
    const { data: sessionData } = await this.#client.auth.getSession()
    const userId = sessionData.session?.user.id
    if (!userId) throw new Error('You must be logged in.')
    const columns = Object.fromEntries(Object.entries(changes).map(([key, value]) => [COLUMN_FOR[key], value]))
    const rows = keys.map((reminderKey) => ({
      user_id: userId,
      reminder_key: reminderKey,
      ...columns,
      updated_at: new Date().toISOString(),
    }))
    const { error } = await this.#client.from('reminder_states').upsert(rows, { onConflict: 'user_id,reminder_key' })
    if (error) throw toError(error, 'reminder_states')
  }
}
