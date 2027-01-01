import Image from "next/image";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/layout/BrandIntro";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import styles from "./ProcessSteps.module.css";

type Step = {
    title: string;
    description: string;
} & (
    | { illustration: string; branded?: boolean }
    | { photo: string; alt: string; id: string }
);

export function StepNumber({ value }: { value: number }) {
    return <span className={styles.number} aria-hidden="true">{String(value).padStart(2, "0")}.</span>;
}

export function ProcessSteps({ steps, journey = false, children }: { steps: Step[]; journey?: boolean; children?: ReactNode }) {
    return (
        <ol className={journey ? `${styles.steps} ${styles.journey}` : styles.steps} data-section="process-steps" role="list">
            {steps.map((step, index) => {
                const chapter = "photo" in step;
                const Frame = chapter ? "section" : "div";
                return (
                    <li key={index} className={styles.step}>
                        <EditorialReveal>
                            <Frame className={styles.content} aria-labelledby={chapter ? step.id : undefined} data-reveal="block">
                                <StepNumber value={index + 1} />
                                <div className={styles.media} data-coffee-print={journey && index === 1 ? "after" : undefined} data-image-reveal-skip>
                                    {chapter ? (
                                        <SkeletonImage src={step.photo} alt={step.alt} fill sizes="(min-width: 62rem) 18vw, (min-width: 34rem) 31.25rem, (min-width: 24rem) calc(100vw - 2.5rem), calc(100vw - 2rem)" className={styles.photo} />
                                    ) : (
                                        <>
                                            <Image src={step.illustration} alt="" width={640} height={480} unoptimized className={styles.artwork} />
                                            {step.branded && <BrandMark />}
                                        </>
                                    )}
                                </div>
                                <h3 id={chapter ? step.id : undefined} className={styles.title}>
                                    {step.title}
                                </h3>
                                <div className={styles.description}>{step.description}</div>
                            </Frame>
                        </EditorialReveal>
                    </li>
                );
            })}
            {children && (
                <li className={`${styles.step} ${styles.finalStep}`}>
                    {children}
                </li>
            )}
        </ol>
    );
}
