'use client'

import { useEffect, useState } from 'react'
import { SITE_CONFIG } from '@/config/site'
import { createDebugInfo } from '@/lib/app-logger'
import { ISR_CONFIG } from '@/config/isr'

interface DevPostSummary {
  sys: { id: string; updatedAt?: string }
  fields: { title?: string; slug?: string }
}

interface ApiTestResult {
  title: string
  body: string
  isError?: boolean
}

export default function DevInfoPage() {
  const [debugInfo, setDebugInfo] = useState<object | null>(null)
  const [posts, setPosts] = useState<DevPostSummary[]>([])
  const [loadTime, setLoadTime] = useState<number>(0)
  const [pageGenerated, setPageGenerated] = useState<string>('')
  const [apiResult, setApiResult] = useState<ApiTestResult | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      const info = createDebugInfo()
      const startTime = Date.now()
      let loadedPosts: DevPostSummary[] = []

      try {
        const res = await fetch('/api/search/index')
        if (res.ok) {
          const data = (await res.json()) as { posts?: DevPostSummary[] }
          if (Array.isArray(data.posts)) {
            loadedPosts = data.posts.slice(0, 5)
          }
        }
      } catch {
        // Ignore in dev offline mode
      }

      if (!cancelled) {
        setDebugInfo(info)
        setPosts(loadedPosts)
        setLoadTime(Date.now() - startTime)
        setPageGenerated(new Date().toISOString())
      }
    }

    void loadData()
    return () => {
      cancelled = true
    }
  }, [])

  const origin =
    typeof window !== 'undefined' ? window.location.origin : SITE_CONFIG.url

  const runStatusCheck = async () => {
    try {
      const start = performance.now()
      const res = await fetch('/api/status')
      const data = await res.json()
      const elapsed = (performance.now() - start).toFixed(2)
      setApiResult({
        title: `/api/status (${res.status} · ${elapsed}ms)`,
        body: JSON.stringify(data, null, 2),
      })
    } catch (err) {
      setApiResult({
        title: '/api/status Error',
        body: err instanceof Error ? err.message : 'Request failed',
        isError: true,
      })
    }
  }

  const runSeoChecks = async () => {
    try {
      const routes = [
        '/robots.txt',
        '/sitemap.xml',
        '/sitemap-isr.xml',
        '/rss.xml',
        '/llms.txt',
      ]
      const results = await Promise.all(
        routes.map(async (route) => {
          const res = await fetch(route)
          return {
            route,
            status: res.status,
            cacheControl: res.headers.get('cache-control') || 'Not set',
            contentType: res.headers.get('content-type') || 'Not set',
          }
        })
      )
      setApiResult({
        title: 'SEO & Feed Endpoints Status',
        body: JSON.stringify(results, null, 2),
      })
    } catch (err) {
      setApiResult({
        title: 'SEO Check Error',
        body: err instanceof Error ? err.message : 'Request failed',
        isError: true,
      })
    }
  }

  if (!debugInfo) {
    return (
      <div
        style={{
          padding: '20px',
          fontFamily: 'monospace',
          maxWidth: '800px',
          color: 'var(--foreground)',
          backgroundColor: 'var(--background)',
        }}
      >
        <h1>Development Info Dashboard</h1>
        <p>Loading...</p>
      </div>
    )
  }

  return (
    <div
      style={{
        padding: '20px',
        fontFamily: 'monospace',
        maxWidth: '800px',
        color: 'var(--foreground)',
        backgroundColor: 'var(--background)',
      }}
    >
      <h1>Development Info Dashboard</h1>
      <p style={{ marginBottom: '24px', color: '#666' }}>
        Local development diagnostics for ISR, SEO routes, and revalidation
        (disabled in production).
      </p>

      <section
        style={{
          marginBottom: '20px',
          padding: '15px',
          border: '1px solid #666',
          borderRadius: '5px',
        }}
      >
        <h2>Debug Status</h2>
        <pre style={{ backgroundColor: 'transparent', color: 'inherit' }}>
          {JSON.stringify(debugInfo, null, 2)}
        </pre>
        <p>
          <strong>Search Index Load Time:</strong> {loadTime}ms
        </p>
        <p>
          <strong>Page Generated:</strong> {pageGenerated}
        </p>
      </section>

      <section
        style={{
          marginBottom: '20px',
          padding: '15px',
          border: '1px solid #666',
          borderRadius: '5px',
        }}
      >
        <h2>ISR Configuration</h2>
        <ul>
          <li>
            <strong>Blog posts revalidate every:</strong>{' '}
            {ISR_CONFIG.formatDuration(ISR_CONFIG.BLOG_POST_REVALIDATE)}
          </li>
          <li>
            <strong>Config file:</strong> <code>src/config/isr.ts</code>
          </li>
        </ul>
      </section>

      <section
        style={{
          marginBottom: '20px',
          padding: '15px',
          border: '1px solid #666',
          borderRadius: '5px',
        }}
      >
        <h2>Recent Blog Posts ({posts.length})</h2>
        {posts.map((post, index) => (
          <div
            key={post.sys.id}
            style={{
              marginBottom: '10px',
              padding: '10px',
              border: '1px solid #888',
              borderRadius: '3px',
            }}
          >
            <strong>
              {index + 1}. {String(post.fields.title || 'Untitled')}
            </strong>
            <br />
            <small>
              ID: {post.sys.id}
              {post.sys.updatedAt ? ` | Updated: ${post.sys.updatedAt}` : ''}
            </small>
          </div>
        ))}
      </section>

      <section
        style={{
          marginBottom: '20px',
          padding: '15px',
          border: '1px solid #666',
          borderRadius: '5px',
        }}
      >
        <h2>API &amp; SEO Route Checks</h2>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => void runStatusCheck()}
            style={{ padding: '6px 12px', cursor: 'pointer' }}
          >
            Test /api/status
          </button>
          <button
            type="button"
            onClick={() => void runSeoChecks()}
            style={{ padding: '6px 12px', cursor: 'pointer' }}
          >
            Check SEO &amp; Feed Routes
          </button>
        </div>

        {apiResult && (
          <div style={{ marginTop: '16px' }}>
            <h3 style={{ color: apiResult.isError ? '#dc2626' : '#10b981' }}>
              {apiResult.title}
            </h3>
            <pre
              style={{
                background: '#1a1a1a',
                color: '#e5e7eb',
                padding: '12px',
                borderRadius: '4px',
                overflowX: 'auto',
                fontSize: '12px',
              }}
            >
              {apiResult.body}
            </pre>
          </div>
        )}
      </section>

      <section
        style={{
          marginBottom: '20px',
          padding: '15px',
          border: '1px solid #666',
          borderRadius: '5px',
        }}
      >
        <h2>Revalidation Endpoint Examples</h2>
        <pre
          style={{
            background: '#1a1a1a',
            color: '#e5e7eb',
            padding: '12px',
            borderRadius: '4px',
            overflowX: 'auto',
            fontSize: '12px',
          }}
        >
          {`# Status check (header auth — never pass secret in query string)
curl -H "Authorization: Bearer your-secret" "${origin}/api/revalidate"

# Revalidate specific blog post
curl -X POST "${origin}/api/revalidate" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer your-secret" \\
  -d '{"type":"contentful","contentType":"blogPost","slug":"your-post-slug"}'`}
        </pre>
      </section>
    </div>
  )
}
