'use strict'

/**
 * Next.js CacheHandler for the fetch (data) cache, stored under the OS temp dir
 * instead of `.next/cache`.
 *
 * On Vercel the standalone server runs from a read-only filesystem
 * (`/var/task`), so Next's default FileSystemCache throws
 * `ENOENT: mkdir '/var/task/.next/cache'`. That error is non-fatal but noisy —
 * routing cache writes to `os.tmpdir()` (writable on the platform) removes it.
 *
 * Rendered pages are not stored: a CDN caches them from their Cache-Control
 * header, and a second copy here would serve a local edit late and mix up two
 * sites served from one machine.
 *
 * All filesystem access is wrapped in try/catch: a cache miss or write failure
 * must never throw, or it would take down the request it's caching.
 */

const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')

const CACHE_DIR = path.join(os.tmpdir(), 'cici-next-cache')
const REVALIDATED_TAGS_FILE = path.join(CACHE_DIR, 'revalidated-tags.json')

/** Turn an arbitrary cache key (may contain `/`, `:`, etc.) into a safe filename. */
function keyToFile(key) {
  const hash = crypto.createHash('sha256').update(String(key)).digest('hex')
  return path.join(CACHE_DIR, `${hash}.json`)
}

/** When each tag was last revalidated, by tag. */
function readRevalidatedTags() {
  try {
    return JSON.parse(fs.readFileSync(REVALIDATED_TAGS_FILE, 'utf-8'))
  } catch (_err) {
    return {}
  }
}

module.exports = class CacheHandler {
  constructor(options) {
    this.options = options
  }

  async get(key) {
    try {
      const raw = fs.readFileSync(keyToFile(key), 'utf-8')
      const parsed = JSON.parse(raw)
      const revalidatedTags = readRevalidatedTags()
      if (parsed.value.kind !== 'FETCH') return null
      if (parsed.tags.some((tag) => revalidatedTags[tag] >= parsed.lastModified)) return null
      return {
        value: parsed.value,
        lastModified: parsed.lastModified,
      }
    } catch (_err) {
      // Miss or unreadable entry — treat as no cache.
      return null
    }
  }

  async set(key, data, ctx) {
    if (!data || data.kind !== 'FETCH') return
    try {
      fs.mkdirSync(CACHE_DIR, { recursive: true })
      const payload = JSON.stringify({
        value: data,
        lastModified: Date.now(),
        tags: ctx && ctx.tags ? ctx.tags : [],
      })
      fs.writeFileSync(keyToFile(key), payload, 'utf-8')
    } catch (_err) {
      // Never throw on cache write failure — the cache is best-effort.
    }
  }

  async revalidateTag(tags) {
    try {
      fs.mkdirSync(CACHE_DIR, { recursive: true })
      const revalidatedTags = readRevalidatedTags()
      for (const tag of [tags].flat()) revalidatedTags[tag] = Date.now()
      fs.writeFileSync(REVALIDATED_TAGS_FILE, JSON.stringify(revalidatedTags), 'utf-8')
    } catch (_err) {
      // Best-effort, as above: the entries still expire on their own.
    }
  }
}
