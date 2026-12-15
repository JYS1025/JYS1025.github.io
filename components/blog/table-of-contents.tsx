"use client"

import { useEffect, useState } from "react"

type Heading = { id: string, text: string, level: string }

export function TableOfContents() {
    const [headings, setHeadings] = useState<Heading[]>([])
    const [activeId, setActiveId] = useState("")

    useEffect(() => {
        const elements = Array.from(document.querySelectorAll<HTMLElement>(".prose-blog :is(h1,h2,h3)[id]"))
        if (elements.length < 2) return
        const initial = requestAnimationFrame(() => {
            setHeadings(elements.map(el => ({ id: el.id, text: el.innerText, level: el.tagName })))
        })
        const observer = new IntersectionObserver(entries => {
            const top = entries.filter(entry => entry.isIntersecting)
                .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
            if (top) setActiveId(top.target.id)
        }, { rootMargin: "-105px 0px -50% 0px" })
        elements.forEach(el => observer.observe(el))
        return () => {
            cancelAnimationFrame(initial)
            observer.disconnect()
        }
    }, [])

    if (!headings.length) return null
    return (
        <nav className="toc" aria-label="Table of contents">
            <h2>On this page</h2>
            {headings.map(({ id, text, level }) => (
                <a key={id} href={`#${id}`} data-level={level} title={text}
                    aria-current={activeId === id ? "location" : undefined}>{text}</a>
            ))}
        </nav>
    )
}
