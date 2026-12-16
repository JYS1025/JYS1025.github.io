"use client"

import { useEffect, useRef, type ReactNode, type RefObject } from "react"
import type { Aim, Matrix } from "./geometry"
import type { Drive } from "./motion"

type Scene = {
    height: number
    paint(dt: number, cursor: Aim | null, sx: number, sy: number, drive?: Drive | null): Matrix
    dispose(): void
}
export type CreateScene = (canvas: HTMLCanvasElement, signal: AbortSignal, redraw: () => void) =>
    Scene | null | Promise<Scene | null>

function mount(canvas: HTMLCanvasElement, shadow: HTMLElement, create: CreateScene, drive?: RefObject<Drive | null>) {
    const container = canvas.parentElement!
    // The figure, including its shadow, can travel across the playground.
    // Its untransformed anchor keeps the WebGL resolution and projection stable.
    const anchor = container.parentElement!
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    const events = new AbortController()
    const options = { signal: events.signal, passive: true }
    let view = anchor.getBoundingClientRect()
    let pointer: Aim | null = null
    let frame = 0, last = 0, visible = false, paused = false
    let load: AbortController | undefined
    let scene: Scene | null = null

    function schedule() {
        if (!frame && visible && !paused && scene && !document.hidden) frame = requestAnimationFrame(draw)
    }

    function draw(now: number) {
        frame = 0
        if (!visible || !scene || paused || !view.width || !view.height || document.hidden) return
        const dt = reduced.matches || !last ? 0 : Math.min(.05, (now - last) / 1000)
        last = now
        const target = pointer && !reduced.matches ? {
            x: (pointer.x - view.left - view.width * .5) / view.height,
            y: (pointer.y - view.top - view.height * .27) / view.height,
        } : null
        const scale = 2 / scene.height
        const floor = scene.paint(dt, target, scale * view.height / view.width, scale, drive?.current)

        // Project the ground contact through the same camera as the mesh.
        const pixels = view.height / (scene.height * (1 - floor[14] * .092))
        shadow.style.transform = `translate(-50%, -50%) translate(${floor[12] * pixels}px, ${-floor[13] * pixels}px)`
        if (!container.hasAttribute("data-ready")) container.dataset.ready = "true"
        if (!reduced.matches) schedule()
    }

    function refresh() {
        last = 0
        cancelAnimationFrame(frame)
        frame = 0
        schedule()
    }

    function disposeScene() {
        load?.abort()
        scene?.dispose()
        scene = null
        delete container.dataset.ready
        refresh()
    }

    async function init() {
        const request = new AbortController()
        load = request
        try {
            const next = await create(canvas, request.signal, schedule)
            if (request.signal.aborted) return next?.dispose()
            scene = next
            refresh()
        } catch (error) {
            if (!request.signal.aborted) console.warn("Could not display the 3D figure.", error)
        }
    }

    const size = new ResizeObserver(() => {
        view = anchor.getBoundingClientRect()
        const ratio = Math.min(2, Math.max(1.5, window.devicePixelRatio))
        canvas.width = Math.max(1, Math.round(view.width * ratio))
        canvas.height = Math.max(1, Math.round(view.height * ratio))
        refresh()
    })
    size.observe(canvas)
    const viewport = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        refresh()
    })
    viewport.observe(canvas)
    function reposition() { view = anchor.getBoundingClientRect() }
    window.addEventListener("scroll", reposition, options)
    window.addEventListener("resize", reposition, options)
    window.addEventListener("pointermove", event => {
        if (event.isPrimary && event.pointerType !== "touch" && !paused) {
            pointer = { x: event.clientX, y: event.clientY }
        }
    }, options)
    function lookAround() { pointer = null }
    window.addEventListener("blur", lookAround, options)
    document.documentElement.addEventListener("pointerleave", lookAround, options)
    document.addEventListener("visibilitychange", refresh, options)
    reduced.addEventListener("change", refresh, options)
    canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault()
        disposeScene()
    }, { signal: events.signal })
    canvas.addEventListener("webglcontextrestored", init, options)
    init()

    return {
        pause(value: boolean) {
            paused = value
            if (paused) pointer = null
            refresh()
        },
        dispose() {
            viewport.disconnect()
            size.disconnect()
            events.abort()
            disposeScene()
        },
    }
}

export function Stage({ create, paused, children, drive }: {
    create: CreateScene, paused: boolean, children: ReactNode, drive?: RefObject<Drive | null>
}) {
    const canvas = useRef<HTMLCanvasElement>(null)
    const shadow = useRef<HTMLElement>(null)
    const control = useRef<ReturnType<typeof mount> | null>(null)
    useEffect(() => {
        const animation = mount(canvas.current!, shadow.current!, create, drive)
        control.current = animation
        return () => animation.dispose()
    }, [create, drive])
    useEffect(() => { control.current?.pause(paused) }, [paused])

    return (
        <span className="rolling-figure" aria-hidden>
            {children}
            <i ref={shadow} />
            <canvas ref={canvas} />
        </span>
    )
}
