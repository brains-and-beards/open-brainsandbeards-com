import { type Locator, type Page, expect, test } from '@playwright/test'

const tolerance = 2
type Box = { x: number; y: number; width: number; height: number }

async function box(locator: Locator): Promise<Box> {
  await expect(locator).toBeVisible()
  return locator.evaluate(element => element.getBoundingClientRect().toJSON())
}

function below(upper: Box, lower: Box) {
  expect(lower.y, 'elements must not overlap vertically').toBeGreaterThanOrEqual(
    upper.y + upper.height - tolerance
  )
}

function beside(left: Box, right: Box) {
  expect(right.x, 'elements must not overlap horizontally').toBeGreaterThanOrEqual(
    left.x + left.width - tolerance
  )
}

async function contained(container: Locator, children: Locator) {
  const parent = await box(container)
  const bounds = await children.evaluateAll(elements =>
    elements.map(element => element.getBoundingClientRect().toJSON())
  )
  expect(bounds.length, 'the region must contain layout elements').toBeGreaterThan(0)
  for (const child of bounds) {
    expect(child.width).toBeGreaterThan(0)
    expect(child.height).toBeGreaterThan(0)
    expect(child.x).toBeGreaterThanOrEqual(parent.x - tolerance)
    expect(child.x + child.width).toBeLessThanOrEqual(parent.x + parent.width + tolerance)
    expect(child.y).toBeGreaterThanOrEqual(parent.y - tolerance)
    expect(child.y + child.height).toBeLessThanOrEqual(parent.y + parent.height + tolerance)
  }
}

// Validate every rendered card, including a partially filled final row. Content
// can grow without changing the expected number of rows or the page height.
async function columns(items: Locator, count: number) {
  const bounds: Box[] = await items.evaluateAll(elements =>
    elements.map(element => element.getBoundingClientRect().toJSON())
  )
  expect(bounds.length).toBeGreaterThanOrEqual(count)
  for (const [index, current] of bounds.entries()) {
    expect(current.width).toBeGreaterThan(0)
    expect(current.height).toBeGreaterThan(0)
    if (index % count !== 0) {
      const previous = bounds[index - 1]
      expect(Math.abs(current.y - previous.y), 'row tops align').toBeLessThanOrEqual(tolerance)
      expect(Math.abs(current.width - previous.width), 'column widths match').toBeLessThanOrEqual(
        tolerance
      )
      beside(previous, current)
    }
    if (index >= count) {
      const above = bounds[index - count]
      below(above, current)
      expect(Math.abs(current.x - above.x), 'columns align').toBeLessThanOrEqual(tolerance)
    }
  }
}

async function imageReady(image: Locator) {
  await expect(image).toBeVisible()
  await image.evaluate(async element => {
    const image = element as HTMLImageElement
    image.loading = 'eager'
    await image.decode()
  })
}

async function noOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth
  }))
  expect(dimensions.document, 'page must not scroll horizontally').toBeLessThanOrEqual(
    dimensions.viewport + 1
  )
}

