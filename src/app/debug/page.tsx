'use client'
import { useState, useEffect } from 'react'
import {
  getLogsFromLocalStorage,
  clearLogsFromLocalStorage,
  type LocalLogEntry,
} from '@/lib/production-logger'

const LOG_KEYS = [
  'richtext-content',
  'richtext-assets',
  'richtext-embedded-asset',
  'richtext-image',
  'richtext-image-success',
  'richtext-image-error',
  'richtext-error',
] as const

export default function DebugPage() {
  const [logs, setLogs] = useState<Record<string, LocalLogEntry[]>>({})

  const loadLogs = () => {
    const allLogs: Record<string, LocalLogEntry[]> = {}
    for (const key of LOG_KEYS) {
      allLogs[key] = getLogsFromLocalStorage(key)
    }
    setLogs(allLogs)
  }

  const clearAllLogs = () => {
    for (const key of LOG_KEYS) {
      clearLogsFromLocalStorage(key)
    }
    setLogs({})
  }

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      loadLogs()
    })
    return () => cancelAnimationFrame(frameId)
  }, [])

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>RichText Debug Logs</h1>
      <div style={{ marginBottom: '20px' }}>
        <button onClick={loadLogs} style={{ marginRight: '10px' }}>
          Refresh Logs
        </button>
        <button onClick={clearAllLogs}>Clear All Logs</button>
      </div>

      {Object.entries(logs).map(([key, logEntries]) => (
        <div key={key} style={{ marginBottom: '30px' }}>
          <h2>
            {key} ({logEntries.length} entries)
          </h2>
          <div
            style={{
              background: '#f5f5f5',
              padding: '10px',
              borderRadius: '5px',
              maxHeight: '300px',
              overflow: 'auto',
            }}
          >
            <pre>{JSON.stringify(logEntries, null, 2)}</pre>
          </div>
        </div>
      ))}
    </div>
  )
}
