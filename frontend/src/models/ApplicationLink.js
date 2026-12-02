// Application layer: one saved link on an application (portal, assessment, call link...).
import { hostOf, toSafeUrl } from '../lib/url.js'

// What a link is called when the student leaves its name blank.
export const DEFAULT_LINK_LABEL = 'Portal'

export class ApplicationLink {
  constructor({ id, applicationId, url, label, createdAt }) {
    this.id = id
    this.applicationId = applicationId
    this.url = url
    this.label = label ?? null
    this.createdAt = createdAt ?? null
  }

  // The student's name for the link, or "Portal".
  get displayLabel() {
    return this.label || DEFAULT_LINK_LABEL
  }

  get host() {
    return hostOf(this.url)
  }

  getSafeUrl() {
    return toSafeUrl(this.url)
  }
}
