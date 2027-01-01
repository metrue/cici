import { Post, loadPost } from './post'
import { excerpt } from '@/lib/markdown'
import { FEED_ALTERNATES } from '@/lib/feed'
import type { Metadata, ResolvingMetadata } from 'next'
import { notFound } from 'next/navigation'

type PageProps = { params: Promise<{ id: string }> }

// No post is rendered at build time: each is rendered on its first visit.
export const generateStaticParams = () => []

// This page is the same for every visitor, so a draft is not served here; its owner reads it at ./draft.
async function getPost(id: string) {
  const post = await loadPost(id)
  if (!post || post.status === 'draft') notFound()
  return post
}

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

export default async function Page({ params }: PageProps) {
  return <Post post={await getPost((await params).id)} />
}
