import { MetadataRoute } from 'next'
import { getProvider } from '@/lib/runtime/provider'
import { getDynamicBaseUrl } from '@/lib/siteConfig'
import { postUrl } from '@/lib/feed'

export const revalidate = 3600 // Revalidate every hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = await getDynamicBaseUrl()

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/memos`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
  ]

  try {
    // Get blog posts dynamically
    const client = getProvider()
    const blogPosts = await client.getBlogPosts()
    
    const blogPostPages: MetadataRoute.Sitemap = blogPosts.map((post) => ({
      url: postUrl(baseUrl, post.id),
      lastModified: new Date(post.date),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))

    return [...staticPages, ...blogPostPages]
  } catch (error) {
    console.error('Error generating sitemap:', error)
    // Return static pages only if blog posts can't be fetched
    return staticPages
  }
}