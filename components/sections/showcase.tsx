"use client"

import Link from "next/link"
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { AnimatePresence, useMotionValueEvent, usePresence, useSpring, type MotionValue } from "framer-motion"
import { ArrowUpRight, ChevronLeft, Grid2X2, Image as ImageIcon, List, Pause, Play } from "lucide-react"
import { CollectionArt } from "./collection-art"
import { MediaArt, MediaPanel } from "./home-media"

const slides = [
    { title: "Blog", detail: "Essays & book reviews", id: "blog", href: "/blog" },
    { title: "Projects", detail: "Open source work", id: "projects", href: "/projects" },
    { title: "Publications", detail: "Research writing", id: "research", href: "/publications" },
    { title: "Music", detail: "Listening diary", id: "music" },
    { title: "Photographs", detail: "Selected frames", id: "photographs" },
] as const

type Slide = typeof slides[number]
type Archive = Extract<Slide, { href: string }>
const wrap = (n: number) => ((n % slides.length) + slides.length) % slides.length
const nearest = (distance: number) => distance - Math.round(distance / slides.length) * slides.length
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

// The first slot folds the cover flat. Further slots slide into the faded stack.
function cardStyle(distance: number) {
    const tilt = Math.max(-1, Math.min(1, distance))
    const depth = distance - tilt
    const layer = Math.abs(depth)
    return {
        transform: `translateY(calc(var(--rail) * ${tilt} + var(--layer-gap) * ${depth})) scale(${1 - .2 * tilt * tilt}) rotateX(${tilt * 98}deg)`,
        opacity: layer <= 1 ? 1 - .32 * layer : Math.max(0, .68 * (2 - layer)),
    }
}

function coverOpacity(distance: number) {
    const t = Math.max(0, Math.min(1, (Math.abs(distance) - .34) / .62))
    return 1 - t * t * (3 - 2 * t)
}

// A blank card fills the opposite side when the cover wraps around, already face down.
const opposite = (distance: number) => distance < 0 ? distance + slides.length : distance - slides.length

function Cover({ index, position, active, children }: {
    index: number, position: MotionValue<number>, active: boolean, children: ReactNode
}) {
    const slide = slides[index]
    const initial = nearest(index)
    const card = useRef<HTMLDivElement>(null)
    const cover = useRef<HTMLDivElement>(null)
    const back = useRef<HTMLDivElement>(null)
    useMotionValueEvent(position, "change", value => {
        const distance = nearest(index - value)
        Object.assign(card.current!.style, cardStyle(distance))
        Object.assign(back.current!.style, cardStyle(opposite(distance)))
        cover.current!.style.opacity = String(coverOpacity(distance))
        if (slide.id === "music") cover.current!.style.setProperty("--away", String(Math.min(1, Math.abs(distance))))
    })

    return <>
        <div ref={back} aria-hidden className="rack-back" style={cardStyle(opposite(initial))} />
        <div ref={card} aria-hidden className="card-slide" data-active={active} style={cardStyle(initial)}>
            <div ref={cover} className={`card-cover cover-${slide.id}`} style={{ opacity: coverOpacity(initial) }}>
                {children}
                <span className="cover-title">{slide.title}<ArrowUpRight /></span>
            </div>
        </div>
    </>
}

// Keep the outgoing list or player visible just long enough for its CSS fade.
function PreviewContent({ children }: { children: ReactNode }) {
    const [present, remove] = usePresence()
    return (
        <div className="preview-content" inert={!present} onAnimationEnd={event => {
            if (event.target === event.currentTarget) remove?.()
        }}>
            {children}
        </div>
    )
}

