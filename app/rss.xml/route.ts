import { FEED_HEADERS, loadFeed } from '@/lib/feed'

export const revalidate = 3600

export async function GET() {
  const { baseUrl, title, description, entries } = await loadFeed()

  const items = entries
    .map(
      (entry) => `    <item>
      <title>${entry.title}</title>
      <link>${entry.link}</link>
      <guid isPermaLink="true">${entry.link}</guid>
      <pubDate>${entry.date.toUTCString()}</pubDate>
      <description>${entry.summary}</description>
    </item>`
    )
    .join('\n')

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${title}</title>
    <link>${baseUrl}</link>
    <description>${description}</description>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml"/>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`

  return new Response(rss, {
    headers: { ...FEED_HEADERS, 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}
