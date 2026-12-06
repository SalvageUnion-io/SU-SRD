/** The characters copy may not draw in place of an icon (chrome K11, K18); `copyTerms`'s glyph rule reads them. */

/**
 * Back is `ChevronLeft` and the place's name (`BackLabel`), never an arrow
 * character; ⋯ is lucide's `Ellipsis`, never the text character. Read from
 * the source as written, so an entity (`&larr;`) counts as its character.
 */
export const BACK_GLYPHS = /←|‹|◀|&larr;|&lsaquo;|&#8592;|&#x2190;|&#8249;|&#x2039;/i
export const ELLIPSIS_GLYPH = /⋯|&#8943;|&#x22ef;/i
/** Next is `NextLabel` (`ChevronRight` and the place), never a forward arrow drawn as text. */
/** A sort or up-down mark drawn as a character: lucide's ChevronsUpDown, ChevronUp, ChevronDown (K11). */
export const SORT_GLYPHS = /↕|⇅|⇵|&#8597;|&#x2195;|&varr;/i
export const FORWARD_GLYPHS = /›|→|&rsaquo;|&rarr;|&#8250;|&#x203a;|&#8594;|&#x2192;/i
/**
 * A decorative character standing in for an icon, or for nothing (K11, K18): a
 * sparkle on a button, a warning or info sign, an emoji. A notice's icon is
 * lucide's (`TriangleAlert`, `Info`); a button says its words. Marks that carry
 * a value stay: a pip (●○), a check, a star, a die face, Discord's ▶.
 */
export const DECORATIVE_GLYPHS = /[✦✧✨⚠ℹ]|\p{Extended_Pictographic}/u
export const MEANING_MARKS = /[©®™✓✕★⚄↕›→←‹◀▶⋯]/g