export function Showcase({ summaries }: { summaries: Record<Archive["id"], ReactNode> }) {
    // One continuous position, in cards. Retargeting preserves the velocity of the entire rack.
    const position = useSpring(0, { stiffness: 169, damping: 25 })
    const target = useRef(0)
    const [current, setCurrent] = useState(0)
    const [expanded, setExpanded] = useState(false)
    const [info, setInfo] = useState(false)
    const [selection, setSelection] = useState({ music: 0, photographs: 0 })
    const [playing, setPlaying] = useState(false)
    const area = useRef<HTMLDivElement>(null)
    const panel = useRef<HTMLDivElement>(null)
    const expandButton = useRef<HTMLButtonElement>(null)
    const closeButton = useRef<HTMLButtonElement>(null)
    const viewButton = useRef<HTMLButtonElement>(null)
    const keyboard = useRef(false)
    const drag = useRef({ y: 0, start: 0, origin: 0, height: 1, moved: false, pointer: -1 })
    const slide = slides[current]
    const media = "href" in slide ? null : slide.id
    const viewAction = info ? "Show cover" : media === "photographs" ? "Show contact sheet" : media === "music" ? "Show track list" : "Show list"
    const playAction = playing ? "Pause" : media === "music" ? "Play" : "Slideshow"

    const chooseMedia = useCallback((index: number) => {
        if (!media) return
        setSelection(previous => ({ ...previous, [media]: index }))
        if (info) viewButton.current?.focus({ preventScroll: true })
        setInfo(false)
    }, [info, media])

    useMotionValueEvent(position, "change", value => {
        const index = wrap(expanded ? target.current : Math.round(value))
        if (index !== current) setCurrent(index)
    })

    const goTo = useCallback((next: number, instant = false) => {
        target.current = next
        if (instant || reducedMotion()) position.jump(next)
        else position.set(next)
    }, [position])

    const step = useCallback((direction: number) => {
        const next = target.current + direction
        // Keep rapid key presses from queuing a long spin after input stops.
        goTo(Math.abs(next - position.get()) <= 2 ? next : target.current)
    }, [goTo, position])

    function select(index: number) {
        const center = Math.round(position.get())
        goTo(center + nearest(index - center))
    }

    // A preview is addressable and the browser's Back key collapses it.
    const collapse = useCallback(() => {
        setPlaying(false)
        if (window.history.state?.fromShowcase) window.history.back()
        else {
            window.history.replaceState(null, "", window.location.pathname)
            setExpanded(false)
            setInfo(false)
            expandButton.current?.focus({ preventScroll: true })
        }
    }, [])

    // Remember the cover on this home entry, so a new visit still starts at Blog.
    function rememberCover() {
        window.history.replaceState({ ...window.history.state, showcaseCover: slide.id }, "")
    }

    function expand() {
        if (drag.current.moved) return
        select(current)
        rememberCover()
        window.history.pushState({ fromShowcase: true }, "", "#view-" + slide.id)
        setExpanded(true)
    }

    useLayoutEffect(() => {
        function restore() {
            const index = slides.findIndex(item => location.hash === "#view-" + item.id)
            const cover = index >= 0 ? index : slides.findIndex(item => item.id === history.state?.showcaseCover)
            if (cover >= 0 && wrap(target.current) !== cover) goTo(cover, true)
            setExpanded(index >= 0)
            setInfo(false)
            setPlaying(false)
        }
        restore()
        window.addEventListener("popstate", restore)
        window.addEventListener("hashchange", restore)
        return () => {
            window.removeEventListener("popstate", restore)
            window.removeEventListener("hashchange", restore)
        }
    }, [goTo])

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
        let total = 0, last = 0, previous = 0, lastChange = -Infinity
        let consumed = false
        let settle: number | undefined
        const blocked = () => document.querySelector('[role="dialog"]')
        function wheel(e: WheelEvent) {
            if (expanded || e.ctrlKey || e.metaKey || e.shiftKey || drag.current.pointer !== -1 || blocked()) return
            const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1
            if (!e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
            e.preventDefault()
            const now = performance.now()
            const amount = e.deltaY * unit
            // Ignore a trackpad's decaying tail, but accept fresh impulses and repeated wheel notches.
            const impulse = Math.abs(amount) > Math.max(10, Math.abs(previous) * 1.6)
            const notch = e.deltaMode !== 0 || (amount === previous && Math.abs(amount) >= 40 && now - last > 35)
            const renewed = consumed && now - lastChange > 220 && (impulse || notch)
            if (now - last > 145 || previous * amount < 0 || renewed) {
                total = 0
                consumed = false
            }
            last = now
            previous = amount
            if (consumed) return
            window.clearTimeout(settle)
            total += amount
            if (Math.abs(total) >= 36) {
                step(Math.sign(total))
                consumed = true
                lastChange = now
            } else if (!reducedMotion()) {
                position.set(target.current + total / 220)
                settle = window.setTimeout(() => {
                    if (drag.current.pointer === -1 || !drag.current.moved) position.set(target.current)
                }, 145)
            }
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
                if (!e.repeat && drag.current.pointer === -1) step(["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key) ? -1 : 1)
            }
        }
        home.addEventListener("wheel", wheel, { passive: false })
        window.addEventListener("keydown", keys)
        return () => {
            window.clearTimeout(settle)
            home.removeEventListener("wheel", wheel)
            window.removeEventListener("keydown", keys)
        }
    }, [expanded, info, step, collapse, position])

    return (
        <div className="showcase" ref={area} data-expanded={expanded} data-info={info}
            role="region" aria-label="Explore" aria-roledescription="carousel"
            onPointerDown={e => {
                keyboard.current = false
                const element = e.target as Element
                if (expanded || !e.isPrimary || e.button !== 0 || element.closest("a,.slide-dots")) return
                element.setPointerCapture(e.pointerId)
                drag.current = {
                    y: e.clientY, start: performance.now(), origin: 0,
                    height: panel.current!.getBoundingClientRect().height, moved: false, pointer: e.pointerId,
                }
            }}
            onPointerMove={e => {
                if (expanded || !e.isPrimary) return
                const gesture = drag.current
                const y = e.clientY - gesture.y
                if (gesture.pointer === e.pointerId) {
                    if (!gesture.moved) {
                        if (Math.abs(y) < 6) return
                        gesture.origin = position.get()
                        gesture.moved = true
                        e.currentTarget.setPointerCapture(e.pointerId)
                    }
                    if (!reducedMotion()) position.jump(gesture.origin - Math.max(-1, Math.min(1, y / gesture.height)))
                } else if (e.pointerType === "mouse" && panel.current) {
                    const rect = panel.current.parentElement!.getBoundingClientRect()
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
            onPointerCancel={e => {
                if (drag.current.pointer !== e.pointerId) return
                drag.current.pointer = -1
                goTo(target.current)
            }}
            onPointerUp={e => {
                const gesture = drag.current
                if (gesture.pointer !== e.pointerId) return
                gesture.pointer = -1
                if (!gesture.moved) return
                const dy = e.clientY - gesture.y
                const flick = Math.abs(dy) > 18 && performance.now() - gesture.start < 240
                const change = Math.abs(dy) > gesture.height * .18 || flick
                goTo(change ? Math.round(gesture.origin) - Math.sign(dy) : target.current)
            }}>
            <div className="showcase-title" inert={!expanded}>
                <h2>{slide.title}</h2><p>{slide.detail}</p>
                <div className="dock" role="group" aria-label={`${slide.title} actions`}>
                    <button ref={closeButton} type="button" className="tool tool-primary" aria-label="Back to Home"
                        data-hint="Back" onClick={collapse}><ChevronLeft /></button>
                    <button ref={viewButton} type="button" className="tool" aria-label={viewAction}
                        data-hint={viewAction} aria-expanded={info} aria-controls="collection-preview"
                        onClick={() => {
                            if (media === "photographs") setPlaying(false)
                            setInfo(!info)
                        }}>
                        {info ? <ImageIcon /> : media === "photographs" ? <Grid2X2 /> : <List />}
                    </button>
                    {"href" in slide ? <Link className="tool open-collection" href={slide.href} aria-label={`Open ${slide.title}`}>
                        <span>Open <span className="collection-name">{slide.title}</span></span>
                        <ArrowUpRight aria-hidden />
                    </Link> : <button type="button" className="tool open-collection play-media"
                        onClick={() => { setInfo(false); setPlaying(!playing) }}>
                        {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                        <span>{playAction}</span>
                    </button>}
                </div>
            </div>
            <div className="card-rack">
                <div className="card-panel" id="collection-preview" ref={panel}>
                    {slides.map((item, index) =>
                        <Cover key={item.id} index={index} position={position} active={current === index}>
                            {"href" in item ? <CollectionArt title={item.title} /> :
                                <MediaArt kind={item.id} index={selection[item.id]} playing={expanded && current === index && playing} />}
                        </Cover>
                    )}
                    {!expanded ? <>
                        <button type="button" className="card-hit" ref={expandButton} aria-label={`Explore ${slide.title}`}
                            onClick={e => { if (!e.detail) drag.current.moved = false; expand() }} />
                        {"href" in slide && <Link className="title-hit" href={slide.href} onNavigate={rememberCover}
                            aria-label={`Open ${slide.title}`}>{slide.title}<ArrowUpRight aria-hidden /></Link>}
                    </> : "href" in slide && !info && (
                        <Link className="card-hit" href={slide.href} aria-label={`Visit ${slide.title}`} />
                    )}
                    <AnimatePresence>
                        {expanded && (media || info) && (
                            <PreviewContent>
                                {"href" in slide ? <div className="card-reading">{summaries[slide.id]}</div> :
                                    <MediaPanel kind={slide.id} index={selection[slide.id]} choose={chooseMedia}
                                        playing={playing} setPlaying={setPlaying} info={info} />}
                            </PreviewContent>
                        )}
                    </AnimatePresence>
                </div>
            </div>
            <div className="slide-dots" role="group" aria-label="Choose a section" inert={expanded}>
                {slides.map((item, index) => (
                    <button type="button" key={item.id} aria-label={item.title} aria-current={index === current ? "true" : undefined}
                        onClick={() => select(index)}><span>{item.title}</span></button>
                ))}
            </div>
            <div aria-live="polite" className="sr-only">{current+1} / {slides.length} · {slide.title}</div>
        </div>
    )
}
