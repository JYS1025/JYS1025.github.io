"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import { ArrowUpRight, BookOpen, Github, Search } from "lucide-react"
import Fuse from "fuse.js"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"

interface SearchResult {
    type: "Post" | "Project" | "Publication"
    title: string
    description: string
    tags: string[]
    url: string
    date: string
}

const groups = { Post: "Blog", Project: "Projects", Publication: "Publications" }

export default function SearchDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
    const [query, setQuery] = useState("")
    const [results, setResults] = useState<SearchResult[] | null>(null)
    const [failed, setFailed] = useState(false)
    const router = useRouter()

    useEffect(() => {
        const controller = new AbortController()
        fetch("/search.json", { signal: controller.signal })
            .then(res => {
                if (!res.ok) throw new Error("Search index unavailable")
                return res.json()
            })
            .then(setResults)
            .catch(() => { if (!controller.signal.aborted) setFailed(true) })
        return () => controller.abort()
    }, [])

    const fuse = useMemo(() => new Fuse(results ?? [], {
        keys: [{ name: "title", weight: 0.7 }, { name: "description", weight: 0.3 }, "tags"],
        threshold: 0.4,
    }), [results])

    const items = useMemo(() => {
        if (!results) return []
        if (query.trim()) return fuse.search(query.trim(), { limit: 10 }).map(entry => entry.item)
        const recent = [...results].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
        return [
            ...recent.filter(item => item.type === "Post").slice(0, 4),
            ...recent.filter(item => item.type === "Project").slice(0, 2),
        ]
    }, [query, results, fuse])

    function navigate(item: SearchResult) {
        onOpenChange(false)
        if (item.type === "Post") router.push(item.url)
        else window.open(item.url, "_blank", "noopener,noreferrer")
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="site-dialog search-dialog">
                <DialogTitle className="sr-only">Search</DialogTitle>
                <DialogDescription className="sr-only">Find a post or project by title, summary or topic.</DialogDescription>
                <Command shouldFilter={false} label="Search posts and projects" loop>
                    <div className="search-field">
                        <Search size={18} aria-hidden />
                        <Command.Input placeholder="Search posts and projects" value={query} onValueChange={setQuery} />
                    </div>
                    <Command.List>
                        <Command.Empty>
                            {failed ? "Search is unavailable." : results ? "No results found." : "Loading…"}
                        </Command.Empty>
                        {Object.entries(groups).map(([type, label]) => {
                            const group = items.filter(item => item.type === type)
                            if (!group.length) return null
                            return (
                                <Command.Group heading={query.trim() ? label : `Recent ${type === "Post" ? "posts" : "projects"}`} key={type}>
                                    {group.map(item => (
                                        <Command.Item key={item.url} value={item.url} onSelect={() => navigate(item)}>
                                            {type === "Post" ? <BookOpen /> : <Github />}
                                            <span>{item.title}<small>{item.description}</small></span>
                                            <ArrowUpRight />
                                        </Command.Item>
                                    ))}
                                </Command.Group>
                            )
                        })}
                    </Command.List>
                </Command>
            </DialogContent>
        </Dialog>
    )
}
