"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useLayoutEffect, useRef, type MouseEvent, type SyntheticEvent } from "react"
import { preload } from "react-dom"
import { ProfileDock } from "@/components/layout/navbar"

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
    const onLeave = useRef<(() => void) | null>(null)
    const path = about ? "/" : "/about"

    // Next removes the old Hero during the route commit. Release the browser's
    // snapshot in that commit, even if the destination took longer to prefetch.
    useLayoutEffect(() => () => { onLeave.current?.() }, [])
    useEffect(() => {
        if (about && page.current) return smoothWheel(page.current)
    }, [about])

    function prepare(event: SyntheticEvent) {
        if (!about && event.target instanceof Element && event.target.closest('a[href="/about"]')) {
            preload("/bb-8.glb", { as: "fetch", crossOrigin: "anonymous" })
        }
    }

    function switchPage(event: MouseEvent<HTMLAnchorElement>) {
        if (!document.startViewTransition || event.defaultPrevented || event.button !== 0 ||
            event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        event.preventDefault()
        const root = document.documentElement
        if (root.hasAttribute("data-profile-swap")) return
        prepare(event)
        root.dataset.profileSwap = about ? "home" : "about"
        const committed = new Promise<void>(resolve => { onLeave.current = resolve })
        const transition = document.startViewTransition(() => {
            router.push(path)
            return committed
        })
        // Never hold a frozen snapshot on a failed or very slow navigation.
        const deadline = window.setTimeout(() => {
            transition.skipTransition()
            onLeave.current?.()
        }, 1200)
        function finish() {
            clearTimeout(deadline)
            delete root.dataset.profileSwap
            onLeave.current = null
        }
        transition.finished.then(finish, finish)
    }

    const header = (
        <header className="profile-header" onFocus={prepare} onPointerOver={prepare}>
            <div className="identity">
                <div className="identity-name">
                    <h1><Link href={path} onClick={switchPage}>Yoonseong Jeong</Link></h1>
                    <p>
                        Undergraduate at {about ? (
                            <span className="kaist-mark">
                                <Image className="dark:hidden" src="/kaist.png" width={396} height={110} alt="KAIST" />
                                <Image className="hidden dark:block" src="/kaist-white.png" width={396} height={110} alt="KAIST" />
                            </span>
                        ) : "KAIST"}
                    </p>
                </div>
                <ProfileDock about={about} switchPage={switchPage} />
            </div>
        </header>
    )
    return (
        <div ref={page} className={`profile-page ${about ? "about-page" : "home-page"}`}>
            {header}
            {children}
        </div>
    )
}
