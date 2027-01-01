import { getBaseUrl } from '@/lib/siteConfig'

describe('getBaseUrl', () => {
  const saved = { ...process.env }

  beforeEach(() => {
    delete process.env.NEXTAUTH_URL
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL
  })

  afterEach(() => {
    process.env = { ...saved }
  })

  it('uses NEXTAUTH_URL, without a trailing slash', () => {
    process.env.NEXTAUTH_URL = 'https://blog.example.com/'
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'other.example.com'
    expect(getBaseUrl()).toBe('https://blog.example.com')
  })

  it("falls back to the Vercel project's production domain", () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'blog.example.com'
    expect(getBaseUrl()).toBe('https://blog.example.com')
  })

  it('falls back to localhost', () => {
    expect(getBaseUrl()).toBe('http://localhost:3000')
  })
})
