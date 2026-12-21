import Link from "next/link";
import { ChevronRight, FolderOpen } from "lucide-react";
import NewsCard from "../nssec-news/NewsCard";

/**
 * Category / tag archive. Everything is server-rendered (getStaticProps), so
 * each archive is a crawlable landing page listing its articles.
 */
export default function CategoryPage({ title, description, posts = [], kind = "Category" }) {
  return (
    <div className="bg-white">
      <section className="bg-gradient-to-br from-[#082c2c] via-[#0e4f6b] to-[#1a9999] text-white">
        <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-12 py-14 sm:py-20">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-white/70 mb-5">
            <Link href="/" className="hover:text-white">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <Link href="/media/nssec-news" className="hover:text-white">Media</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white">{title}</span>
          </nav>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7de3e3] mb-3">{kind}</p>
          <h1 className="font-playfair text-3xl sm:text-5xl font-bold leading-tight">{title}</h1>
          {description && <p className="mt-4 max-w-2xl text-white/80 text-base sm:text-lg">{description}</p>}
          <p className="mt-6 text-sm text-white/70">
            {posts.length} {posts.length === 1 ? "article" : "articles"}
          </p>
        </div>
      </section>

      <section className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-12 py-12 sm:py-16">
        {posts.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <NewsCard key={post._id} post={post} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-full bg-[#24c2c2]/10 flex items-center justify-center mx-auto mb-4">
              <FolderOpen className="w-8 h-8 text-[#24c2c2]" />
            </div>
            <h2 className="font-playfair text-2xl font-bold text-gray-800 mb-2">No articles yet</h2>
            <p className="text-gray-500 mb-6">Nothing has been published in &ldquo;{title}&rdquo; yet. Please check back soon.</p>
            <Link
              href="/media/nssec-news"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#24c2c2] text-white rounded-full text-sm font-semibold hover:bg-[#1a9999] transition-colors"
            >
              Browse all news
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
