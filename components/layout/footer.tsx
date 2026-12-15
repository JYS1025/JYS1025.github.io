import Link from "next/link"
import { Rss } from "lucide-react"
import { ModeToggle } from "@/components/ui/mode-toggle"
import { email, pages, socials } from "./links"

export function Footer() {
    return (
        <footer className="site-footer wrap">
            <nav aria-label="Footer">
                {pages.map(({ label, href }) => <Link href={href} key={href}>{label}</Link>)}
            </nav>
            <div className="footer-contact">
                <a href={`mailto:${email}`}>{email}</a>
                <div className="dock">
                    {socials.map(({ label, Icon, href }) => (
                        <a className="tool" key={href} aria-label={label} data-hint={label} href={href}
                            target="_blank" rel="noreferrer"><Icon /></a>
                    ))}
                    <a href="/rss.xml" className="tool" aria-label="RSS feed" data-hint="RSS"><Rss /></a>
                    <ModeToggle />
                </div>
            </div>
        </footer>
    )
}
