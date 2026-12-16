"use client"

import { Camera } from "lucide-react"
import { Stage, type CreateScene } from "../robot/stage"
import { buildCamera } from "./model"
import { movement, sceneHeight, tilt } from "./motion"
import { renderer } from "./render"

const createCamera: CreateScene = (canvas, _signal, redraw) => {
    const camera = buildCamera()
    const surface = renderer(canvas, camera, redraw)
    if (!surface) return null
    const move = movement()
    return {
        height: sceneHeight,
        paint(dt, target, sx, sy) {
            const pose = move(dt, target)
            camera.roller.transform = pose.roller
            camera.shoe.transform = pose.shoe
            camera.head.transform = pose.head
            camera.shutter.transform = pose.shutter
            camera.tube.transform = pose.tube
            surface.paint(sx, sy, tilt, dt ? pose.blink : 0, pose.aim)
            return pose.floor
        },
        dispose: surface.dispose,
    }
}

export default function RollingCamera({ paused }: { paused: boolean }) {
    return <Stage create={createCamera} paused={paused}><Camera /></Stage>
}
