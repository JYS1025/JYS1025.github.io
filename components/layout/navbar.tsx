"use client"

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import { usePathname } from "next/navigation"
import { ArrowUpRight, Check, ChevronLeft, Mail, Menu, MessageCircleMore, Search, UserRound, X } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { ModeToggle } from "@/components/ui/mode-toggle"
import { FloatingActions } from "@/components/blog/floating-actions"
import { email, pages, socials } from "./links"

const SearchDialog = dynamic(() => import("@/components/search-dialog"), { ssr: false })
type Panel = "menu" | "search" | null
const Navigation = createContext<(panel: Panel) => void>(() => {})

function MenuButton({ primary = false }: { primary?: boolean }) {
    const open = useContext(Navigation)
    return (
        <button className={primary ? "tool tool-primary" : "tool"} type="button" data-hint="Menu"
            aria-haspopup="dialog" aria-label="Open menu" onClick={() => open("menu")}>
            <Menu />
        </button>
    )
}

function SearchButton() {
    const open = useContext(Navigation)
    return (
        <button className="tool" type="button" data-hint="Search · ⌘ K" aria-label="Search"
            aria-haspopup="dialog" onClick={() => open("search")}>
            <Search />
        </button>
    )
}

function EmailButton() {
    const [copied, setCopied] = useState(false)
    useEffect(() => {
        if (!copied) return
        const timeout = window.setTimeout(() => setCopied(false), 2000)
        return () => window.clearTimeout(timeout)
    }, [copied])

    async function copyEmail() {
        try {
            await navigator.clipboard.writeText(email)
            setCopied(true)
        } catch {
            window.location.href = `mailto:${email}`
        }
    }

    return (
        <button type="button" className="tool mail-copy" onClick={copyEmail} data-hint={copied ? "copied!" : "click to copy"}
            aria-label={`Copy email address ${email}`}>
            {copied ? <Check /> : <Mail />}
            <span className="sr-only" role="status">{copied ? "Email copied" : ""}</span>
        </button>
    )
}

export function ProfileDock({ about, switchPage }: { about: boolean, switchPage: (event: MouseEvent<HTMLAnchorElement>) => void }) {
    const [open, setOpen] = useState(false)
    const button = useRef<HTMLButtonElement>(null)
    const contacts = about || open
    return (
        <nav className="profile-dock dock" aria-label={about ? "Contact and home" : "Main"}
            data-expanded={contacts} onKeyDown={e => {
                if (e.key === "Escape" && open) {
                    setOpen(false)
                    button.current?.focus()
                }
            }}>
            {about ? (
                <Link className="tool tool-primary back-tool" href="/" aria-label="Back home" onClick={switchPage}><ChevronLeft /></Link>
            ) : (
                <>
                    <Link className="tool" href="/about" aria-label="About" data-hint="About" onClick={switchPage}><UserRound /></Link>
                    <button type="button" className={`tool contact-toggle${open ? " tool-primary" : ""}`} ref={button}
                        data-hint={open ? "Close" : "Contact"} aria-label={open ? "Close social links" : "Open social links"} aria-expanded={open}
                        onClick={() => setOpen(!open)}>{open ? <X /> : <MessageCircleMore />}</button>
                </>
            )}
            <div className="contact-strip dock" inert={!contacts}>
                <EmailButton />
                <a className="tool mail-link" href={`mailto:${email}`} aria-label="Send email"><Mail /></a>
                {socials.map(({ Icon, label, href }) => (
                    <a key={label} className="tool" href={href} target="_blank" rel="noreferrer"
                        aria-label={label} data-hint={label}><Icon /></a>
                ))}
            </div>
            {!about && <MenuButton />}
        </nav>
    )
}

function Header({ pathname }: { pathname: string }) {
    const article = pathname.startsWith("/blog/")
    const back = article ? "/blog" : "/"

    return (
        <header className="site-header">
            <div className="wrap header-inner">
                <Link href={back} className="tool tool-primary" aria-label={article ? "Back to Blog" : "Home"}>
                    <ChevronLeft />
                </Link>
                <Link href="/" className="wordmark">Yoonseong Jeong</Link>
                <nav className="header-pages" aria-label="Main">
                    {pages.slice(1).map(({ href, label }) => (
                        <Link key={href} href={href}
                            aria-current={pathname === href || (article && href === "/blog") ? "page" : undefined}>
                            {label}
                        </Link>
                    ))}
                </nav>
                <div className="dock header-tools">
                    {article && <FloatingActions />}
                    <SearchButton />
                    <ModeToggle />
                    <MenuButton />
                </div>
            </div>
        </header>
    )
}

export function Navbar({ children }: { children: React.ReactNode }) {
    const [panel, setPanel] = useState<Panel>(null)
    const pathname = usePathname()
    const profile = pathname === "/" || pathname === "/about"
    const lastPath = useRef(pathname)

    // The profile and archive have different header heights. Start new pages
    // at the top, while leaving history restoration and anchor links alone.
    useLayoutEffect(() => {
        if (lastPath.current !== pathname && !window.location.hash) {
            window.scrollTo(0, 0)
        }
        lastPath.current = pathname
    }, [pathname])

    useEffect(() => {
        function restore() { lastPath.current = window.location.pathname }
        function shortcut(event: KeyboardEvent) {
            if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
                if (document.querySelector('[role="dialog"].playground')) return
                event.preventDefault()
                setPanel(prev => prev === "search" ? null : "search")
            }
        }
        window.addEventListener("popstate", restore)
        document.addEventListener("keydown", shortcut)
        return () => {
            window.removeEventListener("popstate", restore)
            document.removeEventListener("keydown", shortcut)
        }
    }, [])

    return (
        <Navigation.Provider value={setPanel}>
            {!profile && <Header pathname={pathname} />}
            {children}
            <Dialog open={panel === "menu"} onOpenChange={open => setPanel(open ? "menu" : null)}>
                <DialogContent aria-describedby={undefined} className="site-dialog menu-dialog">
                    <DialogTitle className="sr-only">Navigation</DialogTitle>
                    <nav aria-label="Pages">
                        {pages.map(({ label, href }) => (
                            <Link key={href} href={href} onClick={() => setPanel(null)}
                                aria-current={pathname === href ? "page" : undefined}>
                                {label} <ArrowUpRight aria-hidden size={20} />
                            </Link>
                        ))}
                    </nav>
                    <div className="dock">
                        <SearchButton />
                        <ModeToggle />
                        <EmailButton />
                        {socials.map(({ href, Icon, label }) => (
                            <a className="tool" href={href} key={href} data-hint={label} aria-label={label}
                                target="_blank" rel="noreferrer"><Icon /></a>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>
            {panel === "search" && <SearchDialog open onOpenChange={open => setPanel(open ? "search" : null)} />}
        </Navigation.Provider>
    )
}
