import './globals.css'

import { getLocale, getMessages } from 'next-intl/server'
import { cache } from 'react'

import CreateButton from '@/components/CreateButton'
import type { Metadata, Viewport } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { SessionProvider } from '../components/SessionProvider'
import { EditProvider } from '@/components/EditContext'
import { Toaster } from '@/components/ui/toaster'
import { authOptions } from '@/lib/auth'
import { getProvider } from '@/lib/runtime/provider'
import { isAuthorizedToWrite } from '@/lib/runtime/authz'
import { getIconUrls } from '@/lib/githubApi'
import { getServerSession } from 'next-auth/next'
import { gowun_wodum } from '@/components/ui/font'
import { getDynamicBaseUrl, getSiteConfig } from '@/lib/siteConfig'
import { FEED_ALTERNATES } from '@/lib/feed'
import Analytics from '@/components/Analytics'
import Footer from '@/components/Footer'

/** Memoized site-config fetch — used by both generateMetadata and RootLayout. */
const getCachedSiteConfig = cache(async (accessToken?: string) => {
  return (await getProvider(accessToken).getSiteConfig()) ?? getSiteConfig()
})

export async function generateMetadata(): Promise<Metadata> {
  const session = await getServerSession(authOptions)
  const siteConfig = await getCachedSiteConfig(session?.accessToken)

  const title = siteConfig.title

  const { iconPath, appleTouchIconPath } = await getIconPaths(session?.accessToken)

  return {
    metadataBase: new URL(await getDynamicBaseUrl()),
    title: { default: title, template: `%s | ${title}` },
    description: siteConfig.description,
    alternates: { types: FEED_ALTERNATES },
    keywords: siteConfig.keywords,
    authors: [{ name: siteConfig.author.name }],
    creator: siteConfig.author.name,
    publisher: siteConfig.author.name,
    manifest: '/manifest.json',
    icons: { apple: appleTouchIconPath },
    appleWebApp: { capable: true, statusBarStyle: 'default' },
    openGraph: {
      images: [{ url: iconPath, width: 512, height: 512, alt: 'App Logo' }],
      type: 'website',
      siteName: title,
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      creator: `@${siteConfig.social.twitter}`,
      site: `@${siteConfig.social.twitter}`,
    },
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  const messages = await getMessages()
  const session = await getServerSession(authOptions)
  // Show edit affordances only to whoever is actually authorized to write
  // (owner-only on a hosted OAuth deploy) — matches the editor/upload gate.
  const canEdit = await isAuthorizedToWrite(session)

  // Analytics: cici.json config merged with env vars / CLI flag
  const siteConfig = await getCachedSiteConfig(session?.accessToken)
  const analytics = siteConfig?.analytics
  const umamiWebsiteId =
    process.env.CICI_UMAMI_WEBSITE_ID ||           // --umami-site CLI flag
    analytics?.umamiWebsiteId ||                    // cici.json
    process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID        // Vercel env (legacy)
  const umamiScriptUrl =
    analytics?.umamiScriptUrl ||
    process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL
  const analyticsEnabled =
    !!process.env.CICI_UMAMI_WEBSITE_ID ||          // CLI implies enabled
    analytics?.enabled === true ||
    process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true'

  return (
    <html lang={locale}>
      <body className={`${gowun_wodum.className} bg-[#f6f8fa]`}>
        <Analytics
          websiteId={umamiWebsiteId}
          scriptUrl={umamiScriptUrl}
          enabled={analyticsEnabled}
        />
        <NextIntlClientProvider messages={messages}>
          <SessionProvider>
            <EditProvider canEdit={canEdit}>
              <main className='pb-20 m-auto'>{children}</main>
              <CreateButton messages={messages} />
              <Footer />
              <Toaster />
            </EditProvider>
          </SessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}

async function getIconPaths(accessToken: string | undefined) {
  const defaultIconPath = '/icon.jpg'
  const defaultAppleTouchIconPath = '/icon-144.jpg'

  if (accessToken) {
    const iconUrls = await getIconUrls(accessToken)
    return iconUrls
  }

  return {
    iconPath: defaultIconPath,
    appleTouchIconPath: defaultAppleTouchIconPath,
  }
}
