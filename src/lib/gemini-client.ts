export interface GeminiJsonRequestOptions {
  apiKey: string
  model: string
  systemInstruction: string
  userPrompt: string
  responseSchema: Record<string, unknown>
  logPrefix: string
  maxOutputTokens?: number
  timeoutMs?: number
}

export type GeminiJsonResult<T> =
  { ok: true; data: T } | { ok: false; reason: string }

/**
 * Shared Google Gemini REST client for structured JSON responses using native
 * `fetch` (zero SDK dependencies) with timeout and clean fallback reasons.
 */
export async function callGeminiJson<T>({
  apiKey,
  model,
  systemInstruction,
  userPrompt,
  responseSchema,
  logPrefix,
  maxOutputTokens = 2048,
  timeoutMs = 15_000,
}: GeminiJsonRequestOptions): Promise<GeminiJsonResult<T>> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          maxOutputTokens,
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      const errorSnippet = await response.text().catch(() => '')
      console.warn(
        `[${logPrefix}] Gemini API (${model}) returned HTTP ${response.status}: ${errorSnippet.slice(0, 200)}`
      )
      return { ok: false, reason: `gemini-http-${response.status}` }
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>
        }
      }>
    }

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      return { ok: false, reason: 'empty-gemini-response' }
    }

    const parsed = JSON.parse(rawText) as T
    return { ok: true, data: parsed }
  } catch (error) {
    console.warn(
      `[${logPrefix}] Gemini request failed; falling back to local search:`,
      error instanceof Error ? error.message : 'Unknown error'
    )
    return {
      ok: false,
      reason: error instanceof SyntaxError ? 'invalid-json' : 'request-error',
    }
  } finally {
    clearTimeout(timeout)
  }
}
