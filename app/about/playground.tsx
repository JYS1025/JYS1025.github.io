"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { ArrowUpRight, ChevronLeft, RotateCcw, Route } from "lucide-react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"
import { createBB8 } from "./robot/bb8"
import type { Drive } from "./robot/motion"
import { Stage } from "./robot/stage"
import { startExperiment } from "./experiment"

const RollingCamera = dynamic(() => import("./camera/rolling-camera"), { ssr: false })

export function Playground() {
    const [open, setOpen] = useState(false)
    const [preview, setPreview] = useState(false)
    const trigger = useRef<HTMLButtonElement>(null)
    const drive = useRef<Drive | null>(null)
    const stage = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const sync = () => {
            // The former galleries used #photos and #flight.
            setOpen(["#playground", "#photos", "#flight"].includes(location.hash))
            setPreview(new URLSearchParams(location.search).get("preview") === "camera")
        }
        sync()
        window.addEventListener("popstate", sync)
        window.addEventListener("hashchange", sync)
        return () => {
            window.removeEventListener("popstate", sync)
            window.removeEventListener("hashchange", sync)
        }
    }, [])

    function toggle(next: boolean) {
        if (next) window.history.pushState({ playground: true }, "", "#playground")
        else if (window.history.state?.playground || window.history.state?.aboutPhotos) window.history.back()
        else window.history.replaceState(window.history.state, "", location.pathname + location.search)
        setOpen(next)
    }

    return (
        <Dialog.Root open={open} onOpenChange={toggle}>
            <Dialog.Trigger className="play-trigger" ref={trigger}
                aria-label={preview ? "Open playground" : "BB-8 · Open playground"}>
                <span className="play-anchor">
                    {preview ? <RollingCamera paused={false} /> : (
                        <Stage create={createBB8} drive={drive} paused={false}>
                            <Image src="/bb-8.svg" width={234} height={316} alt="" draggable={false} loading="eager" />
                        </Stage>
                    )}
                </span>
                <span className="play-label">Open playground <ArrowUpRight aria-hidden /></span>
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="play-backdrop" />
                <Dialog.Content className="playground" onOpenAutoFocus={event => {
                    event.preventDefault()
                    stage.current?.focus({ preventScroll: true })
                }}>
                    <Field stage={stage} trigger={trigger} drive={drive} />
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    )
}

function Field({ stage, trigger, drive }: {
    stage: RefObject<HTMLDivElement | null>
    trigger: RefObject<HTMLButtonElement | null>
    drive: RefObject<Drive | null>
}) {
    const [trace, setTrace] = useState(false)
    const controller = useRef<ReturnType<typeof startExperiment> | null>(null)
    useLayoutEffect(() => {
        const game = startExperiment(stage.current!, trigger.current!, drive)
        controller.current = game
        return () => game.dispose()
    }, [stage, trigger, drive])

    return (
        <div ref={stage} className="play-stage" tabIndex={-1}>
            <Dialog.Description className="sr-only">
                Steer with the arrow keys, WASD or a drag. Hold Shift for speed. Click the floor to roll to a point.
                Roll through orange rings to collect rewards. Press R to reset or Escape to return to About.
            </Dialog.Description>
            <div className="play-surface">
                <canvas className="play-ground" aria-hidden />
            </div>
            <canvas className="play-front" aria-hidden />
            <div className="play-stick" aria-hidden><i /></div>
            <header className="play-header">
                <Dialog.Close className="tool tool-primary" aria-label="Return to About"><ChevronLeft aria-hidden /></Dialog.Close>
                <Dialog.Title>Playground</Dialog.Title>
                <button className="tool" type="button" aria-label="Reset playground" title="Reset (R)"
                    onClick={() => controller.current?.reset()}>
                    <RotateCcw aria-hidden />
                </button>
            </header>
            <footer className="play-footer">
                <button type="button" aria-pressed={trace} onClick={() => {
                    setTrace(!trace)
                    controller.current?.showTrace(!trace)
                }}>
                    <Route aria-hidden /> Trajectory
                </button>
                <span>Reward <b className="play-reward">0</b></span>
                <span className="play-hint"><span>WASD or arrow keys · </span>Drag to steer</span>
            </footer>
        </div>
    )
}
