"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Pause, Play } from "lucide-react"
import * as Dialog from "@radix-ui/react-dialog"
import { airplane } from "./airplane"
import { album, photo } from "./scenes"

const photos = album.flatMap(({ code, photos }) => photos.map(id => ({ code, id })))
const loop = (n: number) => ((n % photos.length) + photos.length) % photos.length
// Points at unit camera depth. The same depth is used for position and scale.
const layout = [
    [-.34,-.08], [.38,.02], [-.31,.22], [.29,-.23],
    [-.33,-.2], [.4,.18], [-.43,.02], [.3,-.12],
]

export function Flight() {
    const stage = useRef<HTMLDivElement>(null)
    const aircraft = useRef<HTMLCanvasElement>(null)
    const [code, setCode] = useState(photos[0].code)
    const [paused, setPaused] = useState(false)
    const stopped = useRef(false)
    const pointer = useRef([0,0])

    useEffect(() => { stopped.current = paused }, [paused])
    useEffect(() => {
        const field = stage.current!, canvas = aircraft.current!
        const images = Array.from(field.querySelectorAll("img"))
        const ctx = canvas.getContext("2d")!
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
        const preferMotion = () => setPaused(reduced.matches)
        preferMotion()
        reduced.addEventListener("change", preferMotion)
        let frame = 0, last = 0, position = -.7, offset = 0, destination = 0
        let x = 0, y = 0, angle = 0, clock = 0, current = ""
        let width = 0, height = 0, scale = 0, dirty = true
        const size = new ResizeObserver(() => {
            width = field.clientWidth
            height = field.clientHeight
            scale = Math.min(width * (width < height ? .39 : .285), height * .52)
            for (const img of images) img.style.width = scale + "px"
            dirty = true
        })
        size.observe(field)

        function paint(now: number) {
            frame = requestAnimationFrame(paint)
            if (now - last < 15) return
            const dt = Math.min(.055, (now-last)/1000)
            last = now
            if (stopped.current && Math.abs(offset - destination) < .001 && !dirty) return
            dirty = false
            if (!stopped.current) {
                clock += dt
                position += dt * .56
                x += (pointer.current[0]-x) * (1 - Math.exp(-3.6*dt))
                y += (pointer.current[1]-y) * (1 - Math.exp(-3.6*dt))
                angle += (pointer.current[0] - x - angle) * (1 - Math.exp(-4*dt))
            }
            offset = reduced.matches ? destination : offset + (destination-offset) * (1-Math.exp(-6*dt))
            const traveled = position + offset
            const label = photos[Math.floor(loop(traveled+1))].code
            if (label !== current) {
                current = label
                setCode(label)
            }
            for (let i=0; i<images.length; i++) {
                const distance = loop(i-traveled)
                const img = images[i]
                if (distance > 7.25 || distance < .24) {
                    img.style.visibility = "hidden"
                    continue
                }
                const [sx,sy] = layout[i % layout.length]
                const zoom = 1 / distance
                const offsetX = (sx - x*.13) * Math.max(width,scale*3.25) * zoom
                const offsetY = (sy - y*.1) * Math.min(height,width*2) * zoom
                img.style.visibility = "visible"
                img.style.zIndex = String(10-Math.floor(distance))
                img.style.opacity = String(Math.min(1,(7.25-distance)*.8,(distance-.24)*3))
                img.style.transform = `translate3d(${offsetX}px,${offsetY}px,0) translate(-50%,-50%) scale(${zoom})`
            }

            canvas.style.transform = `translate(-50%,-50%) translate(${x*width*.095}px,${y*height*.095 + Math.sin(clock*1.5)*4}px)`
            ctx.clearRect(0,0,480,256)
            ctx.save()
            ctx.translate(240,135)
            ctx.rotate(angle*.54 + x*.15 + Math.sin(clock*.8)*.07)
            const tilt = .16 + y*.15
            const pitch = Math.sqrt(1-tilt*tilt)
            airplane(ctx, 402, [1,0,0], [0,-tilt,-pitch], [0,-pitch,tilt])
            ctx.restore()
        }
        function wheel(e: WheelEvent) {
            if (e.ctrlKey) return
            destination += Math.max(-.35, Math.min(.35, (e.deltaY || e.deltaX) / 520))
        }
        function key(e: KeyboardEvent) {
            if (e.key === "ArrowRight" || e.key === "ArrowDown") destination++
            if (e.key === "ArrowLeft" || e.key === "ArrowUp") destination--
            if (e.code === "Space" && (e.target as Element).tagName !== "BUTTON") {
                e.preventDefault()
                setPaused(value => !value)
            }
        }
        field.addEventListener("wheel",wheel,{ passive: true })
        window.addEventListener("keydown",key)
        frame = requestAnimationFrame(paint)
        return () => {
            cancelAnimationFrame(frame)
            field.removeEventListener("wheel",wheel)
            window.removeEventListener("keydown", key)
            reduced.removeEventListener("change", preferMotion)
            size.disconnect()
        }
    }, [])
    return (
        <>
            <div className="flight-stage" ref={stage} aria-hidden
                onPointerMove={event => {
                    const box = event.currentTarget.getBoundingClientRect()
                    pointer.current = [2*event.clientX/box.width-1, 2*event.clientY/box.height-1]
                }}
                onPointerLeave={() => { pointer.current = [0,0] }}>
                {photos.map(({id}) => (
                    <Image key={id} alt="" src={photo(id)} loading="eager" draggable={false} width={740} height={500} />
                ))}
                <canvas ref={aircraft} width={480} height={256} />
            </div>
            <Dialog.Close className="return-flight" aria-label="Return to About">
                <span className="split-sign" key={code} aria-hidden>
                    {code.split("").map((letter,i) => <span key={i}>{letter}</span>)}
                </span>
                Click to return
            </Dialog.Close>
            <div className="flight-controls">
                <button type="button" aria-label={paused ? "Play flight" : "Pause flight"} onClick={() => setPaused(!paused)}>
                    {paused ? <Play /> : <Pause />}
                </button>
                <a href="https://unsplash.com/" target="_blank" rel="noreferrer">Sample photos · Unsplash</a>
            </div>
        </>
    )
}
