import { Post, loadPost } from '../post'
import { isAuthorizedToWrite } from '@/lib/runtime/authz'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

type PageProps = { params: Promise<{ id: string }> }

export const dynamic = 'force-dynamic'

async function getDraft(id: string) {
  const post = await loadPost(id)
  if (post?.status !== 'draft' || !(await isAuthorizedToWrite())) notFound()
  return post
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return { title: (await getDraft((await params).id)).title }
}

export default async function DraftPage({ params }: PageProps) {
  return <Post post={await getDraft((await params).id)} />
}
