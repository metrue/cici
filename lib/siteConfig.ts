// cici's shipped DEFAULT site config — a build-time static import (the path must
// be a literal, so it cannot go through contentPaths). This is only a fallback
// baked into the tool; the real runtime config comes from the active provider
// via contentPaths.siteConfig() (client.ts / publicClient.ts / localClient.server.ts,
// or GitHubProvider.getSiteConfig()). Keep this file's shape in sync with the
// SiteConfig interface below.
import siteConfig from '@/sample-content/cici.json'

export interface SiteConfig {
  title: string
  description: string
  /** Interface language, one of `i18n/messages/`. Defaults to `en`. */
  locale?: string
  author: {
    name: string
    bio: string
    location: string
  }
  keywords: string[]
  social: {
    github: string
    twitter: string
  }
  /** Analytics configuration. Umami is privacy-focused and cookie-free. */
  analytics?: {
    /** Set to true to enable tracking */
    enabled?: boolean
    /** Your Umami website ID (from cloud.umami.is or self-hosted) */
    umamiWebsiteId?: string
    /** Custom script URL (only if self-hosting Umami) */
    umamiScriptUrl?: string
  }
}

export function getSiteConfig(): SiteConfig {
  return siteConfig
}

/** Where the site is served, without a trailing slash. */
export function getBaseUrl(): string {
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return (process.env.NEXTAUTH_URL || (production ? `https://${production}` : 'http://localhost:3000')).replace(/\/$/, '')
}
