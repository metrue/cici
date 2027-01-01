import { decodeBlogContent, excerpt } from '@/lib/markdown'
import { getProvider } from '@/lib/runtime/provider'
import { getDynamicBaseUrl, getSiteConfig } from '@/lib/siteConfig'

export const FEED_ALTERNATES = {
  'application/rss+xml': '/rss.xml',
  'application/atom+xml': '/atom.xml',
}

export const FEED_HEADERS = { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' }

/** The site's identity and its posts, newest first, XML-escaped for a feed template. */
export async function loadFeed() {
  const provider = getProvider()
  const [baseUrl, site, posts] = await Promise.all([
    getDynamicBaseUrl(),
    provider.getSiteConfig(),
    provider.getBlogPosts().catch((error) => {
      console.error('Error fetching blog posts for feed:', error)
      return []
    }),
  ])
  const { title, description, author } = site ?? getSiteConfig()
  return {
    baseUrl,
    title: escapeXml(title),
    description: escapeXml(description),
    author: escapeXml(author.name),
    entries: posts
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map((post) => ({
        link: postUrl(baseUrl, post.id),
        title: escapeXml(decodeBlogContent(post.title)),
        summary: escapeXml(excerpt(post.content, 300)),
        date: new Date(post.date),
      })),
  }
}

export function postUrl(baseUrl: string, id: string): string {
  return `${baseUrl}/blog/${encodeURIComponent(id)}`
}

export function escapeXml(text: string): string {
  const entities: Record<string, string> = { '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }
  return text.replace(/[<>&'"]/g, (char) => entities[char])
}
