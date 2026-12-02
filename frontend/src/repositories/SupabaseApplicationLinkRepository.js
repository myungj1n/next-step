import { ApplicationLink } from '../models/ApplicationLink.js'
import { ApplicationLinkRepository } from './ApplicationLinkRepository.js'
import { SupabaseTable } from './SupabaseTable.js'

const COLUMNS = 'id, application_id, url, label, created_at'

function toRow({ url, label }) {
  return { url, label }
}

function toLink(row) {
  return new ApplicationLink({
    id: row.id,
    applicationId: row.application_id,
    url: row.url,
    label: row.label,
    createdAt: row.created_at,
  })
}

export class SupabaseApplicationLinkRepository extends ApplicationLinkRepository {
  #table

  constructor(client) {
    super()
    this.#table = new SupabaseTable(client, { table: 'application_links', columns: COLUMNS, toModel: toLink })
  }

  findByApplication(applicationId) {
    return this.#table.findByApplication(applicationId, [['created_at', { ascending: true }]])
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
