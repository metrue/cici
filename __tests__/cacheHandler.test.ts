/**
 * @jest-environment node
 */
import fs from 'fs'
import os from 'os'
import path from 'path'

describe('cache handler', () => {
  let tmp: string
  let handler: {
    get(key: string): Promise<{ value: unknown } | null>
    set(key: string, data: unknown, ctx: { tags?: string[] }): Promise<void>
    revalidateTag(tags: string | string[]): Promise<void>
  }

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cici-cache-test-'))
    jest.spyOn(os, 'tmpdir').mockReturnValue(tmp)
    jest.resetModules()
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const CacheHandler = require('../cache-handler.cjs')
    handler = new CacheHandler({})
  })

  afterEach(() => {
    jest.restoreAllMocks()
    fs.rmSync(tmp, { recursive: true, force: true })
  })

  const listing = { kind: 'FETCH', data: { body: 'posts' } }

  it('keeps fetched data', async () => {
    await handler.set('listing', listing, { tags: ['blog-index'] })
    expect((await handler.get('listing'))?.value).toEqual(listing)
  })

  it('does not keep rendered pages', async () => {
    await handler.set('/blog', { kind: 'APP_PAGE', html: '<html>' }, {})
    expect(await handler.get('/blog')).toBeNull()
  })

  it('drops fetched data once its tag is revalidated, and keeps what is fetched after', async () => {
    await handler.set('listing', listing, { tags: ['blog-index'] })
    await handler.set('other', listing, { tags: ['other'] })
    await handler.revalidateTag('blog-index')

    expect(await handler.get('listing')).toBeNull()
    expect(await handler.get('other')).not.toBeNull()

    await new Promise((resolve) => setTimeout(resolve, 5))
    await handler.set('listing', listing, { tags: ['blog-index'] })
    expect(await handler.get('listing')).not.toBeNull()
  })
})
