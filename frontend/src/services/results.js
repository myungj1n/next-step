// Application layer: turns repository calls into the { success, record, error } shape the
// UI expects, so screens never handle database errors themselves.

// save resolves to the saved model, or null when the row doesn't exist (or isn't the student's).
export async function saveResult(save, what) {
  try {
    const record = await save()
    return record
      ? { success: true, record, error: null }
      : { success: false, record: null, error: `This ${what} could not be found.` }
  } catch (error) {
    return { success: false, record: null, error: `The ${what} could not be saved. ${error.message}` }
  }
}

// remove resolves to true when something was deleted.
export async function deleteResult(remove, what) {
  try {
    return (await remove())
      ? { success: true, error: null }
      : { success: false, error: `This ${what} could not be found, so nothing was deleted.` }
  } catch (error) {
    return { success: false, error: `The ${what} could not be deleted. ${error.message}` }
  }
}

export function invalid(error) {
  return { success: false, record: null, error }
}
