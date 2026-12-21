export function splitLines(root: HTMLElement, lineClass: string, maskClass: string) {
    const runs = window.__lavuonReveal?.textRuns?.(root) ?? [];
    const parts: { element: HTMLElement; index: number }[] = [];
    const restore: (() => void)[] = [];
    for (const [node, fragments] of runs) {
        const fragment = document.createDocumentFragment();
        let offset = 0;
        for (const { start, end, line } of fragments) {
            if (start > offset) fragment.append(node.data.slice(offset, start));
            const mask = document.createElement("span");
            mask.className = maskClass;
            const element = document.createElement("span");
            element.className = lineClass;
            element.dataset.revealLine = String(line);
            element.textContent = node.data.slice(start, end);
            mask.append(element);
            fragment.append(mask);
            parts.push({ element, index: line });
            offset = end;
        }
        if (offset < node.length) fragment.append(node.data.slice(offset));
        const inserted = Array.from(fragment.childNodes);
        node.replaceWith(fragment);
        restore.push(() => {
            inserted[0].replaceWith(node);
            for (const child of inserted.slice(1)) child.remove();
        });
    }
    return { parts, revert: () => restore.forEach(undo => undo()) };
}
