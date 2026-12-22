// Preserve ACF's own form layout, media pickers, validation and field names.
(() => {
    const init = () => {
        const groups = new Map();
        for (const [title, fields] of Object.entries(lavuonPage.sections)) {
            const rows = Object.keys(fields).map(key => document.querySelector('.acf-field[data-name="' + key + '"]')).filter(Boolean);
            if (rows.length) groups.set(title, rows);
        }
        if (!groups.size || document.getElementById("lavuon-sections")) return;
        const bar = document.createElement("nav");
        bar.id = "lavuon-sections";
        bar.setAttribute("aria-label", "Nội dung " + lavuonPage.title);
        bar.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;padding:12px;background:white;border-bottom:1px solid #ddd";
        const buttons = new Map();
        const select = active => {
            for (const [title, rows] of groups) {
                for (const row of rows) row.toggleAttribute("data-lavuon-hidden", !!active && title !== active);
            }
            for (const [key, button] of buttons) {
                button.classList.toggle("button-primary", key === active);
                button.setAttribute("aria-pressed", String(key === active));
            }
        };
        for (const title of ["", ...groups.keys()]) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "button";
            button.textContent = title || "Tất cả";
            button.onclick = () => select(title);
            bar.append(button);
            buttons.set(title, button);
        }
        const panels = Array.from(document.querySelectorAll(".acf-fields")).filter(panel =>
            [...groups.values()].some(rows => rows.some(row => row.parentElement === panel)));
        if (!panels.length) return;
        panels[0].before(bar);
        select("");
        document.addEventListener("invalid", () => select(""), true);
        window.acf?.addAction("validation_failure", () => select(""));
    };
    window.acf?.addAction("ready", init);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();
