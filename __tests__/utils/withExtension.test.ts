import { withExtension } from '@/lib/utils'

describe('withExtension', () => {
  it('swaps the extension', () => {
    expect(withExtension('IMG_1333.jpeg', 'jpg')).toBe('IMG_1333.jpg')
    expect(withExtension('photo.HEIC', 'jpg')).toBe('photo.jpg')
    expect(withExtension('a.b.png', 'webp')).toBe('a.b.webp')
  })

  it('adds one when the name has none', () => {
    expect(withExtension('noext', 'jpg')).toBe('noext.jpg')
    expect(withExtension('', 'jpg')).toBe('image.jpg')
  })
})
