import Link from "next/link"
import type { Topic } from "@/lib/posts"

const featuredTopics = ["Artificial Intelligence", "Neuroscience", "Book Review", "Essay"]

export function TopicLinks({ topics }: { topics: Topic[] }) {
    return (
        <section className="profile-section">
            <h2>Topics</h2>
            <ul className="simple-list">
                {featuredTopics.map(name => (
                    <li key={name}>
                        <Link href={`/blog?topic=${encodeURIComponent(name)}`}>
                            {name} <span>({topics.find(t => t.name === name)?.count ?? 0})</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}
