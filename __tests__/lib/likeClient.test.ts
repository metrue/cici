import { fetchLikes } from '@/lib/likeClient'

describe('fetchLikes', () => {
  const fetchMock = jest.fn()

  beforeEach(() => {
    jest.useFakeTimers()
    fetchMock.mockReset()
    global.fetch = fetchMock
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('sends the lookups of one tick as a single request and routes each answer', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          item0: { count: 2, countries: ['US'], userLiked: true },
          item1: { count: 0, countries: [], userLiked: false },
        },
      }),
    })

    const first = fetchLikes('memo', 'a')
    const second = fetchLikes('blog', 'b')
    jest.runAllTimers()

    expect(await first).toEqual({ count: 2, countries: ['US'], userLiked: true })
    expect(await second).toEqual({ count: 0, countries: [], userLiked: false })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const { query, variables } = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(query).toContain('item1: getLikes(itemType: $type1, id: $id1)')
    expect(variables).toEqual({ type0: 'memo', id0: 'a', type1: 'blog', id1: 'b' })
  })

  it('starts a new request for a later tick', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: { item0: { count: 1, countries: [], userLiked: false } } }) })

    const first = fetchLikes('memo', 'a')
    jest.runAllTimers()
    await first
    const second = fetchLikes('memo', 'b')
    jest.runAllTimers()
    await second

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('resolves to undefined when the request fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock.mockRejectedValue(new Error('offline'))

    const likes = fetchLikes('memo', 'a')
    jest.runAllTimers()

    expect(await likes).toBeUndefined()
  })
})
