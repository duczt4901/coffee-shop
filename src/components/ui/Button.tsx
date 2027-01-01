import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RollingLabel } from "./RollingLabel";
import styles from "./Button.module.css";

const paths = {
    bag: "M4.5 7.5h15l1.5 14H3l1.5-14ZM8 10V6a4 4 0 0 1 8 0v4",
    package: "m3 7 9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5",
    retry: "M3 4v6h6M3 10a9 9 0 1 1 1 7",
    address: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
    search: "M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5",
    copy: "M8 8h13v13H8zM16 5V3H3v13h2",
    message: "M3 4h18v13H9l-6 4V4ZM7 9h10M7 13h6",
    send: "M21 3 3 10l8 3 3 8 7-18ZM11 13 21 3",
    price: "M3 3h9l10 10-9 9L3 12ZM9 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z",
    review: "M8 5H4v17h16V5h-4M8 3h8v4H8ZM8 14l3 3 5-6",
};

type ButtonFeedback = {
    icon: keyof typeof paths;
    successLabel: string;
    complete?: boolean;
    pending?: boolean;
};

export function FeedbackIcon({ icon, complete, pending }: Pick<ButtonFeedback, "icon" | "complete" | "pending">) {
    return (
        <span className={cn(styles.icon, complete && styles.complete, pending && styles.pending)} aria-hidden="true" data-reveal-skip>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d={paths[icon]} />
            </svg>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <circle className={styles.ring} cx="12" cy="12" r="10.5" pathLength="1" />
                <path className={styles.check} d="m4.5 12.5 5 5 10-11" pathLength="1" />
            </svg>
        </span>
    );
}

type ButtonProps = {
    children: string;
    feedback?: ButtonFeedback;
    inline?: boolean;
    dark?: boolean;
    fullWidth?: boolean;
    revealWords?: boolean;
    description?: ReactNode;
} & (({ href: string } & ComponentProps<typeof Link>) | ({ href?: never } & ComponentProps<"button">));

export function Button({ children, dark, fullWidth, revealWords, description, feedback, inline, className, ...props }: ButtonProps) {
    const classes = cn(inline ? styles.inline : styles.button, dark && styles.dark, fullWidth && styles.fullWidth,
        feedback && styles.feedback, feedback?.complete && styles.complete, feedback?.pending && styles.pending, className);
    const label = <>
        {feedback ? (
            <>
                <FeedbackIcon icon={feedback.icon} complete={feedback.complete} pending={feedback.pending} />
                <span className={styles.labels} data-reveal-skip>
                    <span className={styles.action} aria-hidden={feedback.complete || undefined}>{children}</span>
                    <span className={styles.success} aria-hidden={!feedback.complete}>{feedback.successLabel}</span>
                </span>
            </>
        ) : <RollingLabel revealWords={revealWords}>{children}</RollingLabel>}
        {description}
    </>;
    if (props.href !== undefined) return <Link {...props} className={classes}>{label}</Link>;
    return <button type="button" {...props} className={classes}>{label}</button>;
}
