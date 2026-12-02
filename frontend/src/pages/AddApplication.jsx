import { useId, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import KeyDateForm from '../components/KeyDateForm.jsx'
import { DateBlock } from '../components/KeyDatesPanel.jsx'
import LinkForm from '../components/LinkForm.jsx'
import ResumeVersionField from '../components/ResumeVersionField.jsx'
import StagePicker from '../components/StagePicker.jsx'
import StepTrack from '../components/StepTrack.jsx'
import { fromDateKey } from '../lib/dateKeys.js'
import { hostOf } from '../lib/url.js'
import { ApplicationStatus, statusSlug } from '../models/Application.js'
import { ApplicationItem } from '../models/ApplicationItem.js'
import { ApplicationLink } from '../models/ApplicationLink.js'
import { MAX_NOTES_LENGTH } from '../services/applicationService.js'
import { compareItems, emptyKeyDateForm, whenText } from '../services/keyDates.js'
import '../components/FormFields.css'
import '../components/KeyDatesPanel.css'
import '../components/LinksPanel.css'
import './AddApplication.css'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

// Key dates and links added here are drafts until the application is saved. Each keeps the
// form it came from (to edit it again) and a model built from the checked fields (to show it).
function useDrafts(validate, toModel) {
  const [drafts, setDrafts] = useState([])
  // null, 'new', or the id of the draft being edited.
  const [editing, setEditing] = useState(null)
  const nextId = useRef(1)

  const save = (form) => {
    const { fields, error } = validate(form)
    if (error) return { success: false, error }
    const id = editing === 'new' ? `draft-${nextId.current++}` : editing
    const draft = { id, form, model: toModel(id, fields) }
    setDrafts((current) =>
      editing === 'new' ? [...current, draft] : current.map((existing) => (existing.id === id ? draft : existing)),
    )
    setEditing(null)
    return { success: true, error: null }
  }

  const remove = (id) => {
    setDrafts((current) => current.filter((draft) => draft.id !== id))
    if (editing === id) setEditing(null)
  }

  return { drafts, editing, setEditing, save, remove }
}

// UI layer: collects the details and hands them to the route. Validation and saving
// happen in ApplicationService; its error comes back as result.error.
// resumeVersions: [{ name, count }] from earlier applications, most recent first.
// onValidateKeyDate / onValidateLink check a draft as it's added: { fields } or { error }.
// initialCompany / initialPosition prefill the form (e.g. from the AI Advisor).
function AddApplication({
  resumeVersions = [],
  resumeVersionsLoading = false,
  onSubmit,
  onCancel,
  onValidateKeyDate,
  onValidateLink,
  initialCompany = '',
  initialPosition = '',
}) {
  const [now] = useState(() => new Date())
  const [company, setCompany] = useState(initialCompany)
  const [position, setPosition] = useState(initialPosition)
  const [status, setStatus] = useState(ApplicationStatus.APPLIED)
  const [jobLink, setJobLink] = useState('')
  const keyDates = useDrafts(onValidateKeyDate, (id, fields) => new ApplicationItem({ id, ...fields }))
  const links = useDrafts(onValidateLink, (id, fields) => new ApplicationLink({ id, ...fields }))
  // Key dates start folded away: many arrive after applying.
  const [keyDatesOpen, setKeyDatesOpen] = useState(false)
  const keyDatesPanelId = useId()
  // null until the student picks: until then the most recent version is the default.
  const [pickedResume, setPickedResume] = useState(null)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const resumeVersion = pickedResume ?? resumeVersions[0]?.name ?? ''

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    // An open key date or link form hasn't been added yet, so it would be lost.
    if (keyDates.editing || links.editing) {
      setError(
        `Add or cancel the ${keyDates.editing ? 'key date' : 'link'} you're working on first, so nothing is lost.`,
      )
      return
    }
    setSaving(true)

    const result = await onSubmit({
      company,
      position,
      status,
      jobLink,
      resumeVersion,
      notes,
      keyDates: keyDates.drafts.map((draft) => draft.form),
      links: links.drafts.map((draft) => draft.form),
    })
    setSaving(false)
    if (!result.success) setError(result.error)
  }

  const host = hostOf(jobLink)
  const sortedDates = [...keyDates.drafts].sort((a, b) => compareItems(a.model, b.model))
  const firstDate = sortedDates[0]?.model

  // Opening Key dates with nothing added yet goes straight to the form.
  const toggleKeyDates = () => {
    if (!keyDatesOpen && keyDates.drafts.length === 0 && !keyDates.editing) keyDates.setEditing('new')
    setKeyDatesOpen((open) => !open)
  }

  return (
    <section className="add">
      <button type="button" className="add-back" onClick={onCancel}>
        <span aria-hidden="true">←</span> All applications
      </button>

      <header className="add-header">
        <h1 className="add-title">Add an application</h1>
        <p className="add-subtitle">Only the company and position are required. Fill in the rest now or later.</p>
      </header>

      <div className="add-layout">
        <form className="add-form" onSubmit={handleSubmit}>
          <fieldset className="add-section">
            <legend className="add-section-title">The role</legend>
            <div className="field-grid">
              <div className="field">
                <label htmlFor="company">Company</label>
                <input
                  id="company"
                  type="text"
                  value={company}
                  onChange={(event) => setCompany(event.target.value)}
                  placeholder="Google"
                  autoComplete="organization"
                  autoFocus
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="position">Position</label>
                <input
                  id="position"
                  type="text"
                  value={position}
                  onChange={(event) => setPosition(event.target.value)}
                  placeholder="Software Engineer Intern"
                  required
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="add-section">
            <legend className="add-section-title">Where it stands</legend>
            <p className="add-section-hint">Already past applying? Pick the stage you're at.</p>
            <StagePicker value={status} onChange={setStatus} />
          </fieldset>

          <fieldset className="add-section">
            <legend className="add-section-title">Resume</legend>
            <ResumeVersionField
              versions={resumeVersions}
              loading={resumeVersionsLoading}
              value={resumeVersion}
              onChange={setPickedResume}
            />
          </fieldset>

          {/* Folded by default: assessments and interviews often come weeks after applying. */}
          <fieldset className="add-section add-fold">
            <legend className="visually-hidden">Key dates</legend>
            <button
              type="button"
              className="add-fold-toggle"
              aria-expanded={keyDatesOpen}
              aria-controls={keyDatesPanelId}
              onClick={toggleKeyDates}
            >
              <span className="add-fold-text">
                <span className="add-fold-title">
                  Key dates <span className="field-optional">Optional</span>
                </span>
                <span className="add-fold-sub">
                  Assessments, interviews, and deadlines. Many arrive after you apply, so you can add them later too.
                </span>
              </span>
              {keyDates.drafts.length > 0 && (
                <span className="add-fold-count">{keyDates.drafts.length} added</span>
              )}
              <Icon name="keyboard_arrow_down" size={22} className="add-fold-chevron" />
            </button>

            <div id={keyDatesPanelId} className="add-fold-body" hidden={!keyDatesOpen}>
              {sortedDates.length > 0 && (
                <ul className="kd-list add-drafts">
                  {sortedDates.map(({ id, form, model }) =>
                    keyDates.editing === id ? (
                      <li key={id} className="kd-item-editing">
                        <KeyDateForm
                          embedded
                          idPrefix={`add-kd-${id}`}
                          initial={form}
                          now={now}
                          submitLabel="Update"
                          onSubmit={keyDates.save}
                          onCancel={() => keyDates.setEditing(null)}
                        />
                      </li>
                    ) : (
                      <li key={id} className="kd-item add-draft">
                        <DateBlock dueDate={model.dueDate} />
                        <div className="kd-body">
                          <p className="kd-title">{model.displayTitle}</p>
                          <p className="kd-meta">
                            {model.title && <span>{model.typeLabel}</span>}
                            <span>
                              {fromDateKey(model.dueDate).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                            <span>{whenText(model)}</span>
                          </p>
                        </div>
                        <DraftActions
                          name={model.displayTitle}
                          onEdit={() => keyDates.setEditing(id)}
                          onRemove={() => keyDates.remove(id)}
                        />
                      </li>
                    ),
                  )}
                </ul>
              )}

              {keyDates.editing === 'new' ? (
                <KeyDateForm
                  embedded
                  idPrefix="add-kd-new"
                  initial={emptyKeyDateForm()}
                  now={now}
                  onSubmit={keyDates.save}
                  onCancel={() => {
                    keyDates.setEditing(null)
                    if (keyDates.drafts.length === 0) setKeyDatesOpen(false)
                  }}
                />
              ) : (
                <button type="button" className="add-more" onClick={() => keyDates.setEditing('new')}>
                  <Icon name="add" size={18} />
                  {keyDates.drafts.length ? 'Add another date' : 'Add a key date'}
                </button>
              )}
            </div>
          </fieldset>

          <fieldset className="add-section">
            <legend className="add-section-title">Links</legend>
            <div className="field">
              <label htmlFor="job-link">
                Job posting <span className="field-optional">Optional</span>
              </label>
              <div className="input-icon">
                <Icon name="link" size={18} />
                <input
                  id="job-link"
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  spellCheck={false}
                  value={jobLink}
                  onChange={(event) => setJobLink(event.target.value)}
                  placeholder="careers.google.com/jobs/123"
                />
              </div>
              <p className="field-hint">Postings often come down after they close. Save it to reread before interviews.</p>
            </div>

            {links.drafts.length > 0 && (
              <ul className="ln-list add-links">
                {links.drafts.map(({ id, form, model }) =>
                  links.editing === id ? (
                    <li key={id} className="ln-item-editing">
                      <LinkForm
                        embedded
                        idPrefix={`add-ln-${id}`}
                        initial={form}
                        submitLabel="Update"
                        onSubmit={links.save}
                        onCancel={() => links.setEditing(null)}
                      />
                    </li>
                  ) : (
                    <li key={id} className="ln-item">
                      <span className="ln-mark" aria-hidden="true">
                        {model.displayLabel.charAt(0).toUpperCase()}
                      </span>
                      <div className="ln-body">
                        <span className="ln-label">{model.displayLabel}</span>
                        <span className="ln-host">{model.host}</span>
                      </div>
                      <DraftActions
                        name={model.displayLabel}
                        onEdit={() => links.setEditing(id)}
                        onRemove={() => links.remove(id)}
                      />
                    </li>
                  ),
                )}
              </ul>
            )}

            {links.editing === 'new' ? (
              <div className="add-link-form">
                <LinkForm
                  embedded
                  idPrefix="add-ln-new"
                  initial={{ url: '', label: '' }}
                  submitLabel="Add link"
                  onSubmit={links.save}
                  onCancel={() => links.setEditing(null)}
                />
              </div>
            ) : (
              <button type="button" className="add-more" onClick={() => links.setEditing('new')}>
                <Icon name="add" size={18} />
                Add another link
              </button>
            )}
            <p className="field-hint add-links-hint">Candidate portals, assessment links, anything you'll need again.</p>
          </fieldset>

          <fieldset className="add-section">
            <legend className="add-section-title">Notes</legend>
            <div className="field">
              <label htmlFor="notes" className="visually-hidden">
                Notes
              </label>
              <textarea
                id="notes"
                rows={4}
                value={notes}
                maxLength={MAX_NOTES_LENGTH}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Who referred you, recruiter's name, what to prep…"
              />
            </div>
          </fieldset>

          {error && (
            <p className="add-error" role="alert">
              {error}
            </p>
          )}

          <div className="add-actions">
            <button type="button" className="add-cancel" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="add-submit" disabled={saving}>
              {saving ? 'Adding…' : 'Add application'}
            </button>
          </div>
        </form>

        {/* The application as it will be saved, built as you type. */}
        <aside className="add-preview" aria-label="Preview">
          <div className="add-card">
            <p className={company.trim() ? 'add-card-company' : 'add-card-company is-empty'}>
              {company.trim() || 'Company'}
            </p>
            <p className="add-card-position">{position.trim() || 'Position'}</p>

            <div className="add-card-track">
              <StepTrack status={status} />
              <span className={`add-card-status tone-${statusSlug(status)}`}>{status}</span>
            </div>

            <dl className="add-card-facts">
              <div>
                <dt>Key dates</dt>
                {firstDate ? (
                  <dd>
                    {firstDate.displayTitle},{' '}
                    {fromDateKey(firstDate.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    {keyDates.drafts.length > 1 && (
                      <span className="add-card-more"> +{keyDates.drafts.length - 1} more</span>
                    )}
                  </dd>
                ) : (
                  <dd className="is-empty">None yet</dd>
                )}
              </div>
              <div>
                <dt>Resume</dt>
                <dd className={resumeVersion.trim() ? undefined : 'is-empty'}>
                  {resumeVersion.trim() || 'Not recorded'}
                </dd>
              </div>
              <div className="add-card-wide">
                <dt>Links</dt>
                {host || links.drafts.length ? (
                  <dd className="add-card-link">
                    {host || plural(links.drafts.length, 'link')}
                    {host && links.drafts.length > 0 && (
                      <span className="add-card-more"> +{plural(links.drafts.length, 'more link')}</span>
                    )}
                  </dd>
                ) : (
                  <dd className="is-empty">Not saved</dd>
                )}
              </div>
              {notes.trim() && (
                <div className="add-card-wide">
                  <dt>Notes</dt>
                  <dd className="add-card-notes">{notes.trim()}</dd>
                </div>
              )}
            </dl>
          </div>
        </aside>
      </div>
    </section>
  )
}

// Edit and remove buttons for a draft key date or link.
function DraftActions({ name, onEdit, onRemove }) {
  return (
    <div className="kd-actions">
      <button type="button" className="kd-icon-button" onClick={onEdit} title="Edit">
        <Icon name="edit" size={16} />
        <span className="visually-hidden">Edit {name}</span>
      </button>
      <button type="button" className="kd-icon-button add-remove" onClick={onRemove} title="Remove">
        <Icon name="delete" size={18} />
        <span className="visually-hidden">Remove {name}</span>
      </button>
    </div>
  )
}

export default AddApplication
