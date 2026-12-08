// Local development logging utility for inspecting cached diagnostic logs

export interface LocalLogEntry {
  timestamp: string
  data: unknown
}

export function logToLocalStorage(key: string, data: unknown): void {
  try {
    if (typeof window !== 'undefined') {
      const timestamp = new Date().toISOString()
      const logEntry: LocalLogEntry = { timestamp, data }

      const existingLogs = JSON.parse(
        localStorage.getItem(key) || '[]'
      ) as LocalLogEntry[]
      existingLogs.push(logEntry)

      if (existingLogs.length > 50) {
        existingLogs.splice(0, existingLogs.length - 50)
      }

      localStorage.setItem(key, JSON.stringify(existingLogs))

      if (process.env.NODE_ENV === 'development') {
        console.log(`[${key}]`, data)
      }
    }
  } catch {
    // Silently fail if localStorage is not available
  }
}

export function getLogsFromLocalStorage(key: string): LocalLogEntry[] {
  try {
    if (typeof window !== 'undefined') {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) || '[]')
      return Array.isArray(parsed) ? (parsed as LocalLogEntry[]) : []
    }
  } catch {
    return []
  }
  return []
}

export function clearLogsFromLocalStorage(key: string): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(key)
    }
  } catch {
    // Silently fail
  }
}
