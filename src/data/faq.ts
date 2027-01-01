import { faqContent, wholesaleContent } from "./page-content";
import { formatShippingCopy } from "@/lib/shipping-copy";
import { formatProductCopy } from "@/lib/product-copy";

type Question = { id: string; topic: string; question: string; answer: string };
type Library = { library: Question[]; productSelection: string[] };
const topics = [
    ["ca-phe", faqContent.faq_title_1, [1, 3, 5, 7]],
    ["cach-pha", faqContent.faq_title_2, [9, 11, 13, 15]],
    ["bao-quan", faqContent.faq_title_3, [17, 19, 21]],
    ["dat-hang", faqContent.faq_title_4, [23, 25, 27, 29]],
    ["hop-tac", faqContent.faq_title_5, [31, 33]],
] as const;

// Read pre-migration snapshots without changing any existing post or page IDs.
function readLibrary(content: Record<string, unknown>): Library {
    if (Array.isArray(content.library) && Array.isArray(content.productSelection)) {
        return { library: content.library, productSelection: content.productSelection };
    }
    return {
        library: topics.flatMap(([topic, , numbers]) => numbers.map(number => ({
            id: "q" + number, topic,
            question: String(content["faq_question_answer_" + number] ?? ""),
            answer: String(content["faq_question_answer_" + (number + 1)] ?? ""),
        }))),
        productSelection: ["q17", "q25", "q29"],
    };
}

const { library: entries, productSelection } = readLibrary(faqContent);
const library = entries.map(item => ({ ...item, answer: formatProductCopy(formatShippingCopy(item.answer)) }));
const byId = new Map(library.map(item => [item.id, item]));
function selected(keys: string[]) {
    return keys.flatMap(key => {
        const item = byId.get(key);
        return item?.answer && item.question ? [item] : [];
    });
}

export const faqGroups = topics.map(([id, title]) => ({
    id, title, questions: library.filter(item => item.topic === id),
})).filter(group => group.questions.length);
export const productQuestions = selected(productSelection);
export const wholesaleQuestions = selected(wholesaleContent.wholesale_faq_selection);
export const deliveryAnswer = byId.get("q25")!.answer;
export const returnsCopy = byId.get("q29")!.answer;
