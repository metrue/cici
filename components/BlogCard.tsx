"use client";

import { BlogPostSummary } from "@/lib/types";
import Link from "next/link";
import Image from "./FallbackImage";

const BlogCardContent = ({ post }: { post: BlogPostSummary }) => {
  return (
    <Link
      href={`/blog/${encodeURIComponent(post.id)}${post.status === 'draft' ? '/draft' : ''}`}
      // A cached post is prefetched whole; a list of cards would download every post.
      prefetch={false}
      className="block p-6 h-full flex flex-col justify-between"
      aria-label={post.title}
    >
      <div className="space-y-4">
        <h3 className="font-semibold text-xl md:text-2xl text-gray-900 group-hover:text-blue-600 transition-colors duration-200 leading-tight">
          {post.title}
        </h3>
        <p className="text-sm text-gray-500">
          {formatDate(post.date)}
        </p>
      </div>
    </Link>
  );
};

export const BlogCard = ({ post }: { post: BlogPostSummary }) => (
  <div className="group bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-200">
    {post.imageUrl && (
      <div className="h-48 bg-gray-100 relative overflow-hidden">
        <Image
          src={post.imageUrl}
          alt=""
          fill
          sizes="(min-width: 768px) 356px, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
      </div>
    )}
    <BlogCardContent post={post} />
  </div>
);

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toISOString().split("T")[0]; // Returns YYYY-MM-DD format
}
