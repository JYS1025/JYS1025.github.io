import { ChevronLeft, ChevronRight } from "lucide-react"
import { useIsPresent } from "framer-motion"
import Image from "next/image"
import { useCallback, useEffect, useRef, useState } from "react"
import { album, photo } from "./scenes"

type Medium = "music" | "photographs"
const tracks = [
    { name: "Afterglow", id: "zrh0", src: "/music/afterglow.mp3", seconds: 28 },
    { name: "Low Tide", id: "cju4", src: "/music/low-tide.mp3", seconds: 32 },
    { name: "Night Bus", id: "icn6", src: "/music/night-bus.mp3", seconds: 24 },
]
// Illustrative photographs. Keep attribution with each frame until replaced.
const frames = [
    { id: "zrh2", name: "Alpine dusk", credit: "Unsplash", source: "3epCdVoYCds" },
    { id: "cju4", name: "Jeju", credit: "Anna Ladusch", source: "BB7UQRuJDLU" },
    { id: "icn6", name: "Seoul", credit: "IRa Kang", source: "_2FQPqwyHws" },
    { id: "zrh0", name: "Last light", credit: "Unsplash", source: "1Kcgpq1ap9E" },
    { id: "icn0", name: "Han River", credit: "Comodo", source: "oZP1jWGxVpA" },
    { id: "kix0", name: "Kyoto", credit: "PJH", source: "ErFt-wgrOFg" },
].map(frame => ({ ...album.find(scene => scene.id === frame.id)!, ...frame }))

const two = (n: number) => String(n).padStart(2, "0")
const clock = (n: number) => Math.floor(n / 60) + ":" + two(Math.floor(n % 60))

function LabelMark() {
    return <svg viewBox="0 0 46 24" stroke="currentColor" strokeWidth={1.55} fill="none">
        {[10, 16.5, 23, 29.5, 36].map(cx => <ellipse key={cx} cx={cx} cy={12} rx={9} ry={10} />)}
    </svg>
}

type ArtProps = { kind: Medium, index: number, playing: boolean }

export function MediaArt({ kind, index, playing }: ArtProps) {
    if (kind === "music") {
        const track = tracks[index]
        return <div className="collection-art" data-playing={playing}>
            <div className="album-jacket">
                <div className="vinyl">
                    <div className="grooves" />
                    <div className="record-label">
                        <div><LabelMark /><span>A</span><small>33 ⅓ RPM</small><strong>{track.name}</strong></div>
                    </div>
                </div>
                <div className="sleeve">
                    <div className="sleeve-heading">{track.name}<LabelMark /></div>
                    <Image key={track.id} src={photo(track.id)} alt="" width={380} height={250} draggable={false} />
                    <div className="sleeve-footer">Listening diary <span>STEREO</span></div>
                </div>
            </div>
        </div>
    }
    const frame = frames[index]
    return <div className="collection-art">
        <div className="slide-mounts">
            {[2, 1, 0].map(offset => <div className="film-mount" key={offset}>
                <Image src={photo(frames[(index + offset) % frames.length].id)} width={360} height={240} alt="" draggable={false} />
                <span>COLOR 35</span><span>{two((index + offset) % frames.length + 1)}</span>
            </div>)}
        </div>
        <div className="photo-print">
            <Image key={frame.id} src={photo(frame.id)} width={frame.width} height={frame.height} alt="" draggable={false} />
        </div>
    </div>
}

type Playback = { playing: boolean, setPlaying: (on: boolean) => void }

function Player({ track, playing, setPlaying }: Playback & { track: typeof tracks[number] }) {
    const audio = useRef<HTMLAudioElement>(null)
    const [seconds, setSeconds] = useState(0)
    const [failed, setFailed] = useState(false)
    useEffect(() => {
        const player = audio.current!
        let current = true
        if (playing) player.play().then(() => setFailed(false)).catch(() => {
            if (!current) return
            setPlaying(false)
            setFailed(true)
        })
        return () => {
            current = false
            player.pause()
        }
    }, [playing, setPlaying])
    return <>
        <audio ref={audio} src={track.src} preload="none"
            onTimeUpdate={e => setSeconds(e.currentTarget.currentTime)}
            onEnded={e => { e.currentTarget.currentTime = 0; setPlaying(false) }} />
        {failed ? <p role="alert">Couldn’t play this track. Try again.</p> :
            <label className="record-progress">
                {clock(seconds)}
                <input type="range" aria-label="Seek track" aria-valuetext={clock(seconds)}
                    min={0} max={track.seconds} step={.1} value={seconds}
                    style={{ backgroundSize: 100 * seconds / track.seconds + "% 2px, 100% 2px" }}
                    onChange={e => {
                        const value = e.currentTarget.valueAsNumber
                        audio.current!.currentTime = value
                        setSeconds(value)
                    }} />
                {clock(track.seconds)}
            </label>}
    </>
}

