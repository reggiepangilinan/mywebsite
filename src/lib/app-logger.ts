// Application logging system for Netlify free tier
// Handles ISR events, Contentful operations, error tracking, and operational logging

type LogContext =
  'ISR' | 'Contentful' | 'Page' | 'Error' | 'Bulk' | 'API' | 'System'

export async function logAppEvent(
  context: LogContext,
  message: string,
  data?: unknown
) {
  const isDev = process.env.NODE_ENV === 'development'
  const isExplicitlyEnabled =
    process.env.ENABLE_ISR_LOGS === 'true' || process.env.DEBUG === 'true'

  if (isDev && !isExplicitlyEnabled) {
    return
  }

  try {
    const timestamp = new Date().toISOString()
    const logMessage = `[${context}] ${message} | ${timestamp}`
    const logData = data ? ` | Data: ${JSON.stringify(data)}` : ''
    const fullLog = logMessage + logData

    if (context === 'Error') {
      console.error(fullLog)
    } else if (isDev) {
      console.log(fullLog)
    } else if (typeof process !== 'undefined' && process.stdout?.write) {
      // Emit once on server stdout so Netlify logs stay readable even when console.log is stripped
      process.stdout.write(`${fullLog}\n`)
    } else {
      console.log(fullLog)
    }
  } catch (error) {
    if (!isDev || isExplicitlyEnabled) {
      console.warn('[System] Logging error:', error)
    }
  }
}

// Lightweight logging for production (minimal overhead)
export function logAppEventLite(context: LogContext, message: string) {
  const isDev = process.env.NODE_ENV === 'development'
  const isExplicitlyEnabled =
    process.env.ENABLE_ISR_LOGS === 'true' || process.env.DEBUG === 'true'

  if (isDev && !isExplicitlyEnabled) {
    return
  }

  const log = `[${context}] ${message} | ${new Date().toISOString()}`

  if (context === 'Error') {
    console.error(log)
  } else if (
    !isDev &&
    typeof process !== 'undefined' &&
    process.stdout?.write
  ) {
    process.stdout.write(`${log}\n`)
  } else {
    console.log(log)
  }
}

export function createDebugInfo() {
  return {
    loggingEnabled: process.env.ENABLE_ISR_LOGS === 'true',
    nodeEnv: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    message: 'Application logging system active',
  }
}
