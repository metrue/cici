'use client'

import Image, { type ImageProps } from 'next/image'
import { useState } from 'react'

/**
 * next/image that loads the original URL when the optimizer refuses the
 * request — Vercel answers 402 once a project's image quota is spent.
 */
export default function FallbackImage({ alt, unoptimized, ...props }: Omit<ImageProps, 'onError'>) {
  const [optimizerFailed, setOptimizerFailed] = useState(false)
  return (
    <Image
      {...props}
      alt={alt}
      unoptimized={unoptimized || optimizerFailed}
      onError={() => setOptimizerFailed(true)}
    />
  )
}
