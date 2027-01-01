import { graphql } from './graphql'
import type { LikeInfo } from './likeUtils'

export type { LikeInfo }

interface Lookup {
  type: string
  id: string
  resolve: (likes: LikeInfo | undefined) => void
}

let queue: Lookup[] = []

/**
 * Like info for one item. Lookups made in the same tick — a page of memo cards
 * mounting together — go out as one GraphQL request, not one each.
 */
export function fetchLikes(type: string, id: string): Promise<LikeInfo | undefined> {
  return new Promise((resolve) => {
    if (queue.length === 0) setTimeout(flush, 0)
    queue.push({ type, id, resolve })
  })
}

async function flush() {
  const batch = queue
  queue = []

  try {
    const data = await graphql(
      `query GetLikes(${batch.map((_, i) => `$type${i}: String!, $id${i}: String!`).join(', ')}) {
        ${batch.map((_, i) => `item${i}: getLikes(itemType: $type${i}, id: $id${i}) { count countries userLiked }`).join('\n')}
      }`,
      Object.fromEntries(batch.flatMap(({ type, id }, i) => [[`type${i}`, type], [`id${i}`, id]])),
    )
    batch.forEach(({ resolve }, i) => resolve(data[`item${i}`]))
  } catch (error) {
    console.error('Error fetching likes:', error)
    batch.forEach(({ resolve }) => resolve(undefined))
  }
}
