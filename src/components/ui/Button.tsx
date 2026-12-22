import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RollingLabel } from "./RollingLabel";
import styles from "./Button.module.css";

type ButtonProps = {
    children: string;
    dark?: boolean;
    fullWidth?: boolean;
    revealWords?: boolean;
    description?: ReactNode;
} & (({ href: string } & ComponentProps<typeof Link>) | ({ href?: never } & ComponentProps<"button">));

export function Button({ children, dark, fullWidth, revealWords, description, className, ...props }: ButtonProps) {
    const classes = cn(styles.button, dark && styles.dark, fullWidth && styles.fullWidth, className);
    const label = <><RollingLabel revealWords={revealWords}>{children}</RollingLabel>{description}</>;
    if (props.href !== undefined) return <Link {...props} className={classes}>{label}</Link>;
    return <button type="button" {...props} className={classes}>{label}</button>;
}
