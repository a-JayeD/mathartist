import { Fragment, useMemo } from 'react'
import katex from 'katex'

function renderKatex(tex: string, displayMode = false): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    })
  } catch {
    return tex
  }
}

/** Render inline text containing `$...$` math and `**bold**` spans. */
function InlineSpan({ text }: { text: string }) {
  const tokens = useMemo(() => {
    const out: Array<{ kind: 'text' | 'math' | 'bold'; value: string }> = []
    // Match $...$ (non-escaped) or **...**
    const re = /(?<!\\)\$([^$]+?)(?<!\\)\$|\*\*([^*]+?)\*\*/g
    let last = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) {
        out.push({ kind: 'text', value: text.slice(last, m.index).replace(/\\\$/g, '$') })
      }
      if (m[1] !== undefined) {
        out.push({ kind: 'math', value: m[1] })
      } else if (m[2] !== undefined) {
        out.push({ kind: 'bold', value: m[2] })
      }
      last = m.index + m[0].length
    }
    if (last < text.length) {
      out.push({ kind: 'text', value: text.slice(last).replace(/\\\$/g, '$') })
    }
    return out
  }, [text])

  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.kind === 'math') {
          return (
            <span
              key={i}
              className="math-inline"
              dangerouslySetInnerHTML={{ __html: renderKatex(tok.value, false) }}
            />
          )
        }
        if (tok.kind === 'bold') {
          return <strong key={i}>{tok.value}</strong>
        }
        return <Fragment key={i}>{tok.value}</Fragment>
      })}
    </>
  )
}

interface RichMathProps {
  text: string
  inline?: boolean
  className?: string
}

/** Renders Bangla text with `$...$` KaTeX math, `**bold**`, line breaks, and `• ` bullet lists. */
export function RichMath({ text, inline = false, className = '' }: RichMathProps) {
  if (inline) {
    return (
      <span className={className}>
        <InlineSpan text={text} />
      </span>
    )
  }

  const lines = text.split('\n')
  const blocks: Array<{ kind: 'p' | 'ul'; items: string[] }> = []

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('• ') || line.startsWith('- ')) {
      const item = line.slice(2).trim()
      const prev = blocks[blocks.length - 1]
      if (prev && prev.kind === 'ul') prev.items.push(item)
      else blocks.push({ kind: 'ul', items: [item] })
    } else {
      blocks.push({ kind: 'p', items: [line] })
    }
  }

  return (
    <div className={`rt ${className}`}>
      {blocks.map((b, idx) =>
        b.kind === 'ul' ? (
          <ul key={idx}>
            {b.items.map((item, j) => (
              <li key={j}>
                <InlineSpan text={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={idx}>
            <InlineSpan text={b.items[0]} />
          </p>
        ),
      )}
    </div>
  )
}

export function MathFormula({ tex, display = true }: { tex: string; display?: boolean }) {
  const html = useMemo(() => renderKatex(tex, display), [tex, display])
  return <span dangerouslySetInnerHTML={{ __html: html }} />
}
