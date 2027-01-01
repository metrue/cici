import { FEED_HEADERS, loadFeed } from '@/lib/feed'

export const revalidate = 3600

export async function GET() {
  const { baseUrl, title, description, author, entries } = await loadFeed()
  const updated = entries[0]?.date ?? new Date()

  const atomEntries = entries
    .slice(0, 20)
    .map(
      (entry) => `  <entry>
    <title>${entry.title}</title>
    <link href="${entry.link}"/>
    <id>${entry.link}</id>
    <published>${entry.date.toISOString()}</published>
    <updated>${entry.date.toISOString()}</updated>
    <summary>${entry.summary}</summary>
  </entry>`
    )
    .join('\n')

  const atom = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${title}</title>
  <subtitle>${description}</subtitle>
  <link href="${baseUrl}/atom.xml" rel="self"/>
  <link href="${baseUrl}"/>
  <updated>${updated.toISOString()}</updated>
  <id>${baseUrl}/</id>
  <author>
    <name>${author}</name>
  </author>
${atomEntries}
</feed>`

  return new Response(atom, {
    headers: { ...FEED_HEADERS, 'Content-Type': 'application/atom+xml; charset=utf-8' },
  })
}
