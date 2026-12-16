export function openCartDrawer(event?: { preventDefault(): void }, fallbackFocus?: HTMLElement | null) {
    const drawer = document.querySelector<HTMLDialogElement>("#cart-drawer");
    if (!drawer?.showModal) return;
    event?.preventDefault();
    if (drawer.open) return;
    delete drawer.dataset.closing;
    drawer.showModal();
    if (fallbackFocus) {
        drawer.addEventListener("close", () => {
            const focused = document.activeElement;
            if (!focused || focused === document.body || drawer.contains(focused) || focused.closest('[aria-hidden="true"]')) {
                fallbackFocus.focus({ preventScroll: true });
            }
        }, { once: true });
    }
}
