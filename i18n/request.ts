import { getRequestConfig } from 'next-intl/server';
import { getProvider } from '@/lib/runtime/provider';

const supportedLocales = ['en', 'zh', 'zh-TW', 'zh-HK', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru', 'ar', 'hi', 'it', 'nl', 'tr', 'pl', 'vi', 'th', 'id'];

// One language per site, from cici.json: a page that depends on each visitor's
// Accept-Language cannot be cached.
export default getRequestConfig(async () => {
  const configured = (await getProvider().getSiteConfig())?.locale;
  const locale = configured && supportedLocales.includes(configured) ? configured : 'en';

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default
  };
});
