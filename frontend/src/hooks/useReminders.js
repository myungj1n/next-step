import { useCallback, useEffect, useMemo, useState } from 'react'
import { ApplicationItem } from '../models/ApplicationItem.js'
import { reminderService } from '../services/index.js'
import { inboxReminders, upcomingGroups } from '../services/reminderRules.js'

const REFRESH_MS = 5 * 60_000

// Loads everything the reminders panel and the bell need, refreshes it every few minutes
// and when the window regains focus, and applies the student's actions right away
// (saving in the background, reloading if a save fails).
export function useReminders() {
  const [data, setData] = useState(null) // { applications, items, states }
  const [error, setError] = useState(null)
  const [now, setNow] = useState(() => new Date())

  // Loads everything again; resolves when the new data (or error) is in place.
  const refresh = useCallback(
    () =>
      reminderService
        .load()
        .then((loaded) => {
          setData(loaded)
          setError(null)
        })
        .catch((err) => setError(err.message))
        .finally(() => setNow(new Date())),
    [],
  )

  useEffect(() => {
    let active = true
    const reload = () => {
      if (active) refresh()
    }
    reminderService
      .load()
      .then((loaded) => {
        if (active) setData(loaded)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
    const timer = setInterval(reload, REFRESH_MS)
    window.addEventListener('focus', reload)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener('focus', reload)
    }
  }, [refresh])

  const inbox = useMemo(() => (data ? inboxReminders({ ...data, now }) : []), [data, now])
  const upcoming = useMemo(() => (data ? upcomingGroups({ ...data, now }) : []), [data, now])
  const unreadCount = inbox.filter((reminder) => reminder.unread).length

  // Updates the local copy of some reminder states, then saves; reloads on failure.
  const saveStates = useCallback(
    async (keys, changes, save) => {
      setData((current) => {
        if (!current) return current
        const states = new Map(current.states)
        for (const key of keys) states.set(key, { ...states.get(key), ...changes })
        return { ...current, states }
      })
      const result = await save()
      if (!result.success) refresh()
      return result
    },
    [refresh],
  )

  const markRead = useCallback(
    (keys) => saveStates(keys, { readAt: new Date().toISOString() }, () => reminderService.markRead(keys)),
    [saveStates],
  )

  const snooze = useCallback(
    (key, until) =>
      saveStates([key], { snoozedUntil: until.toISOString(), readAt: new Date().toISOString() }, () =>
        reminderService.snooze(key, until),
      ),
    [saveStates],
  )

  const dismiss = useCallback(
    (key) => saveStates([key], { dismissedAt: new Date().toISOString() }, () => reminderService.dismiss(key)),
    [saveStates],
  )

  // Ticks the key date off, which ends all of its reminders.
  const completeItem = useCallback(
    async (itemId) => {
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) =>
                item.id === itemId ? new ApplicationItem({ ...item, done: true }) : item,
              ),
            }
          : current,
      )
      const result = await reminderService.completeItem(itemId)
      if (!result.success) refresh()
      return result
    },
    [refresh],
  )

  return {
    loading: data === null && error === null,
    // When the lists were last worked out, for "25 min ago" labels.
    now,
    error,
    inbox,
    upcoming,
    unreadCount,
    refresh,
    markRead,
    snooze,
    dismiss,
    completeItem,
  }
}
