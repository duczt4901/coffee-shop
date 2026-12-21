import type { ReactNode } from "react";
import { FaqItem } from "@/app/faq/FaqContent";
import { EditorialReveal } from "@/components/ui/EditorialReveal";

type FaqSectionProps = {
    id: string;
    title: string;
    questions: { id: string; question: string; answer: ReactNode }[];
    className: string;
    headingClassName: string;
};

export function FaqSection({ id, title, questions, className, headingClassName }: FaqSectionProps) {
    if (!questions.length) return null;
    return (
        <section data-section="faq" className={className} aria-labelledby={`${id}-title`}>
            <EditorialReveal as="header" className={headingClassName}>
                <h2 id={`${id}-title`} data-reveal="words">{title}</h2>
            </EditorialReveal>
            {questions.map(item => <FaqItem key={item.id} {...item} id={`${id}-${item.id}`} />)}
        </section>
    );
}
