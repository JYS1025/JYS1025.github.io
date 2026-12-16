"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { ArrowUpRight, ChevronLeft, Fingerprint, RotateCcw, Route } from "lucide-react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"
import { createBB8 } from "./robot/bb8"
import type { Drive } from "./robot/motion"
import { Stage } from "./robot/stage"
import { startExperiment } from "./experiment"
import type { Phase } from "./driver"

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

const labels: Record<Phase, string> = {
    off: "Mimic off", ready: "Mimic on", watching: "Watching", mimicking: "Mimicking", seeking: "Autopilot",
}

function MimicMark({ phase }: { phase: Phase }) {
    if (phase !== "mimicking") return <Fingerprint aria-hidden />

    // The fingerprint ridges open into parallel traces of the same movement.
    return (
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
            <path pathLength="1" d="M2.6 9.4C7 8.9 7.4 2.8 14.6 2.8" />
            <path pathLength="1" d="M2 13.5C8.9 13.5 9.2 6.6 15.1 6.6C18.2 6.6 20 8 21.8 9.6" />
            <path pathLength="1" d="M2.7 17.4C11.5 17.4 11.1 10.5 15.8 10.5C18.5 10.5 20 13 22 13.9" />
            <path pathLength="1" d="M6.1 20.8C13 20 13.5 14.5 16.2 14.5C17.7 14.5 18.5 16.5 20.2 17.4" />
        </svg>
    )
}

function Field({ stage, trigger, drive }: {
    stage: RefObject<HTMLDivElement | null>
    trigger: RefObject<HTMLButtonElement | null>
    drive: RefObject<Drive | null>
}) {
    const [trace, setTrace] = useState(false)
    const [phase, setPhase] = useState<Phase>("ready")
    const controller = useRef<ReturnType<typeof startExperiment> | null>(null)
    useLayoutEffect(() => {
        const game = startExperiment(stage.current!, trigger.current!, drive, setPhase)
        controller.current = game
        return () => game.dispose()
    }, [stage, trigger, drive])

    return (
        <div ref={stage} className="play-stage" tabIndex={-1}>
            <Dialog.Description className="sr-only">
                Steer with the arrow keys, WASD or a drag. Hold Shift for speed. Click the floor to roll to a point.
                With Mimic enabled, pause to see BB-8 use your turns and rhythm to reach the next ring. Steer to take over.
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
                <button className="play-mimic" data-phase={phase} type="button" aria-label="Mimic my driving"
                    aria-pressed={phase !== "off"} title={phase === "off" ? "Enable imitation" : "Switch to manual driving"}
                    onClick={() => controller.current?.toggleMimic()}>
                    <MimicMark phase={phase} /><span aria-live="polite">{labels[phase]}</span>
                </button>
                <button className="tool" type="button" aria-label="Reset playground" title="Reset & forget gesture (R)"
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
                <span className="play-hint">
                    {phase === "watching" ? "Pause to let BB-8 try"
                        : phase === "mimicking" || phase === "seeking" ? "Steer to take over"
                        : <><span>WASD or arrow keys · </span>Drag to steer</>}
                </span>
            </footer>
        </div>
    )
}
