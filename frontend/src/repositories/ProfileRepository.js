// Persistence abstraction for the logged-in student's profile (name, time zone).
export class ProfileRepository {
  // Resolves to { name, timeZone } (either may be null), or null if there's no profile row.
  async findMine() {
    throw new Error('findMine() not implemented')
  }

  // Saves { name, timeZone } and resolves to the saved profile.
  async saveMine(_profile) {
    throw new Error('saveMine() not implemented')
  }
}
