import Link from "next/link"
import { ArrowLeft, ArrowRight } from "lucide-react"
import type { PostNavigationInfo } from "@/lib/posts"

export function PostNavigation({ prevPost, nextPost, relatedPosts }: PostNavigationInfo) {
    return (
        <nav className="post-navigation" aria-label="More posts">
            <div className="neighbors">
                {prevPost && (
                    <Link href={`/blog/${encodeURIComponent(prevPost.slug)}`}>
                        <span><ArrowLeft /> Previous</span>{prevPost.title}
                    </Link>
                )}
                {nextPost && (
                    <Link className="newer" href={`/blog/${encodeURIComponent(nextPost.slug)}`}>
                        <span>Next <ArrowRight /></span>{nextPost.title}
                    </Link>
                )}
            </div>
            {relatedPosts.length > 0 && (
                <div className="related">
                    <h2>Related posts</h2>
                    {relatedPosts.map(post => (
                        <Link key={post.slug} href={`/blog/${encodeURIComponent(post.slug)}`}>
                            {post.title} <span>{post.readingTime} min</span>
                        </Link>
                    ))}
                </div>
            )}
        </nav>
    )
}
