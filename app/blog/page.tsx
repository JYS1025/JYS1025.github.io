import type { Metadata } from "next"
import { getPosts, getAllTopics, summarizePost } from "@/lib/posts"
import { PostList } from "@/components/blog/post-list"

export const metadata: Metadata = {
    title: "Blog",
    description: "Essays, book reviews and research notes by Yoonseong Jeong.",
}

export default function BlogPage() {
    const posts = getPosts()
    return <PostList posts={posts.map(summarizePost)} topics={getAllTopics(posts)} />
}
