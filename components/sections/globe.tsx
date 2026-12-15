"use client"

import { useEffect, useRef, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { mountEarth } from "./render-earth"
import { Flight } from "./flight"

export function Globe() {
    const canvas = useRef<HTMLCanvasElement>(null)
    const gallery = useRef<HTMLDivElement>(null)
    const [open, setOpen] = useState(false)

    useEffect(() => {
        if (canvas.current) return mountEarth(canvas.current)
    }, [])

    useEffect(() => {
        const sync = () => setOpen(location.hash === "#flight")
        sync()
        window.addEventListener("popstate", sync)
        window.addEventListener("hashchange", sync)
        return () => {
            window.removeEventListener("popstate", sync)
            window.removeEventListener("hashchange", sync)
        }
    }, [])

    function toggle(next: boolean) {
        if (next) window.history.pushState({ flight: true }, "", "#flight")
        else if (window.history.state?.flight) window.history.back()
        else window.history.replaceState(null, "", location.pathname)
        setOpen(next)
    }

    return (
        <div className="globe-slot">
            <Dialog.Root open={open} onOpenChange={toggle}>
                <Dialog.Trigger className="earth" aria-label="Open the travel gallery">
                    <canvas width="480" height="480" ref={canvas} aria-hidden />
                    <span>Click to travel</span>
                </Dialog.Trigger>
                <Dialog.Portal>
                    <Dialog.Overlay className="flight-overlay" />
                    <Dialog.Content ref={gallery} className="flight" onOpenAutoFocus={event => {
                        event.preventDefault()
                        gallery.current?.focus({ preventScroll: true })
                    }}>
                        <Dialog.Title className="sr-only">Travel gallery</Dialog.Title>
                        <Dialog.Description className="sr-only">
                            Fly through a collection of sample landscapes from Unsplash. Move or drag to steer.
                            Use arrow keys to browse, Space to pause, and Escape to return.
                        </Dialog.Description>
                        <Flight />
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        </div>
    )
}
