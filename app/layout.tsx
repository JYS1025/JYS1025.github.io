import type { Metadata } from "next"
import "./globals.css"
import { ThemeProvider } from "@/components/ui/theme-provider"
import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"

export const metadata: Metadata = {
    metadataBase: new URL("https://jys1025.github.io"),
    title: { default: "Yoonseong Jeong", template: "%s | Yoonseong Jeong" },
    description: "Research, essays and book reviews by Yoonseong Jeong, a computer science student at KAIST.",
    authors: [{ name: "Yoonseong Jeong", url: "https://jys1025.github.io" }],
    creator: "Yoonseong Jeong",
    openGraph: {
        type: "website",
        siteName: "JYS Blog",
        title: "Yoonseong Jeong",
        description: "Research and writing on generative models, neuroscience and philosophy.",
        images: [{ url: "/icon.png", width: 512, height: 512, alt: "JYS Blog" }],
    },
    twitter: { card: "summary", images: ["/icon.png"] },
    icons: {
        icon: [
            { url: "/favicon.ico?v=ellipses", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
            { url: "/favicon.svg?v=ellipses", sizes: "any", type: "image/svg+xml" },
        ],
        apple: { url: "/apple-touch-icon.png?v=ellipses", sizes: "180x180", type: "image/png" },
    },
    alternates: { types: { "application/rss+xml": "/rss.xml" } },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
                <link rel="stylesheet" crossOrigin="anonymous"
                    href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css" />
            </head>
            <body className="antialiased">
                <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
                    <Navbar>
                        <main id="main">{children}</main>
                        <Footer />
                    </Navbar>
                </ThemeProvider>
            </body>
        </html>
    )
}
