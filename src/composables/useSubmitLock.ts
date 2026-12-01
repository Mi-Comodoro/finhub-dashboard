/**
 * Ignores new submits while the previous one is still running: a double click or a repeated
 * Enter must create a single record.
 */
export function useSubmitLock<Args extends unknown[]>(submit: (...args: Args) => unknown) {
  let busy = false

  return async (...args: Args): Promise<void> => {
    if (busy) return
    busy = true
    try {
      await submit(...args)
    } finally {
      busy = false
    }
  }
}
