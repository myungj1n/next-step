// Application layer: business logic for viewing applications.
// Depends only on the ApplicationRepository abstraction and the key date and link services,
// all passed in by services/index.js.
import { ApplicationStatus } from '../models/Application.js'
import { parseLink } from './validation.js'

export const MAX_NOTES_LENGTH = 2000

export const MAX_RESUME_VERSION_LENGTH = 80

// Job links are optional. Returns { jobLink } or { error }.
function parseJobLink(value) {
  const { value: jobLink, error } = parseLink(value, { label: 'job link' })
  return error ? { error } : { jobLink }
}

export const DetailsOutcome = Object.freeze({
  FOUND: 'FOUND',
  NOT_FOUND: 'NOT_FOUND',
  ERROR: 'ERROR',
})

export class ApplicationService {
  #repository
  #keyDates
  #links

  // keyDates / links: the ApplicationItemService and ApplicationLinkService, used to save
  // the key dates and links added on the add application page.
  constructor(repository, { keyDates, links } = {}) {
    this.#repository = repository
    this.#keyDates = keyDates
    this.#links = links
  }

  // Creates an application for the logged-in student. Company and position are required;
  // status defaults to Applied; job link, resume version, notes, key dates, and links are
  // optional. keyDates / links are the add page's drafts, saved after the application. If only
  // some of those fail, the application is still saved and `warning` says what to redo.
  async addApplication({ company, position, status, jobLink, resumeVersion, notes, keyDates = [], links = [] }) {
    const trimmedCompany = company?.trim()
    const trimmedPosition = position?.trim()

    if (!trimmedCompany || !trimmedPosition) {
      return {
        success: false,
        application: null,
        error: 'Enter both a company and position.',
      }
    }

    const startStatus = status || ApplicationStatus.APPLIED
    if (!Object.values(ApplicationStatus).includes(startStatus)) {
      return { success: false, application: null, error: 'Choose a valid application status.' }
    }

    const link = parseJobLink(jobLink)
    if (link.error) return { success: false, application: null, error: link.error }

    const trimmedResume = (resumeVersion ?? '').trim()
    if (trimmedResume.length > MAX_RESUME_VERSION_LENGTH) {
      return {
        success: false,
        application: null,
        error: `Keep the resume version under ${MAX_RESUME_VERSION_LENGTH} characters.`,
      }
    }

    const trimmedNotes = (notes ?? '').trim()
    if (trimmedNotes.length > MAX_NOTES_LENGTH) {
      return {
        success: false,
        application: null,
        error: `Notes can be at most ${MAX_NOTES_LENGTH} characters.`,
      }
    }

    for (const draft of keyDates) {
      const checked = this.#keyDates?.validateItem(draft)
      if (checked?.error) return { success: false, application: null, error: `A key date needs fixing: ${checked.error}` }
    }
    for (const draft of links) {
      const checked = this.#links?.validateLink(draft)
      if (checked?.error) return { success: false, application: null, error: `A link needs fixing: ${checked.error}` }
    }

    try {
      const application = await this.#repository.create({
        company: trimmedCompany,
        position: trimmedPosition,
        status: startStatus,
        jobLink: link.jobLink,
        resumeVersion: trimmedResume || null,
        notes: trimmedNotes || null,
      })
      const warning = await this.#saveDrafts(application.id, keyDates, links)
      return { success: true, application, error: null, warning }
    } catch (error) {
      return {
        success: false,
        application: null,
        error: `The application could not be saved. ${error.message}`,
      }
    }
  }

  // Saves the add page's key dates and links. Resolves to null, or a warning naming what
  // didn't save.
  async #saveDrafts(applicationId, keyDates, links) {
    const [dateResults, linkResults] = await Promise.all([
      Promise.all(keyDates.map((draft) => this.#keyDates.addItem(applicationId, draft))),
      Promise.all(links.map((draft) => this.#links.addLink(applicationId, draft))),
    ])
    const failedDates = dateResults.filter((result) => !result.success)
    const failedLinks = linkResults.filter((result) => !result.success)
    if (failedDates.length === 0 && failedLinks.length === 0) return null

    const parts = []
    if (failedDates.length) parts.push(`${failedDates.length} key date${failedDates.length === 1 ? '' : 's'}`)
    if (failedLinks.length) parts.push(`${failedLinks.length} link${failedLinks.length === 1 ? '' : 's'}`)
    const reason = (failedDates[0] ?? failedLinks[0]).error
    return `${parts.join(' and ')} didn't save, so add them from the application. ${reason}`
  }

  // Resolves to Application[]; rejects with an Error the UI can show.
  getMyApplications() {
    return this.#repository.findAll()
  }

  // Decides what the details screen shows. Always resolves to
  // { outcome, application, message } so the UI never handles database errors.
  // A missing id, a malformed id, and another student's id are all NOT_FOUND.
  async getApplicationDetails(id) {
    if (!id?.trim()) {
      return { outcome: DetailsOutcome.NOT_FOUND, application: null, message: null }
    }

    try {
      const application = await this.#repository.findById(id)
      return application
        ? { outcome: DetailsOutcome.FOUND, application, message: null }
        : { outcome: DetailsOutcome.NOT_FOUND, application: null, message: null }
    } catch (error) {
      return { outcome: DetailsOutcome.ERROR, application: null, message: error.message }
    }
  }

  // Business rules: trim whitespace, store blank notes as null, cap the length.
  // Always resolves to { success, application, error } so the UI never handles database errors.
  async updateApplicationNotes(id, notes) {
    const trimmed = (notes ?? '').trim()
    if (trimmed.length > MAX_NOTES_LENGTH) {
      return {
        success: false,
        application: null,
        error: `Notes can be at most ${MAX_NOTES_LENGTH} characters.`,
      }
    }

    return this.#saveUpdate(() => this.#repository.updateNotes(id, trimmed || null), 'notes')
  }

  // Business rule: only the known statuses are allowed. Always resolves to
  // { success, application, error } so the UI never handles database errors.
  async updateApplicationStatus(id, status) {
    if (!Object.values(ApplicationStatus).includes(status)) {
      return { success: false, application: null, error: 'Choose a valid application status.' }
    }

    return this.#saveUpdate(() => this.#repository.updateStatus(id, status), 'status')
  }

  // Runs a repository update and turns its result into { success, application, error }.
  async #saveUpdate(update, what) {
    try {
      const application = await update()
      return application
        ? { success: true, application, error: null }
        : { success: false, application: null, error: 'This application could not be found.' }
    } catch (error) {
      return {
        success: false,
        application: null,
        error: `Your ${what} could not be saved. ${error.message}`,
      }
    }
  }

  // Business rule: company and position are required and trimmed; job link and resume
  // version are optional (same rules as addApplication). Same result shape as above.
  async updateApplicationDetails(id, { company, position, jobLink, resumeVersion }) {
    const trimmedCompany = company?.trim()
    const trimmedPosition = position?.trim()

    if (!trimmedCompany || !trimmedPosition) {
      return {
        success: false,
        application: null,
        error: 'Enter both a company and position.',
      }
    }

    const link = parseJobLink(jobLink)
    if (link.error) return { success: false, application: null, error: link.error }

    const trimmedResume = (resumeVersion ?? '').trim()
    if (trimmedResume.length > MAX_RESUME_VERSION_LENGTH) {
      return {
        success: false,
        application: null,
        error: `Keep the resume version under ${MAX_RESUME_VERSION_LENGTH} characters.`,
      }
    }

    return this.#saveUpdate(
      () =>
        this.#repository.updateDetails(id, {
          company: trimmedCompany,
          position: trimmedPosition,
          jobLink: link.jobLink,
          resumeVersion: trimmedResume || null,
        }),
      'application details',
    )
  }

  // Deletes an application for good. Resolves to { success, error }.
  async deleteApplication(id) {
    try {
      const deleted = await this.#repository.delete(id)
      return deleted
        ? { success: true, error: null }
        : { success: false, error: 'This application could not be found, so nothing was deleted.' }
    } catch (error) {
      return { success: false, error: `The application could not be deleted. ${error.message}` }
    }
  }
}
