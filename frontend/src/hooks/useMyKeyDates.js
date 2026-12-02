import { useEffect, useState } from 'react'
import { applicationItemService } from '../services/index.js'

// Loads every key date across the logged-in student's applications once.
// items is null while loading; error is set if the load fails.
export function useMyKeyDates() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    applicationItemService
      .listMyItems()
      .then((data) => {
        if (!ignore) setItems(data)
      })
      .catch((err) => {
        if (!ignore) setError(err)
      })
    return () => {
      ignore = true
    }
  }, [])

  return { items, error }
}
