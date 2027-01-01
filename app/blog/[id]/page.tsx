import { PostView, PostActions } from './component'
import { BlogPostContent } from '@/components/BlogPostContent'
import { getProvider } from '@/lib/runtime/provider'
import BlogDiscussions from '@/components/BlogDiscussions'
import {
  normalizeBlogContent,
  parseContentSegments,
  enrichSegmentsWithDimensions,
  decodeBlogContent,
  excerpt,
  type EnrichedContentSegment,
} from '@/lib/markdown'
import { resolveImageDimensions } from '@/lib/imageDimensions.server'
import { isAuthorizedToWrite } from '@/lib/runtime/authz'
import { FEED_ALTERNATES } from '@/lib/feed'
import type { Metadata, ResolvingMetadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'

type PageProps = { params: Promise<{ id: string }> }

// Reads use the anonymous provider: the content repo is public (see
// lib/runtime/config.ts). Writes (edit/delete) run client-side with the
// visitor's OAuth token.
const getPost = cache(async (id: string) => {
  const post = await getProvider().getBlogPost(decodeBlogContent(id))
  if (!post || (post.status === 'draft' && !(await isAuthorizedToWrite()))) notFound()
  return { ...post, title: decodeBlogContent(post.title) }
})

export async function generateMetadata({ params }: PageProps, parent: ResolvingMetadata): Promise<Metadata> {
  const post = await getPost((await params).id)
  const { openGraph } = await parent
  const url = `/blog/${encodeURIComponent(post.id)}`
  return {
    title: post.title,
    description: excerpt(post.content, 160),
    alternates: { canonical: url, types: FEED_ALTERNATES },
    openGraph: {
      type: 'article',
      title: post.title,
      url,
      publishedTime: post.date,
      siteName: openGraph?.siteName,
      images: post.imageUrl ?? openGraph?.images,
    },
  }
}

/**
 * Parse the post body into ordered content segments and resolve image
 * dimensions for every gallery image on the server, so galleries render at the
 * correct aspect ratios in the SSR HTML with no layout shift.
 */
async function buildSegments(rawContent: string): Promise<EnrichedContentSegment[]> {
  const segments = parseContentSegments(normalizeBlogContent(rawContent))
  const srcs = segments.flatMap((segment) =>
    segment.type === 'gallery' ? segment.images.map((image) => image.src) : []
  )
  const dimensions = await resolveImageDimensions(srcs)
  return enrichSegmentsWithDimensions(segments, dimensions)
}

export default async function Page({ params }: PageProps) {
  const post = await getPost((await params).id)

  const segments = await buildSegments(post.content)
  const discussionsComponent = post.discussions ? <BlogDiscussions discussions={post.discussions} /> : null

  // The article is rendered on the server and passed as children into the
  // client shell, so react-markdown / Prism / KaTeX never reach the browser.
  const article = (
    <BlogPostContent
      title={post.title}
      date={post.date}
      segments={segments}
      slug={post.id}
      headerContent={<PostActions postId={post.id} />}
      discussionsComponent={discussionsComponent}
      location={post.city ? { city: post.city, street: post.street } : undefined}
    />
  )

  return (
    <PostView postId={post.id} title={post.title} date={post.date}>
      {article}
    </PostView>
  )
}
