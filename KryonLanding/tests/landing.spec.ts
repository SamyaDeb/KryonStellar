import { expect, test } from '@playwright/test'

test('the demo starts at the loader and keyboard input cancels it', async ({ page }) => {
  await page.goto('/?demo')
  await expect(page.locator('.loader')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.loader')).toHaveCount(0)
  await expect(page.locator('h1')).toBeInViewport()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})

test('the phone shows the complete K without waiting for motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#home')
  const mark = () =>
    page.locator('.hero-art canvas').evaluate((el: HTMLCanvasElement) => {
      const ctx = el.getContext('2d')!
      // Stem, both arms, and both open spaces at the held 8.18 s frame.
      const points = [
        [716, 423],
        [779, 351],
        [779, 423],
        [779, 388],
        [746, 425],
      ]
      return points.map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[0] > 160)
    })
  await expect.poll(mark).toEqual([true, true, true, false, false])
})

test('the hero leads into Benefits and the film follows scroll direction', async ({ page }) => {
  await page.goto('/#home')
  const seek = async (selector: string, fraction: number) => {
    await page.locator(selector).evaluate((el, p) => {
      const { top, height } = el.getBoundingClientRect()
      window.scrollTo({
        top: scrollY + top + (height - el.firstElementChild!.clientHeight) * p,
        behavior: 'instant',
      })
    }, fraction)
  }
  // The lower screen is white when the phone is open, then the hand
  // fills that space as the display contracts onto the index finger.
  const phone = () =>
    page
      .locator('.hero-art canvas')
      .evaluate((el: HTMLCanvasElement) => el.getContext('2d')!.getImageData(789, 553, 1, 1).data[0])
  await seek('.hero', 0.03)
  await expect.poll(phone).toBeGreaterThan(180)
  await seek('.hero', 0.32)
  await expect.poll(phone).toBeLessThan(55)
  await seek('.hero', 0.03)
  await expect.poll(phone).toBeGreaterThan(180)
  await seek('.hero', 1)
  await expect(page.locator('.hero + #benefits h2')).toBeInViewport()
  await expect(page.locator('#benefits + .film')).toHaveCount(1)
  await expect(page.locator('#how, .comparison')).toHaveCount(0)
  await expect(page.locator('#benefits .intro')).toHaveCSS('opacity', '1')
  // The lit platform passes this pixel in the close shot. Revisit it
  // after reversing the animation to verify the image itself.
  const platform = () =>
    page
      .locator('.film canvas')
      .evaluate((el: HTMLCanvasElement) => el.getContext('2d')!.getImageData(804, 689, 1, 1).data[0])
  await seek('.film', 0.724)
  await expect.poll(platform).toBeGreaterThan(228)
  await seek('.film', 0.19)
  await expect.poll(platform).toBeLessThan(95)
  await seek('.film', 0.724)
  await expect.poll(platform).toBeGreaterThan(228)
  await expect(page.locator('.dashboard')).toHaveCSS('opacity', '0')
})

test('the trader reviews transition to a moving burst, reverse, and reveal Launch App', async ({ page }) => {
  await page.goto('/#reviews')
  const seek = (p: number) =>
    page.locator('#reviews').evaluate((el, fraction) => {
      const { top, height } = el.getBoundingClientRect()
      window.scrollTo({
        top: scrollY + top + (height - el.firstElementChild!.clientHeight) * fraction,
        behavior: 'instant',
      })
    }, p)
  const launch = page.locator('footer').getByRole('link', { name: 'Launch App' })
  const sparks = page.locator('.tunnel canvas')
  const sample = () =>
    sparks.evaluate((canvas: HTMLCanvasElement) => {
      const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, 100).data
      let lit = 0
      for (let i = 2; i < pixels.length; i += 4) if (pixels[i] > 185) lit++
      return lit
    })
  await seek(0.44)
  await expect(page.locator('.review-cards')).toHaveCSS('opacity', '1')
  await expect(page.locator('.review-heading h2')).toContainText('Built for traders')
  await expect(page.locator('.review-cards article')).toHaveCount(6)
  await expect(page.locator('.review-cards small', { hasText: 'Example review' })).toHaveCount(6)
  await expect(page.locator('.review-cards span', { hasText: '★★★★★' })).toHaveCount(6)
  await expect(page.locator('.tunnel')).toHaveCSS('opacity', '0')
  await expect(launch).toBeHidden()
  await seek(1)
  await expect(launch).toBeInViewport()
  await expect(page.locator('.final-message h2 span').last()).toHaveCSS('opacity', '1')
  await expect.poll(sample).toBeGreaterThan(200)
  const initial = await sample()
  await expect.poll(sample).not.toBe(initial)
  await seek(0.39)
  await expect(page.locator('.reviews')).toHaveCSS('opacity', '1')
  await expect.poll(sample).toBe(0)
  await seek(1)
  const appUrl = await page
    .locator('header > .btn')
    .evaluate((el: HTMLAnchorElement) => el.href)
  expect(new URL(appUrl).pathname).toBe('/trade/XLM-PERP')
  await expect(launch).toHaveAttribute('href', /\/trade\/XLM-PERP$/)
  await page.route(appUrl, (route) => route.fulfill({ body: 'Trading terminal' }))
  await launch.click()
  await expect(page).toHaveURL(appUrl)
})

