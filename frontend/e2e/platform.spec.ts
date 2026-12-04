import { test, expect } from '@playwright/test'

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

for (const route of routes) {
  test(`Page loads successfully: ${route}`, async ({ page }) => {
    const errors: string[] = []

    page.on('pageerror', error => {
      errors.push(error.message)
    })

    const response = await page.goto(route)

    expect(response?.status()).toBe(200)

    await expect(
      page.locator('h1').first()
    ).toBeVisible()

    await expect(
      page.getByText(
        'This research module is under development.'
      )
    ).toHaveCount(0)

    expect(errors).toEqual([])
  })
}

test('Dashboard retrieves research statistics', async ({ page }) => {
  const responsePromise = page.waitForResponse(
    response =>
      response.url().includes('/api/v1/overview') &&
      response.status() === 200
  )

  await page.goto('/')

  const response = await responsePromise
  const data = await response.json()

  expect(data.statistics.raw_records).toBe(165)
  expect(data.statistics.research_observations).toBe(55)
  expect(data.statistics.model_artifacts).toBe(1)

  await expect(
    page.getByText('165', { exact: true }).first()
  ).toBeVisible()
})

test('Dataset catalogue displays registered source', async ({ page }) => {
  await page.goto('/datasets')

  await expect(
    page.getByText(
      'Mendeley Refractive Surgery Dataset',
      { exact: false }
    ).first()
  ).toBeVisible()

  await expect(
    page.getByText('CC BY 4.0', { exact: false }).first()
  ).toBeVisible()
})

test('Integrity laboratory displays quarantined records', async ({ page }) => {
  await page.goto('/integrity')

  await expect(
    page.getByText('110', { exact: true }).first()
  ).toBeVisible()

  await expect(
    page.getByText('461', { exact: true }).first()
  ).toBeVisible()
})

test('Outcomes explorer displays a chart', async ({ page }) => {
  await page.goto('/outcomes')

  await expect(
    page.locator('.recharts-wrapper').first()
  ).toBeVisible()
})

test('AI laboratory displays registered models', async ({ page }) => {
  await page.goto('/models')

  await expect(
    page.locator('table').first().getByRole('cell', { name: 'Ridge', exact: true }).first()
  ).toBeVisible()

  await expect(
    page.locator('table').first().getByRole('cell', { name: 'TabPFN', exact: true }).first()
  ).toBeVisible()

  await expect(
    page.locator('table').first()
  ).toBeVisible()
})

test('Experiment explorer retrieves experiments', async ({ page }) => {
  const responsePromise = page.waitForResponse(
    response =>
      response.url().includes('/api/v1/experiments') &&
      response.status() === 200
  )

  await page.goto('/experiments')

  const response = await responsePromise
  const data = await response.json()

  expect(data.experiments).toHaveLength(3)

  await expect(
    page.getByText(
      'smile-baseline-v1',
      { exact: false }
    ).first()
  ).toBeVisible()
})

test('Synthetic CSV template downloads', async ({ page }) => {
  await page.goto('/contribute')

  const downloadPromise = page.waitForEvent('download')

  await page.locator(
    'a[href*="/contributions/template"]'
  ).first().click()

  const download = await downloadPromise

  expect(download.suggestedFilename()).toMatch(/\.csv$/i)
  expect(await download.failure()).toBeNull()
})

test('Synthetic CSV upload and validation', async ({ page }) => {
  const template = await page.request.get(
    '/api/v1/contributions/template?example=true'
  )

  expect(template.ok()).toBeTruthy()

  await page.goto('/contribute')

  await page.locator('input[type="file"]').setInputFiles({
    name: 'synthetic-test.csv',
    mimeType: 'text/csv',
    buffer: await template.body(),
  })

  await page.getByRole('checkbox').first().check()

  const validationPromise = page.waitForResponse(
    response =>
      response.url().includes('/contributions/validate') &&
      response.request().method() === 'POST'
  )

  await page.getByRole('button', {
    name: /validate/i,
  }).first().click()

  const response = await validationPromise

  expect(response.status()).toBe(200)

  const report = await response.json()

  expect(report.record_count).toBe(3)
  expect(report.passed).toBe(3)
  expect(report.invalid).toBe(0)
  expect(report.persistent_storage).toBe(false)

  await expect(
    page.getByText('3', { exact: true }).first()
  ).toBeVisible()
})

test('Prediction requires synthetic data confirmation', async ({ page }) => {
  await page.goto('/predict')

  const button = page.getByRole('button', {
    name: /generate experimental prediction/i,
  })

  await expect(button).toBeDisabled()

  await page.getByRole('checkbox').check()

  await expect(button).toBeEnabled()
})

test('Browser executes actual AI prediction', async ({ page }) => {
  await page.goto('/predict')

  await page.getByRole('checkbox').check()

  const predictionPromise = page.waitForResponse(
    response =>
      response.url().includes('/predictions/smile') &&
      response.request().method() === 'POST'
  )

  await page.getByRole('button', {
    name: /generate experimental prediction/i,
  }).click()

  const response = await predictionPromise

  expect(response.status()).toBe(200)

  const result = await response.json()

  expect(Number.isFinite(result.predicted_se_d)).toBe(true)
  expect(result.clinical_use).toBe(false)

  await expect(
    page.locator('.prediction-value')
  ).toContainText(
    Number(result.predicted_se_d).toFixed(3)
  )
})

test('Prediction reset clears model output', async ({ page }) => {
  await page.goto('/predict')

  await page.getByRole('checkbox').check()

  await page.getByRole('button', {
    name: /generate experimental prediction/i,
  }).click()

  await expect(
    page.locator('.prediction-value')
  ).toBeVisible()

  await page.getByRole('button', {
    name: /reset example/i,
  }).click()

  await expect(
    page.getByText('Awaiting inference')
  ).toBeVisible()

  await expect(
    page.getByRole('checkbox')
  ).not.toBeChecked()
})

test('Sidebar navigation opens prediction laboratory', async ({ page }) => {
  await page.goto('/')

  await page.locator('a[href="/predict"]').first().click()

  await expect(page).toHaveURL(/\/predict$/)

  await expect(
    page.getByRole('heading', {
      name: 'Experimental prediction laboratory',
    })
  ).toBeVisible()
})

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
