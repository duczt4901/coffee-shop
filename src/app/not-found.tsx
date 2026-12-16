import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { siteContent } from "@/data/page-content";
import styles from "./NotFound.module.css";

const title = "Không tìm thấy trang";

export const metadata: Metadata = { title: `${title} | ${siteContent.site_name}` };

export default function NotFound() {
    return (
        <section className={styles.page} data-page="not-found" aria-labelledby="not-found-title">
            <h1 id="not-found-title" className={styles.title}>{title}</h1>
            <p className={styles.description}>Trang bạn tìm có thể đã được chuyển hoặc không còn tồn tại.</p>
            <Button href="/">{siteContent.site_nav_home}</Button>
        </section>
    );
}
