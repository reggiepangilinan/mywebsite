import Image from 'next/image'
import Prism from 'prismjs'
import 'prismjs/themes/prism.css'
import CopyCodeButton from './CopyCodeButton'
import styles from './GitHubGist.module.css'

const getLanguageDisplayName = (language: string | null): string => {
  if (!language) return 'text'

  const langMap: Record<string, string> = {
    JavaScript: 'javascript',
    TypeScript: 'typescript',
    Python: 'python',
    Java: 'java',
    'C#': 'csharp',
    'C++': 'cpp',
    PHP: 'php',
    Ruby: 'ruby',
    Go: 'go',
    Rust: 'rust',
    SQL: 'sql',
    Shell: 'bash',
    JSON: 'json',
    CSS: 'css',
    SCSS: 'scss',
    YAML: 'yaml',
    Markdown: 'markdown',
    Apex: 'java',
  }

  return langMap[language] || language.toLowerCase()
}

async function highlightCodeServer(
  code: string,
  language: string | null
): Promise<string | null> {
  try {
    const prismLang = getLanguageDisplayName(language)

    if (prismLang && prismLang !== 'text' && !Prism.languages[prismLang]) {
      try {
        if (prismLang === 'javascript') {
          await import('prismjs/components/prism-javascript')
        } else if (prismLang === 'typescript') {
          await import('prismjs/components/prism-javascript')
          await import('prismjs/components/prism-typescript')
        } else if (prismLang === 'python') {
          await import('prismjs/components/prism-python')
        } else if (prismLang === 'java') {
          await import('prismjs/components/prism-java')
        } else if (prismLang === 'csharp') {
          await import('prismjs/components/prism-csharp')
        } else if (prismLang === 'cpp') {
          await import('prismjs/components/prism-c')
          await import('prismjs/components/prism-cpp')
        } else if (prismLang === 'css') {
          await import('prismjs/components/prism-css')
        } else if (prismLang === 'json') {
          await import('prismjs/components/prism-json')
        } else if (prismLang === 'bash') {
          await import('prismjs/components/prism-bash')
        }
      } catch (error) {
        console.warn(`Failed to load Prism language: ${prismLang}`, error)
      }
    }

    if (Prism.languages[prismLang]) {
      return Prism.highlight(code, Prism.languages[prismLang], prismLang)
    }

    return null
  } catch (error) {
    console.error('Prism highlighting failed:', error)
    return null
  }
}

interface GitHubGistProps {
  gistId: string
  file?: string
  className?: string
}

interface GistFile {
  filename: string
  type: string
  language: string | null
  raw_url: string
  size: number
  truncated: boolean
  content: string
}

interface GistData {
  id: string
  description: string
  created_at: string
  updated_at: string
  html_url: string
  files: Record<string, GistFile>
  owner?: {
    login: string
    avatar_url: string
    html_url: string
  }
}

async function fetchGistData(
  gistId: string
): Promise<{ data: GistData | null; error: string | null }> {
  if (!/^[a-f0-9]+$/i.test(gistId)) {
    return { data: null, error: 'Invalid GitHub Gist ID' }
  }

  try {
    const headers: HeadersInit = {
      Accept: 'application/vnd.github+json',
    }
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
    }

    const response = await fetch(
      `https://api.github.com/gists/${encodeURIComponent(gistId)}`,
      {
        headers,
        next: { revalidate: 86400 },
      }
    )

    if (!response.ok) {
      return {
        data: null,
        error: `GitHub API responded with status: ${response.status}`,
      }
    }

    const data = (await response.json()) as GistData
    return { data, error: null }
  } catch (err) {
    console.error('Error fetching gist:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to load GitHub Gist',
    }
  }
}

export default async function GitHubGist({
  gistId,
  file,
  className,
}: GitHubGistProps) {
  const { data: gistData, error } = await fetchGistData(gistId)

  if (error || !gistData) {
    return (
      <div
        className={`${styles.gistContainer} ${styles.error} ${className || ''}`}
      >
        <div className={styles.errorContent}>
          <h4>Failed to Load GitHub Gist</h4>
          <p>{error || 'Unknown error occurred'}</p>
          <p className={styles.gistInfo}>
            Gist ID: <code>{gistId}</code>
            {file && (
              <>
                <br />
                File: <code>{file}</code>
              </>
            )}
          </p>
          <a
            href={`https://gist.github.com/${encodeURIComponent(gistId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.viewOnGitHub}
          >
            View on GitHub →
          </a>
        </div>
      </div>
    )
  }

  const filesToShow = file
    ? Object.entries(gistData.files).filter(([filename]) => filename === file)
    : Object.entries(gistData.files)

  if (filesToShow.length === 0) {
    return (
      <div
        className={`${styles.gistContainer} ${styles.error} ${className || ''}`}
      >
        <div className={styles.errorContent}>
          <h4>File Not Found</h4>
          <p>
            The specified file &quot;{file}&quot; was not found in this gist.
          </p>
          <a
            href={`https://gist.github.com/${encodeURIComponent(gistId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.viewOnGitHub}
          >
            View on GitHub →
          </a>
        </div>
      </div>
    )
  }

  const highlightedEntries = await Promise.all(
    filesToShow.map(async ([filename, fileData]) => {
      const highlightedCode = await highlightCodeServer(
        fileData.content,
        fileData.language
      )
      return { filename, fileData, highlightedCode }
    })
  )

  return (
    <div className={`${styles.gistContainer} ${className || ''}`}>
      <div className={styles.gistHeader}>
        <div className={styles.gistMeta}>
          <a
            href={gistData.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.gistTitle}
          >
            {gistData.description || `Gist ${gistData.id}`}
          </a>
          {gistData.owner && (
            <div className={styles.gistOwner}>
              <a
                href={gistData.owner.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.ownerLink}
              >
                <Image
                  src={gistData.owner.avatar_url}
                  alt={gistData.owner.login}
                  className={styles.avatar}
                  width={20}
                  height={20}
                  unoptimized
                />
                {gistData.owner.login}
              </a>
            </div>
          )}
        </div>
      </div>

      {highlightedEntries.map(({ filename, fileData, highlightedCode }) => {
        const languageClass = `language-${getLanguageDisplayName(fileData.language)}`

        return (
          <div key={filename} className={styles.gistFile}>
            <div className={styles.fileHeader}>
              <div className={styles.fileInfo}>
                <span className={styles.filename}>{filename}</span>
                <span className={styles.language}>
                  {fileData.language || 'Text'}
                </span>
              </div>
              <CopyCodeButton code={fileData.content} />
            </div>
            <div className={styles.fileContent}>
              <div className={styles.codeBlock}>
                <pre className={styles.codeContent}>
                  {highlightedCode ? (
                    <code
                      className={languageClass}
                      dangerouslySetInnerHTML={{ __html: highlightedCode }}
                    />
                  ) : (
                    <code className={languageClass}>{fileData.content}</code>
                  )}
                </pre>
              </div>
            </div>
          </div>
        )
      })}

      <div className={styles.gistFooter}>
        <a
          href={gistData.html_url}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.viewOnGitHub}
        >
          View on GitHub
        </a>
      </div>
    </div>
  )
}
