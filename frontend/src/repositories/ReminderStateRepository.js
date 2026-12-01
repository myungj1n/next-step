// Persistence abstraction for what the student did with each reminder.
// A state is { readAt, snoozedUntil, dismissedAt }, each an ISO time or null.
export class ReminderStateRepository {
  // Resolves to Map { reminderKey => state } for the logged-in student.
  async findAll() {
    throw new Error('findAll() not implemented')
  }

  // Saves the given fields of a state for each key (other fields are left as they are).
  async save(_keys, _changes) {
    throw new Error('save() not implemented')
  }
}
