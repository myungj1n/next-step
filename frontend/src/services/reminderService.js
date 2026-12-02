// Application layer: loads what the reminders panel needs and saves what the student does
// with a reminder. Which reminders exist is decided by reminderRules.js.

export class ReminderService {
  #applications
  #keyDates
  #states

  // applications: ApplicationService; keyDates: ApplicationItemService;
  // states: a ReminderStateRepository.
  constructor({ applications, keyDates, states }) {
    this.#applications = applications
    this.#keyDates = keyDates
    this.#states = states
  }

  // Resolves to { applications, items, states }; rejects with an Error the UI can show.
  async load() {
    const [applications, items, states] = await Promise.all([
      this.#applications.getMyApplications(),
      this.#keyDates.listMyItems(),
      this.#states.findAll(),
    ])
    return { applications, items, states }
  }

  // Each resolves to { success, error }.
  markRead(keys) {
    return this.#run(() => this.#states.save(keys, { readAt: new Date().toISOString() }), 'mark it read')
  }

  snooze(key, until) {
    return this.#run(
      () => this.#states.save([key], { snoozedUntil: until.toISOString(), readAt: new Date().toISOString() }),
      'snooze it',
    )
  }

  dismiss(key) {
    return this.#run(() => this.#states.save([key], { dismissedAt: new Date().toISOString() }), 'dismiss it')
  }

  // "Done" on a key date reminder ticks the key date off, which ends its reminders.
  async completeItem(itemId) {
    const result = await this.#keyDates.setItemDone(itemId, true)
    return { success: result.success, error: result.error }
  }

  async #run(save, what) {
    try {
      await save()
      return { success: true, error: null }
    } catch (error) {
      return { success: false, error: `Couldn't ${what}. ${error.message}` }
    }
  }
}

