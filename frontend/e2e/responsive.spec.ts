import { test, expect } from '@playwright/test'

const viewports = [
  {
    name: 'Desktop',
    width: 1440,
    height: 900,
  },
  {
    name: 'Laptop',
    width: 1280,
    height: 800,
  },
  {
    name: 'Tablet',
    width: 768,
    height: 1024,
  },
  {
    name: 'Mobile',
    width: 390,
    height: 844,
  },
]

const routes = [
  '/',
  '/datasets',
  '/integrity',
  '/outcomes',
  '/models',
  '/experiments',
  '/contribute',
  '/predict',
]

for (const viewport of viewports) {
  for (const route of routes) {
    test(
      `${viewport.name}: ${route} fits viewport`,
      async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })

        await page.goto(route)

        await expect(
          page.locator('h1').first()
        ).toBeVisible()

        await expect.poll(async () => {
          return page.evaluate(() => {
            return (
              document.documentElement.scrollWidth -
              window.innerWidth
            )
          })
        }).toBeLessThanOrEqual(2)
      }
    )
  }
}

// Authenticated research testing
test.beforeEach(async ({ context }) => {
  const token = process.env.HOUSHBIN_TEST_SESSION

  if (!token) {
    throw new Error('Test session required.')
  }

  await context.addCookies([{
    name: 'houshbin_session',
    value: token,
    url: 'http://127.0.0.1:5173',
    httpOnly: true,
    sameSite: 'Strict',
  }])
})
