"use client"

import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { Filters, ListingHeader } from "@/components/layout/listing-header"
import type { Project } from "@/lib/github"

export function ProjectList({ projects }: { projects: Project[] }) {
    const [category, select] = useState("All")
    const categories = ["AI & ML", "Tools & Web", "Others"]
        .map(name => ({ name, count: projects.filter(project => project.category === name).length }))
        .filter(item => item.count > 0)
    const filtered = projects.filter(project => category === "All" || category === project.category)

    return (
        <div className="wrap listing">
            <ListingHeader title="Projects" description="Research code, tools and open source work.">
                {projects.length > 0 && <Filters label="Categories" value={category}
                    options={[{ name: "All", count: projects.length }, ...categories]}
                    onChange={name => {
                        select(name)
                        window.scrollTo({ top: 0 })
                    }} />}
            </ListingHeader>
            <section className="entries" aria-label="Projects">
                {projects.length === 0 && (
                    <a className="text-link" href="https://github.com/JYS1025?tab=repositories">
                        View repositories on GitHub <ArrowUpRight />
                    </a>
                )}
                <p role="status" className="sr-only">{filtered.length} projects · {category}</p>
                {filtered.map(project => (
                    <article className="entry" key={project.github}>
                        <a className="post-link" href={project.github} target="_blank" rel="noreferrer">
                            <div className="entry-meta">
                                <span>{project.category}</span>
                                {project.tags.length > 0 && <span>{project.tags.slice(0, 3).join(", ")}</span>}
                            </div>
                            <h2>{project.title}</h2>
                            {project.description && <p>{project.description}</p>}
                            <ArrowUpRight className="entry-arrow" aria-hidden />
                        </a>
                        <div className="entry-links">
                            <a href={project.github} target="_blank" rel="noreferrer">Code <ArrowUpRight /></a>
                            {project.demo && <a href={project.demo} target="_blank" rel="noreferrer">Demo <ArrowUpRight /></a>}
                        </div>
                    </article>
                ))}
            </section>
        </div>
    )
}
