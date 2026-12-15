"use client"

import { useEffect, useState } from "react"
import { ArrowUp, Check, Link as LinkIcon } from "lucide-react"

export function FloatingActions() {
    const [scrolled, setScrolled] = useState(false)
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        const update = () => setScrolled(window.scrollY > 350)
        window.addEventListener("scroll", update, { passive: true })
        update()
        return () => window.removeEventListener("scroll", update)
    }, [])

    useEffect(() => {
        if (!copied) return
        const timer = setTimeout(() => setCopied(false), 2000)
        return () => clearTimeout(timer)
    }, [copied])

    async function copyLink() {
        try {
            await navigator.clipboard.writeText(window.location.href)
            setCopied(true)
        } catch {
            window.prompt("Copy this link", window.location.href)
        }
    }

    return (
        <div className="dock reading-tools">
            <button type="button" onClick={copyLink} className="tool" aria-label="Copy link" data-hint={copied ? "Copied" : "Copy link"}>
                {copied ? <Check /> : <LinkIcon />}
                <span className="sr-only" role="status">{copied ? "Link copied" : ""}</span>
            </button>
            {scrolled && (
                <button type="button" className="tool tool-primary" aria-label="Back to top" onClick={() => window.scrollTo({
                    top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
                })}><ArrowUp /></button>
            )}
        </div>
    )
}
