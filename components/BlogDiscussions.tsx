import { DiscussionServer, type ExternalDiscussion } from 'discussing'
import Image from '@/components/FallbackImage'

interface BlogDiscussionsProps {
  discussions?: ExternalDiscussion[]
}

/**
 * Server component for rendering external discussions
 * Fetches comments on the server, no API route needed!
 */
export default function BlogDiscussions({ discussions }: BlogDiscussionsProps) {
  if (!discussions || discussions.length === 0) {
    return null
  }

  return (
    <DiscussionServer
      discussions={discussions}
      className="mt-8 pt-6 border-t border-gray-100"
      // Route avatars through next/image: cici's server fetches the remote
      // avatar and serves it same-origin via /_next/image, so the browser never
      // talks to cdn.v2ex.com directly — no third-party cookies, plus WebP
      // optimization (issue #134).
      ImageComponent={Image}
      fetchOptions={{ cacheTimeout: 300 }}
    />
  )
}