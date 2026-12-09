import { describe, expect, test } from 'bun:test'
import { ASSET_RENDER_WIDTHS } from 'salvageunion-reference/assetDerivatives'
import { heroImageSizes } from '../cardImageSizes'
import { heroArtZoom } from '../heroArtCrop'
import { HERO_ART_CROP } from '../heroArtCrop.data'

describe('heroImageSizes', () => {
  test('uncropped art asks for its slot', () => {
    expect(heroImageSizes('https://assets.salvageunion.io/chassis/not-measured.webp')).toBe(
      '(width >= 64rem) 560px, 100vw'
    )
  })

  test('cropped art asks for its slot times the crop zoom', () => {
    const w = HERO_ART_CROP['chassis/mule']?.[2] ?? 1
    expect(heroArtZoom('https://assets.salvageunion.io/chassis/mule.webp')).toBeCloseTo(1 / w, 6)
    expect(heroImageSizes('https://assets.salvageunion.io/chassis/mule.webp')).toBe(
      `(width >= 64rem) ${Math.round(560 / w)}px, ${Math.round(100 / w)}vw`
    )
  })

  test('the derivatives reach 1760w, a 2x slot', () => {
    expect([...ASSET_RENDER_WIDTHS]).toEqual([440, 880, 1760])
  })
})
