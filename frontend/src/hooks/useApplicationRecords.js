import { useCallback, useEffect, useState } from 'react'

// Loads a list that belongs to one application (key dates, links) and keeps it in sync
// as the student adds, edits, and deletes. `load(applicationId)` must be a stable function.
// records is null while loading; error is a message if the load failed.
export function useApplicationRecords(applicationId, load) {
  // The state remembers its id, so a list for a previous application counts as loading.
  const [state, setState] = useState({ id: null, records: null, error: null })

  useEffect(() => {
    let ignore = false
    load(applicationId)
      .then((records) => {
        if (!ignore) setState({ id: applicationId, records, error: null })
      })
      .catch((error) => {
        if (!ignore) setState({ id: applicationId, records: [], error: error.message })
      })
    return () => {
      ignore = true
    }
  }, [applicationId, load])

  // Takes a service result ({ success, record }) and swaps the saved record in, or adds it.
  // Returns the result so callers can pass it straight on.
  const apply = useCallback(
    (result) => {
      if (result.success) {
        setState((current) => {
          if (current.id !== applicationId) return current
          const exists = current.records.some((record) => record.id === result.record.id)
          const records = exists
            ? current.records.map((record) => (record.id === result.record.id ? result.record : record))
            : [...current.records, result.record]
          return { ...current, records }
        })
      }
      return result
    },
    [applicationId],
  )

  const removeLocal = useCallback(
    (id) =>
      setState((current) =>
        current.id === applicationId ? { ...current, records: current.records.filter((record) => record.id !== id) } : current,
      ),
    [applicationId],
  )

  const loaded = state.id === applicationId
  return {
    records: loaded ? state.records : null,
    error: loaded ? state.error : null,
    apply,
    removeLocal,
  }
}
