document.querySelectorAll("[data-lavuon-media]").forEach((field) => {
    const input = field.querySelector("input");
    const preview = field.querySelector("[data-lavuon-preview]");

    field.querySelector("[data-lavuon-select]").addEventListener("click", () => {
        const picker = wp.media({ title: "Chọn ảnh", library: { type: ["image/jpeg", "image/png", "image/webp"] }, multiple: false });
        picker.on("select", () => {
            const photo = picker.state().get("selection").first().toJSON();
            const image = document.createElement("img");
            image.src = photo.sizes?.thumbnail?.url ?? photo.url;
            image.alt = photo.alt ?? "";
            image.style.maxWidth = "150px";
            input.value = photo.id;
            preview.replaceChildren(image);
        });
        picker.open();
    });

    field.querySelector("[data-lavuon-remove]").addEventListener("click", () => {
        input.value = "0";
        preview.replaceChildren();
    });
});
