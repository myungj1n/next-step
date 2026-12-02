// Application layer: rules for an application's saved links.
// Depends only on the ApplicationLinkRepository abstraction, passed in by services/index.js.
import { deleteResult, invalid, saveResult } from './results.js'
import { parseLink, parseText } from './validation.js'

export const MAX_LINK_LABEL_LENGTH = 80

// Validates { url, label }. A blank label is stored as null, and the page calls the
// link "Portal". Returns { fields } or { error }.
function parse({ url, label }) {
  const parsedUrl = parseLink(url, { required: true })
  if (parsedUrl.error) return parsedUrl
  const parsedLabel = parseText(label, { max: MAX_LINK_LABEL_LENGTH, label: 'the name' })
  if (parsedLabel.error) return parsedLabel
  return { fields: { url: parsedUrl.value, label: parsedLabel.value } }
}

export class ApplicationLinkService {
  #repository

  constructor(repository) {
    this.#repository = repository
  }

  // Checks a link without saving it, for drafts on the add application page.
  // Returns { fields } or { error }.
  validateLink(input) {
    return parse(input)
  }

  // Resolves to ApplicationLink[]; rejects with an Error the UI can show.
  listLinks(applicationId) {
    return this.#repository.findByApplication(applicationId)
  }

  // Resolves to { success, record, error }.
  async addLink(applicationId, input) {
    const { fields, error } = parse(input)
    if (error) return invalid(error)
    return saveResult(() => this.#repository.create(applicationId, fields), 'link')
  }

  // Resolves to { success, record, error }.
  async updateLink(id, input) {
    const { fields, error } = parse(input)
    if (error) return invalid(error)
    return saveResult(() => this.#repository.update(id, fields), 'link')
  }

  // Resolves to { success, error }.
  deleteLink(id) {
    return deleteResult(() => this.#repository.delete(id), 'link')
  }
}
