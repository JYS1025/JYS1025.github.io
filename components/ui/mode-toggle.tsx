"use client"

import { Moon, Sun, Monitor } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

const modes = {
    light: { Icon: Sun, next: "dark" },
    dark: { Icon: Moon, next: "system" },
    system: { Icon: Monitor, next: "light" },
} as const

export function ModeToggle() {
    const { theme, setTheme } = useTheme()
    const mounted = useSyncExternalStore(subscribe, () => true, () => false)
    const current = mounted && (theme === "dark" || theme === "system") ? theme : "light"
    const { Icon, next } = modes[current]
    const label = `Theme: ${current}. Switch to ${next}`

    return (
        <button type="button" className="tool" onClick={() => setTheme(next)}
            aria-label={label} data-hint={`Theme · ${current}`}>
            <Icon />
        </button>
    )
}
