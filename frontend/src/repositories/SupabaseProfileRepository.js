import { ProfileRepository } from './ProfileRepository.js'
import { toError } from './SupabaseTable.js'

function toProfile(row) {
  return { name: row.name ?? null, timeZone: row.time_zone ?? null }
}

// Row Level Security limits the profiles table to the student's own row.
export class SupabaseProfileRepository extends ProfileRepository {
  #client

  constructor(client) {
    super()
    this.#client = client
  }

  async findMine() {
    const { data, error } = await this.#client.from('profiles').select('name, time_zone').maybeSingle()
    if (error) throw toError(error, 'profiles')
    return data ? toProfile(data) : null
  }

  // Upserts, so accounts without a profile row yet get one.
  async saveMine({ name, timeZone }) {
    const { data: sessionData } = await this.#client.auth.getSession()
    const userId = sessionData.session?.user.id
    if (!userId) throw new Error('You must be logged in to update your profile.')
    const { data, error } = await this.#client
      .from('profiles')
      .upsert({ id: userId, name, time_zone: timeZone, updated_at: new Date().toISOString() })
      .select('name, time_zone')
      .single()
    if (error) throw toError(error, 'profiles')
    return toProfile(data)
  }
}
