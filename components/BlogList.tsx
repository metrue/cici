'use client'

import { BlogCard } from './BlogCard'
import { BlogPostSummary } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCanEdit } from './EditContext'
import { graphql } from '@/lib/graphql'
import { newestFirst } from '@/lib/utils'
import { useTranslations } from 'next-intl'

export default function BlogList({ posts: published }: { posts: BlogPostSummary[] }) {
  const router = useRouter()
  const t = useTranslations('HomePage')
  const canEdit = useCanEdit()
  const [current, setCurrent] = useState<BlogPostSummary[]>()

  // The page is the same for every visitor and can be a minute old. Whoever
  // can edit gets the list as it is now, drafts included.
  useEffect(() => {
    if (!canEdit) return
    graphql('{ blogPosts { id title date imageUrl status } }', {})
      .then((data) => setCurrent(data.blogPosts.sort(newestFirst)))
      .catch((error) => console.error('Error loading the current posts:', error))
  }, [canEdit])

  const posts = current ?? published

  if (posts.length === 0) {
    return (
      <div className='max-w-3xl mx-auto px-4 py-8'>
        <div className='flex flex-col items-center mt-16 space-y-6'>
          <div className='text-center space-y-3'>
            <h2 className='text-2xl font-semibold text-gray-900'>No blog posts yet</h2>
            <p className='text-gray-500 max-w-md'>Share your thoughts and experiences by creating your first blog post.</p>
          </div>
          <Button
            onClick={() => router.push('/editor?type=blog')}
            className='bg-black hover:bg-gray-800 text-white px-6 py-3'
          >
            {t('createBlogPost')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className='max-w-3xl mx-auto px-4 py-8'>
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
        {posts.map((post) => (
          <BlogCard key={post.id} post={post} />
        ))}
      </div>
    </div>
  )
}
