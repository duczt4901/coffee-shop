import styles from "./RollingLabel.module.css";

export function RollingLabel({ children }: { children: string }) {
    return (
        <span className={styles.mask}>
            <span data-label={children}>{children}</span>
        </span>
    );
}
