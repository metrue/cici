'use client'

import React, { useState, useEffect } from 'react'
import { Heart } from 'lucide-react'
import { useUmamiTracking } from './Analytics'
import { fetchLikes, type LikeInfo } from '@/lib/likeClient'

interface LikeButtonProps {
  type: 'blog' | 'memo'
  id: string
  initialLikes?: LikeInfo
  className?: string
}

export default function LikeButton({ type, id, initialLikes, className = '' }: LikeButtonProps) {
  const [likes, setLikes] = useState<LikeInfo>(
    initialLikes || { count: 0, countries: [], userLiked: false }
  )
  const [isLoading, setIsLoading] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)
  const trackEvent = useUmamiTracking()

  useEffect(() => {
    if (initialLikes || hasInteracted) return
    let current = true
    fetchLikes(type, id).then((fetched) => {
      if (fetched && current) setLikes(fetched)
    })
    return () => {
      current = false
    }
  }, [initialLikes, hasInteracted, type, id])

  const toggleLike = async () => {
    if (isLoading) return

    setIsLoading(true)
    setHasInteracted(true)

    // Optimistic update
    const optimisticLikes: LikeInfo = {
      count: likes.userLiked ? likes.count - 1 : likes.count + 1,
      countries: likes.countries,
      userLiked: !likes.userLiked
    }
    setLikes(optimisticLikes)

    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `
            mutation ToggleLike($itemType: String!, $id: String!) {
              toggleLike(itemType: $itemType, id: $id) {
                liked
                count
                countries
              }
            }
          `,
          variables: { itemType: type, id },
        }),
      })

      const result = await response.json()
      
      if (result.data?.toggleLike) {
        // Update with server response
        setLikes({
          count: result.data.toggleLike.count,
          countries: result.data.toggleLike.countries,
          userLiked: result.data.toggleLike.liked
        })
        
        // Track like action
        trackEvent('like-action', {
          itemType: type,
          itemId: id,
          action: result.data.toggleLike.liked ? 'like' : 'unlike',
          newCount: result.data.toggleLike.count
        })
      } else if (result.errors) {
        console.error('GraphQL errors:', result.errors)
        // Revert optimistic update
        setLikes(likes)
      }
    } catch (error) {
      console.error('Error toggling like:', error)
      // Revert optimistic update
      setLikes(likes)
    } finally {
      setIsLoading(false)
    }
  }

  const formatLikeDisplay = (likeInfo: LikeInfo): string => {
    const { count, countries } = likeInfo
    
    if (count === 0) {
      return 'Be the first to like this'
    }
    
    if (count === 1) {
      return '1 like'
    }
    
    if (countries.length === 0) {
      return `${count} likes`
    }
    
    if (countries.length <= 3) {
      return `${count} likes from ${countries.join(', ')}`
    }
    
    return `${count} likes from ${countries.slice(0, 3).join(', ')} and ${countries.length - 3} more`
  }

  return (
    <button
      onClick={toggleLike}
      disabled={isLoading}
      className={`
        flex items-center gap-1 p-1 transition-all duration-200 ${className}
        ${likes.userLiked 
          ? 'text-red-600' 
          : 'text-gray-600 hover:text-gray-800'
        }
        ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        hover:scale-105 active:scale-95
      `}
      title={formatLikeDisplay(likes)}
    >
      <Heart
        size={16}
        className={`transition-all duration-200 ${
          likes.userLiked ? 'fill-red-500 text-red-500' : 'text-gray-400'
        }`}
      />
      <span className="text-sm font-medium">
        {likes.count > 0 ? likes.count : ''}
      </span>
    </button>
  )
}