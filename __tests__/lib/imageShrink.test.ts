import { fitWithin, shrinkImage } from '@/lib/imageShrink'

const fileOf = (name: string, type: string, bytes: number) =>
  new File([new Uint8Array(bytes)], name, { type })

function mockBrowser({ width = 4000, height = 3000, encoded }: {
  width?: number
  height?: number
  encoded: (type: string) => Blob | null
}) {
  const canvases: HTMLCanvasElement[] = []
  global.createImageBitmap = jest.fn(async () => ({ width, height, close: jest.fn() })) as never
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    canvases.push(this)
    return { drawImage: jest.fn() } as never
  })
  jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) => done(encoded(type!)))
  return canvases
}

const blobOf = (type: string, bytes: number) => new Blob([new Uint8Array(bytes)], { type })

afterEach(() => jest.restoreAllMocks())

describe('fitWithin', () => {
  it('caps the width and keeps the ratio', () => {
    expect(fitWithin(4096, 3072)).toEqual({ width: 2048, height: 1536 })
    expect(fitWithin(3072, 4096)).toEqual({ width: 2048, height: 2731 })
  })

  it('keeps a tall screenshot readable', () => {
    expect(fitWithin(1290, 6000)).toEqual({ width: 1290, height: 6000 })
    expect(fitWithin(1290, 16384)).toEqual({ width: 645, height: 8192 })
  })

  it('never enlarges', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 })
  })
})

describe('shrinkImage', () => {
  it('re-encodes a large photo as a smaller JPEG within the size limit', async () => {
    const canvases = mockBrowser({ encoded: (type) => blobOf(type, 500) })

    const out = await shrinkImage(fileOf('IMG_0001.JPEG', 'image/jpeg', 5000))

    expect(out).toMatchObject({ name: 'IMG_0001.jpeg', type: 'image/jpeg', size: 500 })
    expect(canvases[0]).toMatchObject({ width: 2048, height: 1536 })
  })

  it('turns a PNG into WebP', async () => {
    mockBrowser({ encoded: (type) => blobOf(type, 500) })

    const out = await shrinkImage(fileOf('shot.png', 'image/png', 5000))

    expect(out).toMatchObject({ name: 'shot.webp', type: 'image/webp' })
  })

  it('leaves other formats alone', async () => {
    mockBrowser({ encoded: (type) => blobOf(type, 1) })
    const gif = fileOf('anim.gif', 'image/gif', 5000)

    expect(await shrinkImage(gif)).toBe(gif)
    expect(global.createImageBitmap).not.toHaveBeenCalled()
  })

  it('keeps the original when the browser cannot decode it', async () => {
    mockBrowser({ encoded: (type) => blobOf(type, 1) })
    ;(global.createImageBitmap as jest.Mock).mockRejectedValue(new Error('undecodable'))
    const heic = fileOf('IMG_0002.heic', 'image/heic', 5000)

    expect(await shrinkImage(heic)).toBe(heic)
  })

  it('takes the smaller PNG a browser without a WebP encoder answers with', async () => {
    mockBrowser({ encoded: () => blobOf('image/png', 500) })

    const out = await shrinkImage(fileOf('shot.png', 'image/png', 5000))

    expect(out).toMatchObject({ name: 'shot.png', type: 'image/png', size: 500 })
  })

  it('keeps the original when the canvas cannot be drawn on', async () => {
    mockBrowser({ encoded: (type) => blobOf(type, 1) })
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const jpeg = fileOf('photo.jpg', 'image/jpeg', 5000)

    expect(await shrinkImage(jpeg)).toBe(jpeg)
  })

  it('keeps the original when the result is no smaller', async () => {
    mockBrowser({ encoded: (type) => blobOf(type, 5000) })
    const jpeg = fileOf('small.jpg', 'image/jpeg', 5000)

    expect(await shrinkImage(jpeg)).toBe(jpeg)
  })
})
