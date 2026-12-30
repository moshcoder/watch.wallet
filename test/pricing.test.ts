import { describe, expect, test } from 'bun:test'
import { dollars, planConfig, PRODUCTS } from '../src/plans.ts'
import { createApp } from '../src/server.ts'

// Signed out, /pricing and /plans read no table: a store that knows no session is enough.
const store = { session: async () => null }
const plans = planConfig({ COINPAY_API_KEY: 'cp_key', COINPAY_BUSINESS_ID: 'biz', COINPAY_WEBHOOK_SECRET: 'whsec', COINPAY_API_URL: 'https://coinpay.test' })
const app = createApp({ store, key: 'k'.repeat(40), plans } as unknown as Parameters<typeof createApp>[0])
const headers = { host: 'watch.wallet', 'x-forwarded-proto': 'https', 'x-moshpit-name': 'watch.wallet' }

describe('/pricing, signed out', () => {
  test('/pricing and /pricing/ answer a 302 to /plans', async () => {
    for (const p of ['/pricing', '/pricing/']) {
      const r = await app.request(p, { headers })
      expect(r.status).toBe(302)
      expect(r.headers.get('location')).toBe('/plans')
    }
  })

  test('/plans shows what is free, both prices from PRODUCTS, and the way to buy', async () => {
    const r = await app.request('/plans', { headers })
    expect(r.status).toBe(200)
    const html = await r.text()
    expect(html).toContain('<h3>Free</h3><p class="price">$0</p>')
    expect(html).toContain('<li>3 watches</li>')
    expect(dollars(PRODUCTS.month.cents)).toBe('$5')
    expect(dollars(PRODUCTS.year.cents)).toBe('$39')
    expect(html).toContain(`${dollars(PRODUCTS.month.cents)}<span class="muted">/30 days</span>`)
    expect(html).toContain(`or ${dollars(PRODUCTS.year.cents)} a year`)
    expect(html).toContain('href="/signin?next=/plans">Get Watcher</a>')
  })
})
