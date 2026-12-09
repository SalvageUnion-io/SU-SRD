import type { ReactNode } from 'react'

/** The query's words, longest first, so a longer word wins over a word inside it. */
function termsOf(query: string): string[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return [...new Set(words)].sort((a, b) => b.length - a.length)
}

const literal = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Highlight — a search result's name with the words the reader typed marked
 * (`<mark>`, `.su-mark`): ink on the caution yellow, the browser's own
 * selection paint (K21), so a match reads as found text. Case is ignored;
 * the name keeps its own. With no query, or no match, the name as it is;
 * marked, one span, so a flex row keeps the spaces between its parts.
 */
export function Highlight({ text, query }: { text: string; query: string | undefined }): ReactNode {
  const terms = query ? termsOf(query) : []
  if (terms.length === 0) return text
  const parts = text.split(new RegExp(`(${terms.map(literal).join('|')})`, 'gi'))
  if (parts.length === 1) return text
  // One span: a name set in a flex row would drop the spaces between its parts.
  return (
    <span>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string, in order
          <mark key={i} className="su-mark">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </span>
  )
}
