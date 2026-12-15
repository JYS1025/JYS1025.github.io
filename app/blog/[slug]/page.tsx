import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import rehypeSlug from "rehype-slug"
import rehypeKatex from "rehype-katex"
import rehypeRaw from "rehype-raw"
import rehypeHighlight from "rehype-highlight"
import "katex/dist/katex.min.css"
import "highlight.js/styles/github-dark.css"

import { getPosts, getPostBySlug, getPostNavigation } from "@/lib/posts"
import { ReadingProgressBar } from "@/components/blog/reading-progress-bar"
import { TableOfContents } from "@/components/blog/table-of-contents"
import { CodeBlock } from "@/components/blog/code-block"
import { PostNavigation } from "@/components/blog/post-navigation"
import { GiscusComments } from "@/components/blog/giscus-comments"

interface PageProps {
    params: Promise<{ slug: string }>
}

export function generateStaticParams() {
    return getPosts().map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params
    const post = getPostBySlug(slug)
    if (!post) return { title: "Post Not Found" }
    const { title, description } = post
    return {
        title, description,
        openGraph: {
            title, description,
            url: `/blog/${encodeURIComponent(post.slug)}`,
            type: "article",
            publishedTime: post.date,
            authors: ["Yoonseong Jeong"],
            tags: post.topics,
            images: [{ url: "/icon.png", width: 512, height: 512, alt: title }],
        },
        twitter: { card: "summary_large_image", title, description, images: ["/icon.png"] },
    }
}

// Some essays repeat the title in Markdown, sometimes without the author's name.
function articleBody(title: string, content: string) {
    const first = content.match(/^\s*#\s+([^\n]+)/)
    const normalize = (text: string) => text.replace(/\s+/g, "").toLowerCase()
    if (first && [title, title.split(" - ")[0]].some(t => normalize(t) === normalize(first[1]))) {
        return content.slice(first[0].length)
    }
    return content
}

export default async function PostPage({ params }: PageProps) {
    const { slug } = await params
    const post = getPostBySlug(slug)
    if (!post) notFound()
    const body = articleBody(post.title, post.content)
    const language = /[가-힣]/.test(body) ? "ko" : "en"

    return (
        <>
            <ReadingProgressBar />
            <div className="wrap reading-layout">
                <article className="article">
                    <header className="article-header">
                        <div className="entry-links">
                            {post.topics.map(topic => (
                                <Link key={topic} href={`/blog?topic=${encodeURIComponent(topic)}`}>{topic}</Link>
                            ))}
                        </div>
                        <h1 lang={language}>{post.title}</h1>
                        <div className="entry-meta">
                            <time dateTime={post.date}>{post.date.replaceAll("-", ".")}</time>
                            <span>{post.readingTime} min read</span>
                        </div>
                    </header>
                    <div className="prose prose-zinc dark:prose-invert prose-blog" lang={language}>
                        <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeRaw, rehypeSlug, rehypeKatex, rehypeHighlight]}
                            components={{
                                pre: ({ children, className }) => <CodeBlock className={className}>{children}</CodeBlock>,
                                table: ({ children }) => (
                                    <div className="table-scroll"><table>{children}</table></div>
                                ),
                            }}
                        >{body}</ReactMarkdown>
                    </div>
                    <PostNavigation {...getPostNavigation(slug)} />
                    <GiscusComments />
                </article>
                <aside className="reading-side">
                    <TableOfContents key={post.slug} />
                </aside>
            </div>
        </>
    )
}
