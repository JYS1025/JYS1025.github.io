import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { ListingHeader } from "@/components/layout/listing-header"
import { getPosts } from "@/lib/posts"

export const metadata: Metadata = {
    title: "Publications",
    description: "Publications and research writing by Yoonseong Jeong.",
}

export default function PublicationsPage() {
    const notes = getPosts().filter(post => post.content.includes("Read the Full Paper (PDF)"))
    return (
        <div className="wrap listing">
            <ListingHeader title="Publications" description="Research notes and manuscripts." />
            <section className="entries" aria-label="Research writing">
                <h2 className="entries-caption">From the blog</h2>
                {notes.map(post => (
                    <article className="entry" key={post.slug}>
                        <Link href={`/blog/${encodeURIComponent(post.slug)}`} className="post-link">
                            <time className="entry-meta" dateTime={post.date}>{post.date.replaceAll("-", ".")}</time>
                            <h3>{post.title}</h3>
                            <p>{post.description}</p>
                            <ArrowUpRight className="entry-arrow" aria-hidden />
                        </Link>
                    </article>
                ))}
            </section>
        </div>
    )
}
