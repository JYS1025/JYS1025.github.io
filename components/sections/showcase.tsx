"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { ArrowUpRight, ChevronLeft, Image as ImageIcon, List } from "lucide-react"
import { CollectionArt } from "./collection-art"

const slides = [
    { title: "Blog", detail: "Essays & book reviews", id: "blog", href: "/blog" },
    { title: "Projects", detail: "Open source work", id: "projects", href: "/projects" },
    { title: "Publications", detail: "Research writing", id: "research", href: "/publications" },
] as const

type Slide = typeof slides[number]
const wrap = (n: number) => (n + slides.length) % slides.length

function Cover({ slide }: { slide: Slide }) {
    return (
        <div aria-hidden className={`card-cover cover-${slide.id}`}>
            <CollectionArt title={slide.title} />
            <span className="cover-title">{slide.title}<ArrowUpRight /></span>
        </div>
    )
}

export function Showcase({ summaries }: { summaries: Record<Slide["id"], ReactNode> }) {
    const [position, setPosition] = useState({ current: 0, previous: -1, direction: 1 })
    const [expanded, setExpanded] = useState(false)
    const [info, setInfo] = useState(false)
    const area = useRef<HTMLDivElement>(null)
    const panel = useRef<HTMLDivElement>(null)
    const expandButton = useRef<HTMLButtonElement>(null)
    const closeButton = useRef<HTMLButtonElement>(null)
    const viewButton = useRef<HTMLButtonElement>(null)
    const keyboard = useRef(false)
    const drag = useRef({ y: 0, start: 0, moved: false, active: false })
    const { current, previous, direction } = position
    const slide = slides[current]
    const viewAction = info ? "Show cover" : "Show list"

    const step = useCallback((delta: number) => {
        setPosition(old => ({ current: wrap(old.current + delta), previous: old.current, direction: Math.sign(delta) }))
    }, [])

    // A preview is addressable and the browser's Back key collapses it.
    const collapse = useCallback(() => {
        if (window.history.state?.fromShowcase) window.history.back()
        else {
            window.history.replaceState(null, "", window.location.pathname)
            setExpanded(false)
            setInfo(false)
            expandButton.current?.focus({ preventScroll: true })
        }
    }, [])

    function expand() {
        if (drag.current.moved) return
        window.history.pushState({ fromShowcase: true }, "", "#view-" + slide.id)
        setExpanded(true)
    }

    useEffect(() => {
        function restore() {
            const index = slides.findIndex(item => location.hash === "#view-" + item.id)
            if (index >= 0) setPosition({ current: index, previous: -1, direction: 1 })
            setExpanded(index >= 0)
            setInfo(false)
        }
        restore()
        window.addEventListener("popstate", restore)
        window.addEventListener("hashchange", restore)
        return () => {
            window.removeEventListener("popstate", restore)
            window.removeEventListener("hashchange", restore)
        }
    }, [])

    useEffect(() => {
        const root = area.current
        if (!root) return
        const home = root.closest<HTMLElement>(".home-page")!
        const header = home.querySelector<HTMLElement>(".profile-header")!
        header.inert = expanded
        if (keyboard.current) {
            const focus = expanded ? closeButton : expandButton
            focus.current?.focus({ preventScroll: true })
        }
    }, [expanded])

    useEffect(() => {
        const home = area.current?.closest<HTMLElement>(".home-page")
        if (!home) return
        let total = 0, last = 0, lastChange = -Infinity
        const blocked = () => document.querySelector('[role="dialog"]')
        function wheel(e: WheelEvent) {
            if (expanded || e.ctrlKey || blocked()) return
            e.preventDefault()
            const now = performance.now()
            const amount = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1)
            if (now - last > 145 || Math.sign(amount) !== Math.sign(total)) total = 0
            const momentum = now - last < 90 && now - lastChange < 1100 && Math.abs(amount) < 12
            last = now
            if (now - lastChange < 570 || momentum) return
            total += amount
            if (Math.abs(total) < 20) return
            step(Math.sign(total))
            total = 0
            lastChange = now
        }
        function keys(e: KeyboardEvent) {
            if (blocked() || e.ctrlKey || e.metaKey || e.altKey) return
            keyboard.current = true
            if (expanded) {
                if (e.key === "Escape") {
                    if (info) {
                        setInfo(false)
                        viewButton.current?.focus({ preventScroll: true })
                    } else collapse()
                }
                return
            }
            if (["ArrowUp", "ArrowLeft", "PageUp", "ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) {
                e.preventDefault()
                if (!e.repeat) step(["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key) ? -1 : 1)
            }
        }
        home.addEventListener("wheel", wheel, { passive: false })
        window.addEventListener("keydown", keys)
        return () => {
            home.removeEventListener("wheel", wheel)
            window.removeEventListener("keydown", keys)
        }
    }, [expanded, info, step, collapse])

    return (
        <div className="showcase" ref={area} data-expanded={expanded} data-info={info}
            role="region" aria-label="Explore" aria-roledescription="carousel"
            onPointerDown={e => {
                keyboard.current = false
                if (expanded || e.button !== 0 || (e.target as Element).closest("a,.slide-dots")) return
                drag.current = { y: e.clientY, start: performance.now(), moved: false, active: true }
            }}
            onPointerMove={e => {
                if (expanded) return
                const y = e.clientY - drag.current.y
                if (drag.current.active && Math.abs(y) > 8) {
                    drag.current.moved = true
                    e.currentTarget.setPointerCapture(e.pointerId)
                    panel.current?.style.setProperty("--drag", Math.max(-65, Math.min(65, y * .35)) + "px")
                } else if (e.pointerType === "mouse" && panel.current) {
                    const rect = panel.current.getBoundingClientRect()
                    const x = (e.clientX - rect.left) / rect.width - .5
                    const dy = (e.clientY - rect.top) / rect.height - .5
                    const near = Math.abs(x) < .53 && Math.abs(dy) < .53
                    panel.current.style.setProperty("--mx", (near ? -x * 17 : 0) + "px")
                    panel.current.style.setProperty("--my", (near ? -dy * 17 : 0) + "px")
                }
            }}
            onPointerLeave={() => {
                panel.current?.style.removeProperty("--mx")
                panel.current?.style.removeProperty("--my")
            }}
            onPointerCancel={() => {
                drag.current.active = false
                panel.current?.style.removeProperty("--drag")
            }}
            onPointerUp={e => {
                if (!drag.current.active) return
                const dy = e.clientY - drag.current.y
                if (Math.abs(dy) > 45 || (Math.abs(dy) > 18 && performance.now() - drag.current.start < 240)) step(-Math.sign(dy))
                drag.current.active = false
                panel.current?.style.removeProperty("--drag")
            }}>
            <div className="showcase-title" aria-hidden={!expanded}>
                <h2>{slide.title}</h2><p>{slide.detail}</p>
                <div className="dock" role="group" aria-label={`${slide.title} actions`}>
                    <button ref={closeButton} type="button" className="tool tool-primary" aria-label="Back to Home"
                        data-hint="Back" onClick={collapse}><ChevronLeft /></button>
                    <button ref={viewButton} type="button" className="tool" aria-label={viewAction}
                        data-hint={viewAction} aria-expanded={info} aria-controls="collection-preview"
                        onClick={() => setInfo(!info)}>
                        {info ? <ImageIcon /> : <List />}
                    </button>
                    <Link className="tool open-collection" href={slide.href} aria-label={`Open ${slide.title}`}>
                        <span>Open <span className="collection-name">{slide.title}</span></span>
                        <ArrowUpRight aria-hidden />
                    </Link>
                </div>
            </div>
            <div className="card-rack" data-direction={direction}>
                <div className="rack-backs" aria-hidden>
                    {[-2,-1,1,2].map(n => <i key={n} style={{ "--slot": n, "--side": Math.sign(n) } as CSSProperties} />)}
                </div>
                <div className="card-panel" id="collection-preview" ref={panel}>
                    {previous >= 0 && !expanded && <div className="card-out" key={previous} aria-hidden
                        onAnimationEnd={e => {
                            if (e.target === e.currentTarget) setPosition(old => ({ ...old, previous: -1 }))
                        }}>
                        <Cover slide={slides[previous]} />
                    </div>}
                    <div className="card-in" key={slide.id}>
                        <Cover slide={slide} />
                    </div>
                    {!expanded ? <>
                        <button type="button" className="card-hit" ref={expandButton} aria-label={`Explore ${slide.title}`}
                            onClick={e => { if (!e.detail) drag.current.moved = false; expand() }} />
                        <Link className="title-hit" href={slide.href} aria-label={`Open ${slide.title}`}>{slide.title}<ArrowUpRight aria-hidden /></Link>
                    </> : !info && <Link className="card-hit" href={slide.href} aria-label={`Visit ${slide.title}`} />}
                    {info && <div className="card-reading">{summaries[slide.id]}</div>}
                </div>
            </div>
            <div className="slide-dots" role="group" aria-label="Choose a section">
                {slides.map((item, index) => (
                    <button type="button" key={item.id} aria-label={item.title} aria-current={index === current ? "true" : undefined}
                        onClick={() => { if (index !== current) step(index - current) }}><span>{item.title}</span></button>
                ))}
            </div>
            <div aria-live="polite" className="sr-only">{current+1} / {slides.length} · {slide.title}</div>
        </div>
    )
}
