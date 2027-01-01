import { AvatarCard } from '@/components/AvatarCard'
import MemosList from '@/components/MemosList'
import { getProvider } from '@/lib/runtime/provider'
import { getTranslations } from 'next-intl/server'
import { MEMOS_PAGE_SIZE } from '@/lib/utils'
import type { Metadata } from 'next'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('HomePage'))('memos') }
}

export default async function MemosPage() {
  const username = process.env.GITHUB_USERNAME ?? ''
  const client = getProvider()
  const [memos, links] = await Promise.all([client.getMemos(), client.getLinks()])
  return (
    <div className='max-w-3xl mx-auto px-4 py-8'>
      <AvatarCard name={username} links={links} />

      <div className='max-w-2xl mx-auto'>
        <MemosList memos={memos.slice(0, MEMOS_PAGE_SIZE)} hasMore={memos.length > MEMOS_PAGE_SIZE} />
      </div>
    </div>
  )
}