test('the phone shows the final burst and keeps the right figure at the edge', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#footer')
  await expect(page.locator('.tunnel')).toHaveCSS('opacity', '1')
  await expect(page.locator('footer').getByRole('link', { name: 'Launch App' })).toBeInViewport()
  await page.locator('#reviews').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await expect(page.locator('.reviews')).toHaveCSS('opacity', '1')
  const right = await page.locator('.crowd .near').evaluate((el) => el.getBoundingClientRect().right)
  expect(right).toBeGreaterThanOrEqual(390)
})

test('the phone menu supports keyboard access', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#home')
  const toggle = page.getByRole('button', { name: 'Toggle navigation' })
  await toggle.focus()
  await page.keyboard.press('Enter')
  const docs = page.getByRole('navigation').getByRole('link', { name: 'Docs' })
  await expect(docs).toBeVisible()
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Trade' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

test('reduced motion shows the benefits and both ending scenes without playback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?demo')
  await expect(page.locator('.loader')).toHaveCount(0)
  await expect(page.locator('#benefits article:visible')).toHaveCount(5)
  await expect(page.locator('.program')).toHaveAttribute('href', '#benefits')
  await page.locator('.program').click()
  await expect(page.locator('#benefits h2')).toBeInViewport()
  await expect(page.locator('video[src]')).toHaveCount(0)
  await expect(page.locator('.reviews')).toHaveCSS('opacity', '1')
  await expect(page.locator('.tunnel')).toHaveCSS('opacity', '1')
  for (const width of [320, 390, 768, 850, 851, 1024, 1280, 1512, 1920]) {
    await page.setViewportSize({ width, height: 850 })
    const overflow = await page
      .locator(
        'header,.hero-title,.stats,.hero-text,.tiles,.dash-space,.platforms,.logos,.final-message',
      )
      .evaluateAll((nodes) =>
        nodes
          .filter((node) => {
            const bounds = node.getBoundingClientRect()
            return bounds.left < -1 || bounds.right > window.innerWidth + 1
          })
          .map((node) => node.className),
      )
    expect(overflow, 'viewport ' + width).toEqual([])
  }
})

test.describe('high-density artwork', () => {
  test.use({ deviceScaleFactor: 2, viewport: { width: 1460, height: 837 } })
  test('renders every scene at device resolution and resizes for a phone', async ({ page }) => {
    await page.goto('/#home')
    const sizes = () =>
      page
        .locator('canvas')
        .evaluateAll((nodes) =>
          nodes.map((el) => [el.width, el.height, el.clientWidth, el.clientHeight]),
        )
    await expect.poll(sizes).toEqual(Array.from({ length: 3 }, () => [2920, 1674, 1460, 837]))
    await page.setViewportSize({ width: 390, height: 844 })
    await expect
      .poll(async () =>
        (await sizes()).every(
          ([w, h, cssW, cssH]) => cssW === 390 && cssH > 300 && w === cssW * 2 && h === cssH * 2,
        ),
      )
      .toBe(true)
  })
})

test('the trader replay jumps directly to the animation and stops on input', async ({ page }) => {
  await page.goto('/?demo=trader')
  await expect(page.locator('.loader')).toHaveCount(0)
  await expect(page.locator('.film canvas')).toBeInViewport({ ratio: 0.96 })
  const depth = () => page.locator('.film').evaluate((el) => -el.getBoundingClientRect().top)
  await expect.poll(depth).toBeGreaterThan(70)
  await page.keyboard.press('Escape')
  const atStop = await depth()
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  expect(await depth()).toBe(atStop)
})

