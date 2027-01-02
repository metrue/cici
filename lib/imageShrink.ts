import { withExtension } from './utils'

const MAX_WIDTH = 2048
// MAX_WIDTH × MAX_HEIGHT is the largest canvas iOS Safari will draw.
const MAX_HEIGHT = 8192
const QUALITY = 0.82
const SHRINKABLE = new Set(['image/jpeg', 'image/png', 'image/heic', 'image/heif'])

export function fitWithin(width: number, height: number) {
  const scale = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height)
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/**
 * The original is returned whenever the browser cannot do better: it cannot
 * decode the file (HEIC outside Safari), or its encoding is no smaller. Safari
 * has no WebP encoder and answers with a PNG, which is kept if it is smaller.
 */
export async function shrinkImage(file: File): Promise<File> {
  if (!SHRINKABLE.has(file.type)) return file

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return file
  }

  const canvas = document.createElement('canvas')
  Object.assign(canvas, fitWithin(bitmap.width, bitmap.height))
  const context = canvas.getContext('2d')
  context?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  if (!context) return file

  const type = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY))
  if (!blob || blob.size >= file.size) return file

  return new File([blob], withExtension(file.name, blob.type.split('/')[1]), { type: blob.type })
}
