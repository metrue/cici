import { escapeXml, postUrl } from '../../lib/feed'

jest.mock('../../lib/runtime/provider', () => ({ getProvider: jest.fn() }))
jest.mock('../../lib/siteConfig', () => ({ getDynamicBaseUrl: jest.fn(), getSiteConfig: jest.fn() }))

describe('feed helpers', () => {
  it('escapes XML special characters', () => {
    expect(escapeXml(`Minghe's <Blog> & "more"`)).toBe('Minghe&apos;s &lt;Blog&gt; &amp; &quot;more&quot;')
  })

  it('encodes post ids into absolute URLs', () => {
    expect(postUrl('https://example.com', '从阿姆斯特丹 回到上海')).toBe(
      'https://example.com/blog/%E4%BB%8E%E9%98%BF%E5%A7%86%E6%96%AF%E7%89%B9%E4%B8%B9%20%E5%9B%9E%E5%88%B0%E4%B8%8A%E6%B5%B7'
    )
  })
})