test('the ending replay also starts on a phone and stops on manual input', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?demo=ending')
  await expect(page.locator('.loader')).toHaveCount(0)
  const depth = () => page.locator('#reviews').evaluate((el) => -el.getBoundingClientRect().top)
  await expect.poll(depth).toBeGreaterThan(80)
  await page.keyboard.press('Escape')
  const stopped = await depth()
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  expect(await depth()).toBe(stopped)
})

test('Kryon links to the terminal and labels testnet and sample data', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#home')
  await expect(page).toHaveTitle(/Kryon Protocol/)
  await expect(page.locator('h1')).toHaveText('Trade XLM perpetuals on Stellar')
  await expect(page.locator('.program')).toContainText('Stellar Testnet')
  await expect(page.locator('#root')).not.toContainText(/test USDC|test funds|demo account/i)
  expect((await page.locator('#root').innerText()).match(/testnet/gi)).toHaveLength(1)
  await expect(page.locator('.t-feed')).toHaveText(process.env.LANDING_URL ? /(Live|Sample) order book/ : 'Sample order book')
  await expect(page.locator('.hero-actions .primary')).toHaveAttribute('href', /\/trade\/XLM-PERP$/)
  await expect(page.locator('.hero-actions .glass')).toHaveAttribute('href', /\/docs$/)
  await expect(page.locator('nav .btn')).toHaveText('Docs')
  await expect(page.locator('nav .btn')).toHaveAttribute('href', /\/docs$/)
  await expect(page.locator('nav')).not.toContainText(/GitHub|\d/)
  await expect(page.locator('nav a')).toHaveText(['Trade', 'Markets', 'Portfolio', 'Activity', 'Docs'])
  for (const [name, path] of [
    ['Trade', '/trade/XLM-PERP'],
    ['Markets', '/markets'],
    ['Portfolio', '/portfolio'],
    ['Activity', '/dashboard'],
  ])
    await expect(page.locator('nav a', { hasText: name })).toHaveAttribute('href', new RegExp(path + '$'))
  await expect(page.locator('body')).not.toContainText(/FXIFY|Get Funded|prop firm|\bNaN\b/i)
  await expect(page.locator('a[href*="futureify"]')).toHaveCount(0)
  await expect.poll(() => page.locator('img').evaluateAll(images =>
    images.every(image => image.complete && image.naturalWidth > 0)
  )).toBe(true)
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 390, 851, 1512]) {
    await page.setViewportSize({ width, height: 850 })
    const heights = await page.locator('.stats dt').evaluateAll(items =>
      items.map(item => item.clientHeight)
    )
    expect(new Set(heights).size).toBe(1)
  }
})

test('the terminal shows a two-sided order book that keeps moving', async ({ page }) => {
  await page.goto('/#home')
  await page.locator('.terminal').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await expect(page.locator('.dashboard')).toHaveCSS('opacity', '1')
  await expect(page.locator('.ask .t-row')).toHaveCount(10)
  await expect(page.locator('.bid .t-row')).toHaveCount(10)
  const numbers = (selector: string) =>
    page.locator(selector).evaluateAll((nodes) => nodes.map((node) => Number(node.textContent)))
  // One side at a time could straddle an update, so read both together.
  const book = await page.locator('.t-levels').evaluate((el) => {
    const read = (s: string) => [...el.querySelectorAll(s)].map((b) => Number(b.textContent))
    return { asks: read('.ask b'), bids: read('.bid b') }
  })
  expect(Math.min(...book.asks)).toBeGreaterThan(Math.max(...book.bids))
  expect(book.asks).toEqual([...book.asks].sort((a, b) => b - a))
  expect(book.bids).toEqual([...book.bids].sort((a, b) => b - a))
  expect(await numbers('.t-candles .now')).toHaveLength(1)
  const before = await page.locator('.t-levels').innerText()
  await expect.poll(() => page.locator('.t-levels').innerText()).not.toBe(before)
  await page.getByRole('button', { name: 'Trades' }).click()
  await expect(page.locator('.t-tape .t-row').first()).toBeVisible()
})

test('the integrated homepage opens the trading terminal and returns home', async ({ page }) => {
  test.skip(!process.env.LANDING_URL, 'Requires the Next.js client')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('header > .btn').click()
  await expect(page).toHaveURL(/\/trade\/XLM-PERP$/)
  await page.getByRole('link', { name: 'KRYON', exact: true }).click()
  await expect(page.locator('.program')).toContainText('Stellar Testnet')
})
