"use client"

import { useEffect, useState } from "react"

export function ReadingProgressBar() {
    const [progress, setProgress] = useState(0)

    useEffect(() => {
        let ticking = false

        const updateProgress = () => {
            const scrollTop = window.scrollY || document.documentElement.scrollTop
            const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight
            if (docHeight > 0) {
                const scrolled = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100))
                setProgress(scrolled)
            }
            ticking = false
        }

        const onScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(updateProgress)
                ticking = true
            }
        }

        window.addEventListener("scroll", onScroll, { passive: true })
        updateProgress()

        return () => {
            window.removeEventListener("scroll", onScroll)
        }
    }, [])

    if (progress <= 0) return null

    return (
        <div
            aria-hidden="true"
            className="fixed top-0 left-0 right-0 z-40 h-[2px] pointer-events-none"
        >
            <div
                className="h-full bg-foreground transition-[width] duration-150 ease-out"
                style={{ width: `${progress}%` }}
            />
        </div>
    )
}
