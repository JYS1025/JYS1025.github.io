import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import type { BlogPost } from "@/lib/posts"

export function RecentPosts({ posts }: { posts: BlogPost[] }) {
    return (
        <section className="profile-section">
            <h2>Recent posts</h2>
            <ol className="recent-list">
                {posts.map(post => (
                    <li key={post.slug}>
                        <Link href={`/blog/${encodeURIComponent(post.slug)}`}>
                            <span lang={/[가-힣]/.test(post.title) ? "ko" : "en"}>{post.title}</span>
                            <time dateTime={post.date}>{post.date.slice(0, 7).replace("-", ".")}</time>
                        </Link>
                    </li>
                ))}
            </ol>
            <Link href="/blog" className="text-link">All posts <ArrowUpRight /></Link>
        </section>
    )
}
