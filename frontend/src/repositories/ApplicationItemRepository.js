// Persistence abstraction for key dates. ApplicationItemService depends on this, not on
// Supabase (same Dependency Inversion as ApplicationRepository).
export class ApplicationItemRepository {
  // Resolves to the application's key dates (ApplicationItem[]), soonest first.
  async findByApplication(_applicationId) {
    throw new Error('findByApplication() not implemented')
  }

  // Resolves to every key date the logged-in student has (ApplicationItem[]), soonest first.
  async findAll() {
    throw new Error('findAll() not implemented')
  }

  // Resolves to the newly saved ApplicationItem.
  async create(_applicationId, _fields) {
    throw new Error('create() not implemented')
  }

  // Saves changed fields; resolves to the updated ApplicationItem, or null when not found.
  async update(_id, _fields) {
    throw new Error('update() not implemented')
  }

  // Resolves to true if it was deleted, false if the student has no key date with this id.
  async delete(_id) {
    throw new Error('delete() not implemented')
  }
}
