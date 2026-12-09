import { PAGE_MEASURE } from '../lib/pageMeasure'
import { componentsCopy } from '../messages/components'
import { Button, ChapterBand } from './index'
import { GREY_HEADER } from './referenceEntity/card/cardChrome'

/**
 * What a press of Sign in answers where this copy of the site has no Discord
 * client set (`/auth/sign-in`'s 503, `worker/routes.ts`): the offline page's
 * frame (`Offline`: the grey band, the lede, its exits) in place of a line of
 * plain text, so even a misconfigured copy reads as the site. Its one action,
 * rust, is the part that needs no account.
 */
export function SignInUnavailable() {
  return (
    <div className="su-not-found">
      <ChapterBand measure={PAGE_MEASURE} fill={GREY_HEADER}>
        {componentsCopy('signInUnavailable')}
      </ChapterBand>
      <div className="su-not-found__body su-page-body">
        <p className="su-not-found__lede">
          <strong>{componentsCopy('signInUnavailableLead')}</strong>{' '}
          {componentsCopy('signInUnavailableBody')}
        </p>
        <div className="su-offline__exits">
          <Button href="/reference/" variant="primary">
            {componentsCopy('signInUnavailableReference')}
          </Button>
          <Button href="/" variant="ghost">
            {componentsCopy('offlineHome')}
          </Button>
        </div>
      </div>
    </div>
  )
}
