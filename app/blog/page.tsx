import BlogList from "@/components/BlogList";
import { getProvider } from '@/lib/runtime/provider'
import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { newestFirst } from '@/lib/utils'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('HomePage'))('blog') }
}

export default async function BlogPage() {
  try {
    const posts = await getProvider().getBlogPosts();
    const summaries = posts
      .sort(newestFirst)
      .map(({ id, title, date, imageUrl, status }) => ({ id, title, date, imageUrl, status }));
    return <BlogList posts={summaries} />;
  } catch (error) {
    console.error("Error fetching blog posts:", error);
    return (
      <div className="error-message">
        An error occurred while fetching blog posts: {(error as Error).message}
      </div>
    );
  }
}
