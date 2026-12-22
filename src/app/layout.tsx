import type { Metadata, Viewport } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/json-ld";
import { database } from "@/lib/database";
import { createMetadata } from "@/lib/metadata";
import "@/styles/globals.css";
import TransitionProvider from "@/providers/TransitionProvider";
import { cormorantUpright, lexend } from "@/styles/font";
import { PageScrollbar } from "@/components/layout/PageScrollbar";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { CartDrawer } from "@/components/commerce/CartDrawer";
import { ToastProvider } from "@/components/ui/Toast";
import { siteSeo } from "@/data/page-content";
import { SEO_ADDRESS, SEO_EMAIL, ZALO_PHONE } from "@/data/contact";

// This is local, generated code only. Ship it in the initial document so the
// reveal never waits for a separate JavaScript download.
const pageReveal = readFileSync(join(process.cwd(), "public/scripts/page-reveal.js"), "utf8");

export const metadata: Metadata = {
    metadataBase: new URL(database.site.url),
    applicationName: database.site.name,
    authors: [{ name: database.site.name }],
    creator: database.site.name,
    publisher: database.site.name,
    ...createMetadata(),
};

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: database.site.themeColor,
    colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html lang={database.site.language} suppressHydrationWarning>
            <body className={`${lexend.className} ${lexend.variable} ${cormorantUpright.variable}`}>
                <JsonLd
                    data={{
                        "@context": "https://schema.org",
                        "@type": "WebSite",
                        name: database.site.name,
                        ...(database.site.shortName !== database.site.name ? { alternateName: database.site.shortName } : {}),
                        url: database.site.url,
                        description: database.site.description,
                        ...(siteSeo.organization ? { publisher: { "@id": new URL("/#organization", database.site.url).href } } : {}),
                    }}
                />
                {siteSeo.organization && (
                    <JsonLd data={{
                        "@context": "https://schema.org",
                        "@type": "Organization",
                        "@id": new URL("/#organization", database.site.url).href,
                        name: siteSeo.organization,
                        url: database.site.url,
                        ...(siteSeo.logo ? { logo: new URL(siteSeo.logo, database.site.url).href } : {}),
                        ...(siteSeo.sameAs?.length ? { sameAs: siteSeo.sameAs } : {}),
                        ...(ZALO_PHONE ? { telephone: ZALO_PHONE } : {}),
                        ...(SEO_EMAIL ? { email: SEO_EMAIL } : {}),
                        ...(SEO_ADDRESS.length ? { address: { "@type": "PostalAddress", streetAddress: SEO_ADDRESS.join(", ") } } : {}),
                    }} />
                )}

                {/* Stable CSS viewport shared by the existing scroll effects. */}
                <div data-scroll-viewport aria-hidden="true" className="pointer-events-none invisible fixed top-0 left-0 w-0" />
                {process.env.NEXT_PUBLIC_LAVUON_PREVIEW === "true" && (
                    <p className="pointer-events-none fixed bottom-2 left-2 z-[1000] bg-black px-3 py-2 text-xs text-white">
                        Bản xem trước · Đã tắt đặt hàng
                    </p>
                )}
                <noscript><style>{'[data-site-header]:has(~ main [data-hero-media]){position:relative}'}</style></noscript>
                <ToastProvider>
                    <TransitionProvider>
                        <div data-site-content suppressHydrationWarning>
                            <SiteHeader />
                            <main id="main-content"><EditorialReveal root>{children}</EditorialReveal></main>
                            <SiteFooter />
                            <PageScrollbar />
                        </div>
                        <CartDrawer />
                    </TransitionProvider>
                </ToastProvider>
                <div data-reveal-layer inert aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
                <script dangerouslySetInnerHTML={{ __html: pageReveal }} />
            </body>
        </html>
    );
}