type PanelProps = ArtProps & Playback & { info: boolean, choose: (index: number) => void }

export function MediaPanel({ kind, index, choose, info, playing: requested, setPlaying }: PanelProps) {
    const present = useIsPresent()
    const playing = present && requested
    const music = kind === "music"
    const items = music ? tracks : frames
    const frame = frames[index]
    const noun = music ? "track" : "photograph"
    const touch = useRef({ x: 0, y: 0, moved: false })
    const next = useCallback((step: number) => {
        choose((index + step + items.length) % items.length)
    }, [index, items.length, choose])

    useEffect(() => {
        if (music || !playing || info) return
        const id = window.setTimeout(() => next(1), 3600)
        return () => window.clearTimeout(id)
    }, [music, playing, info, next])

    useEffect(() => {
        if (!present) return
        function keys(e: KeyboardEvent) {
            if (e.altKey || e.metaKey || e.ctrlKey || info || e.target instanceof HTMLInputElement ||
                document.querySelector('[role="dialog"]')) return
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault()
                next(e.key === "ArrowRight" ? 1 : -1)
            }
        }
        function pause() { if (document.hidden) setPlaying(false) }
        window.addEventListener("keydown", keys)
        document.addEventListener("visibilitychange", pause)
        return () => {
            window.removeEventListener("keydown", keys)
            document.removeEventListener("visibilitychange", pause)
        }
    }, [present, info, next, setPlaying])

    return <>
        {!info && <button type="button" className="card-hit media-hit"
            aria-label={music ? (playing ? "Pause " : "Play ") + items[index].name : "View next photograph"}
            onPointerDown={e => {
                if (!e.isPrimary || e.button !== 0) return
                e.currentTarget.setPointerCapture(e.pointerId)
                touch.current = { x: e.clientX, y: e.clientY, moved: false }
            }}
            onPointerUp={e => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                const dx = e.clientX - touch.current.x
                if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(e.clientY - touch.current.y)) {
                    touch.current.moved = true
                    next(dx > 0 ? -1 : 1)
                }
            }}
            onClick={e => {
                if (e.detail && touch.current.moved) return
                if (music) setPlaying(!playing)
                else next(1)
            }} />}
        <div className="media-transport" hidden={info}>
            <div className="media-caption">
                <div aria-live={music || !playing ? "polite" : "off"}>
                    <small>{two(index + 1)} / {two(items.length)}</small>
                    <div>
                        {items[index].name}
                        {!music && <>
                            <span className="sr-only">{frame.alt}</span>
                            <a href={"https://unsplash.com/photos/" + frame.source} target="_blank" rel="noreferrer">
                                {frame.credit} ↗
                            </a>
                        </>}
                    </div>
                </div>
                <button type="button" aria-label={"Previous " + noun} onClick={() => next(-1)}><ChevronLeft /></button>
                <button type="button" aria-label={"Next " + noun} onClick={() => next(1)}><ChevronRight /></button>
            </div>
            {music && <Player key={index} track={tracks[index]} playing={playing} setPlaying={setPlaying} />}
        </div>
        {info && <div className="card-reading media-index">
            <h2>{music ? "Track list · demo recordings" : "Contact sheet · Unsplash"}</h2>
            <div className={music ? "record-list" : "contact-sheet"}>
                {items.map((item, i) =>
                    <button key={item.id} type="button" aria-current={i === index || undefined}
                        aria-label={item.name} onClick={() => choose(i)}>
                        <Image src={photo(item.id)} width={160} height={160} alt="" />
                        {"seconds" in item ? <>{item.name}<small>{clock(item.seconds)}</small></> :
                            <span>{two(i + 1)}</span>}
                    </button>
                )}
            </div>
        </div>}
    </>
}
