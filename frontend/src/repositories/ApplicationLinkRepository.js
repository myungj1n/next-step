// Persistence abstraction for an application's saved links.
export class ApplicationLinkRepository {
  // Resolves to the application's links (ApplicationLink[]), oldest first.
  async findByApplication(_applicationId) {
    throw new Error('findByApplication() not implemented')
  }

  // Resolves to the newly saved ApplicationLink.
  async create(_applicationId, _fields) {
    throw new Error('create() not implemented')
  }

  // Saves changed fields; resolves to the updated ApplicationLink, or null when not found.
  async update(_id, _fields) {
    throw new Error('update() not implemented')
  }

  // Resolves to true if it was deleted, false if the student has no link with this id.
  async delete(_id) {
    throw new Error('delete() not implemented')
  }
}