async function open(page: Page, path: string, destination?: RegExp) {
  const response = await page.goto(path, { waitUntil: 'domcontentloaded' })
  expect(response?.ok()).toBe(true)
  // Static builds use a redirect document; its fonts can resolve during navigation.
  if (destination) await page.waitForURL(destination, { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => document.fonts.ready)
}

test.use({ reducedMotion: 'reduce' })

test.beforeEach(async ({ page }) => {
  // Keep the decorative hero consistent without depending on its random variant.
  await page.addInitScript(() => {
    Math.random = () => 0
  })
})

test('shared typography, navigation, and footer fit the page', async ({ page }) => {
  await open(page, '/')
  await expect(page.locator('body')).toHaveCSS('font-family', /^['"]?Neutrif['"]?$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS(
    'font-family',
    /^['"]?Recoleta['"]?$/
  )
  await expect(page.locator('body')).toHaveCSS('color', 'rgb(45, 45, 45)')
  expect(await page.evaluate(() => document.fonts.check('16px Neutrif'))).toBe(true)
  expect(await page.evaluate(() => document.fonts.check('40px Recoleta'))).toBe(true)

  const navigation = page.getByRole('navigation', { name: 'Primary navigation' })
  const menu = navigation.locator('.menu').first()
  const logo = menu.getByRole('link', { name: 'Brains & Beards home' })
  if (page.viewportSize()!.width < 1200) {
    const toggle = navigation.getByRole('button', { name: 'Open navigation menu' })
    beside(await box(logo), await box(toggle))
    await expect(navigation.locator('.menu-links')).toBeHidden()
    await toggle.click()
    const overlay = navigation.locator('#mobile-menu')
    await expect(overlay).toBeVisible()
    await contained(overlay, overlay.locator('a, button'))
    const links = overlay.locator('.mobile-menu-link a')
    for (let index = 1; index < (await links.count()); index++) {
      below(await box(links.nth(index - 1)), await box(links.nth(index)))
    }
    await navigation.getByRole('button', { name: 'Close navigation menu' }).click()
    await expect(overlay).toBeHidden()
    await expect(toggle).toBeFocused()
  } else {
    await expect(navigation.locator('[data-menu-open]')).toBeHidden()
    beside(await box(logo), await box(menu.locator('.menu-links')))
    beside(await box(menu.locator('.menu-links')), await box(menu.locator('.menu-estimate-link')))
    await contained(menu, menu.locator('a'))
  }

  const footer = page.locator('#footer')
  await contained(footer, footer.locator('.col'))
  if (page.viewportSize()!.width <= 690) await columns(footer.locator('.col'), 1)
  else {
    const columns = footer.locator('.col')
    for (let index = 1; index < (await columns.count()); index++) {
      beside(await box(columns.nth(index - 1)), await box(columns.nth(index)))
    }
  }
  await noOverflow(page)
})

test('home hero and services preserve their responsive composition', async ({ page }) => {
  await open(page, '/')
  const mobile = page.viewportSize()!.width <= 690
  const hero = page.locator('.homepage-hero')
  const image = hero.locator('.hero-image:visible')
  await expect(image).toHaveCount(1)
  await imageReady(image)
  await expect(hero).toHaveCSS('background-color', 'rgb(255, 222, 26)')
  const copy = hero.locator('.left-col')
  if (mobile) {
    below(await box(hero.locator('h1')), await box(image))
    below(await box(image), await box(copy.locator('.about-us').first()))
    below(await box(copy.locator('.about-us').last()), await box(copy.locator('.hero-action')))
  } else {
    const artworkColumn = hero.locator('.hero-right-col')
    const artworkBounds = await box(artworkColumn)
    const headerBounds = await box(hero.locator('.header .header'))
    expect(artworkBounds.width, 'hero artwork must leave room for the text column').toBeLessThanOrEqual(
      headerBounds.width * 0.6 + tolerance
    )
    // The artwork intentionally extends into the column's padding.
    beside(await box(copy.locator('.about-us').first()), await box(image))
  }
  await contained(hero, hero.locator('h1, .hero-action, .hero-image:visible'))
  await columns(page.locator('.homepage-services .serviceContainer'), mobile ? 1 : 4)
  await expect(page.locator('.homepage-ai-stand')).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)'
  )
  await noOverflow(page)
})

test('projects redirect and cards preserve image and copy layouts', async ({ page }) => {
  await open(page, '/projects/', /\/#projects$/)
  await expect(page).toHaveURL(/\/#projects$/)
  const mobile = page.viewportSize()!.width <= 690
  const featured = page.locator('.project-card--featured')
  const image = featured.locator('.project-card__image')
  await imageReady(image)
  const copy = featured.locator('.project-card__copy')
  if (mobile) below(await box(image), await box(copy))
  else beside(await box(copy), await box(image))
  await columns(page.locator('.featured-projects .project-card'), mobile ? 1 : 2)
  await columns(page.locator('.project-list .project-card'), 1)

  for (const card of await page.locator('.project-card').all()) {
    const artwork = card.locator('.project-card__image')
    await imageReady(artwork)
    await contained(card, card.locator('.project-card__image, .project-card__copy'))
    if (await card.evaluate(element => element.classList.contains('project-card--compact'))) {
      if (mobile) below(await box(artwork), await box(card.locator('.project-card__copy')))
      else beside(await box(artwork), await box(card.locator('.project-card__copy')))
    }
    await expect(card.locator('.project-card__logo img')).toHaveCSS('height', '22px')
  }
  await noOverflow(page)
})

test('case study keeps a centred reading column and contained testimonials', async ({ page }) => {
  await open(page, '/projects/manomano/')
  const article = page.locator('#case-study')
  const hero = article.locator('.heading-pic')
  await imageReady(hero)
  await contained(article, hero)
  await contained(article, article.locator(':scope > p, :scope > ul, .outcome-image'))
  const paragraph = await box(article.locator(':scope > p').first())
  const bounds = await box(article)
  expect(
    Math.abs(paragraph.x + paragraph.width / 2 - bounds.x - bounds.width / 2)
  ).toBeLessThanOrEqual(tolerance)
  expect(paragraph.width).toBeLessThanOrEqual(800 + tolerance)

  for (const testimonial of await article.locator('.testimonial').all()) {
    const portrait = testimonial.locator('.photo img')
    await imageReady(portrait)
    const photo = await box(portrait)
    const section = await box(testimonial)
    expect(Math.abs(photo.x + photo.width / 2 - section.x - section.width / 2)).toBeLessThanOrEqual(
      tolerance
    )
    below(photo, await box(testimonial.locator('.quote')))
    below(await box(testimonial.locator('.quote')), await box(testimonial.locator('.who')))
    await contained(testimonial, testimonial.locator('img, .quote, .who'))
    await expect(testimonial.locator('.quote')).toHaveCSS('text-align', 'center')
    await expect(portrait).toHaveCSS('border-top-left-radius', '76px')
  }
  await noOverflow(page)
})

test('about grids and every team card fit without depending on team size', async ({ page }) => {
  await open(page, '/about-us/')
  const mobile = page.viewportSize()!.width <= 760
  const hero = page.locator('.hero-grid')
  const photo = hero.locator('.founders-photo')
  await imageReady(photo)
  if (mobile) below(await box(hero.locator('.intro')), await box(photo))
  else beside(await box(hero.locator('.intro')), await box(photo))
  await columns(page.locator('.people-grid > [data-team-member]'), mobile ? 1 : 2)
  for (const person of await page.locator('.people-grid > [data-team-member]').all()) {
    const portrait = person.locator('.person-portrait')
    await imageReady(portrait)
    const bio = person.locator(':scope > div')
    beside(await box(portrait), await box(bio))
    await contained(person, person.locator('.person-portrait, h3, p'))
    await expect(portrait).toHaveCSS('object-fit', 'cover')
  }
  await columns(page.locator('.video-grid .video-card'), mobile ? 1 : 2)
  await contained(page.locator('.video-grid'), page.locator('.video-grid iframe'))
  await noOverflow(page)
})

test('blog listing adapts to current posts without fixing titles or totals', async ({ page }) => {
  await open(page, '/blog/')
  const mobile = page.viewportSize()!.width <= 690
  await columns(page.locator('.header-subtitle .one-third'), mobile ? 1 : 3)
  const featured = page.locator('.first-post')
  const image = featured.locator('.blog-image')
  if (await image.count()) {
    await imageReady(image)
    if (mobile) below(await box(image), await box(featured.locator('.blurb')))
    else beside(await box(image), await box(featured.locator('.blurb')))
  }
  await contained(featured, featured.locator('.blog-image, .blurb'))
  await columns(page.locator('#posts-list > .blogpost-preview'), mobile ? 1 : 3)
  for (const card of await page.locator('#posts-list > .blogpost-preview').all()) {
    const thumbnail = card.locator('.post-container > img').first()
    if (await thumbnail.count()) {
      await imageReady(thumbnail)
      const bounds = await box(thumbnail)
      expect(Math.abs(bounds.width / bounds.height - 8 / 5)).toBeLessThan(0.02)
    }
    await contained(
      card,
      card.locator('.blog-list-item-title, .author-container-list, .blog-list-item-date')
    )
    await expect(card.locator('.blog-list-item-title')).toHaveCSS(
      '-webkit-line-clamp',
      mobile ? 'none' : '2'
    )
  }
  const pagination = page.getByRole('navigation', { name: 'Blog pagination' })
  await contained(pagination, pagination.locator('a:visible'))
  if (mobile) {
    await expect(pagination.locator('.page-links')).toBeHidden()
    await columns(pagination.locator('a.button'), 1)
  } else {
    await expect(pagination.locator('.page-links')).toBeVisible()
    beside(
      await box(pagination.locator('a.button').first()),
      await box(pagination.locator('.page-links'))
    )
  }
  await noOverflow(page)
})

test('blog article contains rich content and lays out whichever related posts are selected', async ({
  page
}) => {
  // A stable rich-content fixture, independent of the latest post and its neighbours.
  await open(page, '/blog/component-testing-with-graphql/')
  const article = page.locator('.blog-body')
  const image = article.locator('.main-blog-image')
  await imageReady(image)
  await contained(article, image)
  const column = article.locator(':scope > .narrow-column')
  const bounds = await box(column)
  expect(bounds.width).toBeLessThanOrEqual(800 + tolerance)
  const parent = await box(article)
  expect(Math.abs(bounds.x + bounds.width / 2 - parent.x - parent.width / 2)).toBeLessThanOrEqual(
    tolerance
  )
  await contained(column, column.locator('pre, .written-by-container'))
  await expect(column.locator('pre').first()).toHaveCSS('overflow-x', 'auto')
  await columns(
    page.locator('.more-stories .blogpost-preview'),
    page.viewportSize()!.width <= 690 ? 1 : 2
  )
  await contained(page.locator('.estimateProject'), page.locator('.newsletter-content'))
  await noOverflow(page)
})

test('related stories align with the article across mobile and tablet breakpoints', async ({
  page
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Extra widths only need one browser project')
  for (const width of [320, 390, 690, 691, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    await open(page, '/blog/component-testing-with-graphql/')
    const article = await box(page.locator('.blog-body > .narrow-column'))
    const related = page.locator('.related-stories-container')
    const bounds = await box(related)
    expect(Math.abs(bounds.x - article.x), `left edges align at ${width}px`).toBeLessThanOrEqual(
      tolerance
    )
    expect(Math.abs(bounds.width - article.width), `widths match at ${width}px`).toBeLessThanOrEqual(
      tolerance
    )
    const cards = related.locator('.blogpost-preview')
    await columns(cards, width <= 690 ? 1 : 2)
    await contained(related, cards)
    await noOverflow(page)
  }
})

test('main layouts stay within narrow and tablet viewports', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Extra widths only need one browser project')
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 1000 })
    for (const path of [
      '/',
      '/about-us/',
      '/blog/',
      '/projects/manomano/',
      '/blog/component-testing-with-graphql/'
    ]) {
      await test.step(`${path} at ${width}px`, async () => {
        await open(page, path)
        await noOverflow(page)
        await contained(page.locator('body'), page.getByRole('heading', { level: 1 }))
      })
    }
  }
})
