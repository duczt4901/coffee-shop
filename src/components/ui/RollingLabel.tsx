import styles from "./RollingLabel.module.css";

export function RollingLabel({ children, revealWords }: { children: string; revealWords?: boolean }) {
    return (
        <span className={styles.mask}>
            <span data-label={children} data-reveal={revealWords ? "words" : undefined}>{children}</span>
        </span>
    );
}
