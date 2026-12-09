---
paths:
  - 'apps/web/src/lib/ogCard.ts'
  - 'apps/web/src/worker/referenceOgImage.ts'
  - 'apps/web/src/components/islands/OgCardIsland.tsx'
  - 'apps/web/src/components/compositions/OgCard*'
  - 'apps/web/src/components/compositions/ogCardText.ts'
  - 'apps/web/src/components/atoms/ChapterBand*'
---

# srd social preview images (og:image)

- An entity page's `og:image` is `OgCard`, built from its own parts
  by `ogCardForEntity`; `apps/web/src/lib/ogCard.ts` (`ogCardFor`, `ogMetaFor`,
  `ogImagePath`) is where the island, the Worker and pages agree. A page
  names `/{schemaId}/{itemId}.og.png` (a pattern's is
  `…/pattern/{patternId}.og.png`); no file is built there.
- The Worker draws it on that miss (`apps/web/src/worker/referenceOgImage.ts`):
  Browser Rendering screenshots `/og-card/` at 1200×630, cached per deploy,
  capped by `OG_RENDER_LIMIT`. Past the cap, without the secrets, or on a
  failed render it answers the default `public/og-image.png` (`BrandCard` at
  `/og-card?brand`), uncached. The build runs no browser.
- `og:title` names it and its kind, `og:description` its stats and summary,
  `theme-color` the band's tone. Every entity's `og:image` is its card
  (`entityPageHead`); with art, the art stands in the card's right column
  (`OG_ART_WIDTH`), and `OgCardIsland` marks the card ready once it decodes.
