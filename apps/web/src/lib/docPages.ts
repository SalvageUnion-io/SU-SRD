/**
 * The site's own pages every page foot and menu links to: the reference
 * pages' footer, the app's footer, phone drawer and account menu, and the
 * account menu on the reference pages all read these. Root-relative: they are
 * pages of this origin, whichever deployment served it.
 */
export const DOC_PAGES = {
  changelog: { label: 'Changelog', href: '/changelog/' },
  api: { label: 'API', href: '/api/' },
  discord: { label: 'Discord', href: '/bot/' },
  about: { label: 'About', href: '/about/' },
  /** The one privacy policy the site publishes: accounts, Games and the bot. */
  privacy: { label: 'Privacy', href: '/bot/privacy/' },
} as const

/**
 * The site's own pages in the one order every list of them keeps (the page
 * foot, the phone drawer): what the site is, what changed, its two other
 * surfaces, then the policy.
 */
export const SITE_LINKS = [
  DOC_PAGES.about,
  DOC_PAGES.changelog,
  DOC_PAGES.discord,
  DOC_PAGES.api,
  DOC_PAGES.privacy,
]

/**
 * The one of {@link SITE_LINKS} `pathname` is on or under, the deepest where
 * two nest: the policy at `/bot/privacy/` is Privacy's page, not Discord's.
 */
export function siteLinkAt(pathname: string): (typeof SITE_LINKS)[number] | undefined {
  return SITE_LINKS.filter((link) => pathname.startsWith(link.href.replace(/\/$/, ''))).sort(
    (a, b) => b.href.length - a.href.length
  )[0]
}

/** "Buy the game": Leyline Press's store, the Union bar's one link off the site. */
export const BUY_HREF = 'https://leyline.press/collections/salvage-union'
