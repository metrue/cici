/**
 * @jest-environment node
 */
import type { Session } from 'next-auth'
import type { JWT } from 'next-auth/jwt'

describe('session callback', () => {
  const saved = { ...process.env }

  afterEach(() => {
    process.env = { ...saved }
    jest.resetModules()
  })

  async function sessionFor(username: string) {
    jest.resetModules()
    delete process.env.CICI_DIR
    delete process.env.CICI_TOKEN
    Object.assign(process.env, { CICI_REPO: 'me/blog', GITHUB_ID: 'oauth', GITHUB_SECRET: 'secret' })
    const { authOptions } = await import('@/lib/auth')
    return authOptions.callbacks!.session!({
      session: { user: {}, expires: '2999-01-01' } as Session,
      token: { username, accessToken: 'tok' } as JWT,
    } as Parameters<NonNullable<NonNullable<typeof authOptions.callbacks>['session']>>[0]) as Promise<Session>
  }

  it("tells the browser to show the owner's controls to the repo owner only", async () => {
    expect((await sessionFor('me')).canEdit).toBe(true)
    expect((await sessionFor('intruder')).canEdit).toBe(false)
  })
})
