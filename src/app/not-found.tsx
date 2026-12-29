import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { siteContent } from "@/data/page-content";

const title = "Không tìm thấy trang";

export const metadata: Metadata = { alternates: null, openGraph: null, twitter: null, title: `${title} | ${siteContent.site_name}` };

export default function NotFound() {
    return (
        <section data-page="not-found" data-coffee-print="before" aria-labelledby="not-found-title">
            <h1 id="not-found-title">{title}</h1>
            <p>Trang bạn tìm có thể đã được chuyển hoặc không còn tồn tại.</p>
            <Button href="/">{siteContent.site_nav_home}</Button>
        </section>
    );
}
