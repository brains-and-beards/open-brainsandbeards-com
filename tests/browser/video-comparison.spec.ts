import { expect, test } from '@playwright/test'

test('autoplay comparisons play in view and pause outside the viewport', async ({ page }) => {
  // Keep the newsletter's timed popup from covering the video controls.
  await page.route('https://brains-beards.kit.com/**/index.js', route => route.abort())
  // Browsers can report another intersection while a video remains visible.
  await page.addInitScript(() => {
    const NativeIntersectionObserver = window.IntersectionObserver
    window.IntersectionObserver = class extends NativeIntersectionObserver {
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        let lastEntries: IntersectionObserverEntry[] = []
        super((entries, observer) => {
          lastEntries = entries.filter(entry => entry.target instanceof HTMLVideoElement)
          callback(entries, observer)
        }, options)
        window.addEventListener('test:repeat-intersection', () => {
          if (lastEntries.length) callback(lastEntries, this)
        })
      }
    }
  })
  await page.goto('/blog/2026-ink-animation')

  const comparison = page.locator('.video-comparison:not(.single-video)').first()
  const videos = comparison.locator('video')
  await expect(comparison.locator('astro-island').first()).not.toHaveAttribute('ssr')
  await expect(videos).toHaveCount(2)
  expect(await videos.evaluateAll(elements => elements.every(video => video.paused))).toBe(true)
  expect(
    await videos.evaluateAll(elements => elements.every(video => video.currentTime === 0))
  ).toBe(true)
  expect(await videos.evaluateAll(elements => elements.every(video => !video.autoplay))).toBe(true)

  await comparison.scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      videos.evaluateAll(elements =>
        elements.every(video => !video.paused && video.currentTime > 0)
      )
    )
    .toBe(true)

  await page.evaluate(() => window.scrollTo(0, 0))
  await expect
    .poll(() => videos.evaluateAll(elements => elements.every(video => video.paused)))
    .toBe(true)

  await comparison.scrollIntoViewIfNeeded()
  await expect
    .poll(() => videos.evaluateAll(elements => elements.every(video => !video.paused)))
    .toBe(true)

  // A manual pause remains in effect while the video stays visible.
  expect(
    await videos.first().evaluate(video => {
      // Keep native media and visibility events from interleaving with this check.
      video.pause()
      window.dispatchEvent(new Event('test:repeat-intersection'))
      return video.paused
    })
  ).toBe(true)
  await expect(videos.first()).toHaveAttribute('controls', '')
  await expect(page.locator('.video-comparison').last().locator('video')).not.toHaveAttribute(
    'loop'
  )
})
