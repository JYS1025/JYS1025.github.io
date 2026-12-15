"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type MouseEvent } from "react"
import { ProfileDock } from "@/components/layout/navbar"
import { Globe } from "@/components/sections/globe"

// Ease discrete desktop wheel steps without replacing touch, keyboard, or history scrolling.
function smoothWheel(page: HTMLElement) {
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference) and (pointer: fine)")
    let frame = 0
    let target = 0
    let current = 0
    let last = 0
    function stop() {
        cancelAnimationFrame(frame)
        frame = 0
    }
    function animate(now: number) {
        if (!motion.matches || Math.abs(current - window.scrollY) > 2) return stop()
        // The frame timestamp can predate the input that requested it.
        const progress = 1 - Math.exp(-Math.max(1, Math.min(64, now - last)) / 138)
        last = now
        current += (target - current) * progress
        if (Math.abs(current - target) < .7) current = target
        window.scrollTo({ top: current, behavior: "instant" })
        frame = current === target ? 0 : requestAnimationFrame(animate)
    }
    function wheel(e: WheelEvent) {
        if (!motion.matches || e.ctrlKey || e.shiftKey || e.metaKey || !e.cancelable || !e.deltaY ||
            Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
        if (!frame && e.deltaMode === 0 && Math.abs(e.deltaY) < 40) return
        e.preventDefault()
        if (!frame) current = target = window.scrollY
        const delta = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1)
        if ((target - current) * delta < 0) target = current
        target = Math.min(document.documentElement.scrollHeight - innerHeight, Math.max(0, target + delta))
        if (!frame) {
            last = performance.now() - 16
            animate(last + 16)
        }
    }
    page.addEventListener("wheel", wheel, { passive: false })
    window.addEventListener("keydown", stop)
    window.addEventListener("pointerdown", stop)
    return () => {
        stop()
        page.removeEventListener("wheel", wheel)
        window.removeEventListener("keydown", stop)
        window.removeEventListener("pointerdown", stop)
    }
}

export function Hero({ about = false, children }: { about?: boolean, children: React.ReactNode }) {
    const page = useRef<HTMLDivElement>(null)
    const router = useRouter()
    const [leaving, setLeaving] = useState(false)
    const timer = useRef<number | undefined>(undefined)
    const path = about ? "/" : "/about"

    useEffect(() => () => window.clearTimeout(timer.current), [])
    useEffect(() => {
        if (about && page.current) return smoothWheel(page.current)
    }, [about])

    // Keep the name still while the two layouts exchange their controls and artwork.
    function switchPage(event: MouseEvent<HTMLAnchorElement>) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        event.preventDefault()
        if (leaving) return
        setLeaving(true)
        router.prefetch(path)
        timer.current = window.setTimeout(() => {
            router.push(path)
            timer.current = window.setTimeout(() => setLeaving(false), 1000)
        }, 315)
    }

    const header = (
        <header className="profile-header">
            <div className="identity">
                <div className="identity-name">
                    <h1><Link href={path} onClick={switchPage}>Yoonseong Jeong</Link></h1>
                    <p>Undergraduate at KAIST</p>
                </div>
                <ProfileDock about={about} switchPage={switchPage} />
            </div>
        </header>
    )
    return (
        <div ref={page} className={`profile-page ${about ? "about-page" : "home-page"}`} data-leaving={leaving || undefined}>
            {about ? (
                <>
                    <div className="profile-column">
                        {header}
                        <div className="profile-copy">{children}</div>
                    </div>
                    <Globe />
                </>
            ) : <>{header}{children}</>}
        </div>
    )
}
