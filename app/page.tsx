import Link from "next/link"
import { Hero } from "@/components/sections/hero"
import { Showcase } from "@/components/sections/showcase"
import { RecentPosts } from "@/components/sections/recent-posts"
import { TopicLinks } from "@/components/sections/topic-links"
import { getAllTopics, getPosts } from "@/lib/posts"
import { getGithubRepos } from "@/lib/github"

export default async function Home() {
    const posts = getPosts()
    const projects = await getGithubRepos()
    const research = posts.filter(post => post.content.includes("Read the Full Paper (PDF)"))
    return (
        <Hero>
            <Showcase
                summaries={{
                    blog: <div>
                        <RecentPosts posts={posts.slice(0, 4)} />
                        <TopicLinks topics={getAllTopics(posts)} />
                    </div>,
                    projects: <section>
                        <h2>Recent projects</h2>
                        <ul className="recent-list">
                            {projects.slice(0, 5).map(project => (
                                <li key={project.github}>
                                    <a href={project.github} target="_blank" rel="noreferrer">{project.title}</a>
                                    <p>{project.description}</p>
                                </li>
                            ))}
                        </ul>
                        <Link href="/projects" className="text-link">All projects ↗</Link>
                    </section>,
                    research: <section>
                        <h2>Research writing from the blog</h2>
                        <ul className="recent-list">
                            {research.map(post => (
                                <li key={post.slug}>
                                    <Link href={`/blog/${encodeURIComponent(post.slug)}`}>{post.title}</Link>
                                </li>
                            ))}
                        </ul>
                        <Link href="/publications" className="text-link">Publications ↗</Link>
                    </section>,
                }}
            />
        </Hero>
    )
}
