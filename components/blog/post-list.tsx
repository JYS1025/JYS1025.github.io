"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { ArrowUpRight } from "lucide-react"
import type { PostSummary, Topic } from "@/lib/posts"
import { Filters, ListingHeader } from "@/components/layout/listing-header"

type ArchiveProps = { posts: PostSummary[], topics: Topic[] }

function Archive({ posts, topics, selected = "All", onSelect }: ArchiveProps & {
    selected?: string
    onSelect: (name: string) => void
}) {
    const filtered = selected === "All" ? posts : posts.filter(post => post.topics.includes(selected))
    return (
        <div className="wrap listing">
            <ListingHeader title="Blog" description="Essays, book reviews and research notes.">
                <Filters label="Topics" options={[{ name: "All", count: posts.length }, ...topics]}
                    value={selected} onChange={onSelect} />
            </ListingHeader>
            <section className="entries" aria-label="Posts">
                <p className="sr-only" role="status">{filtered.length} posts · {selected}</p>
                {filtered.map(post => (
                    <article className="entry" key={post.slug}>
                        <Link href={`/blog/${encodeURIComponent(post.slug)}`} className="post-link">
                            <div className="entry-meta">
                                <time dateTime={post.date}>{post.date.replaceAll("-", ".")}</time>
                                <span>{post.readingTime} min read</span>
                            </div>
                            <h2 lang={/[가-힣]/.test(post.title) ? "ko" : "en"}>{post.title}</h2>
                            <p lang={/[가-힣]/.test(post.description) ? "ko" : "en"}>{post.description}</p>
                            <ArrowUpRight className="entry-arrow" aria-hidden />
                        </Link>
                        <div className="entry-links">
                            {post.topics.map(topic => (
                                <button key={topic} type="button" onClick={() => onSelect(topic)}>{topic}</button>
                            ))}
                        </div>
                    </article>
                ))}
            </section>
        </div>
    )
}

function FilteredPosts(props: ArchiveProps & { onSelect: (name: string) => void }) {
    const topic = useSearchParams().get("topic")
    const selected = props.topics.find(item => item.name === topic)?.name
    return <Archive {...props} selected={selected} />
}

export function PostList(props: ArchiveProps) {
    const router = useRouter()
    const onSelect = (name: string) => {
        router.replace(name === "All" ? "/blog" : `/blog?topic=${encodeURIComponent(name)}`, { scroll: false })
        window.scrollTo({ top: 0 })
    }
    return (
        <Suspense fallback={<Archive {...props} onSelect={onSelect} />}>
            <FilteredPosts {...props} onSelect={onSelect} />
        </Suspense>
    )
}
