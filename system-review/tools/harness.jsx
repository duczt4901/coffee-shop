// Loaded only in a fresh Playwright context. Browser traffic is fulfilled in memory.
import React from "react";
import { createRoot } from "react-dom/client";
import { useOrder } from "@/components/commerce/OrderForm";
import { useCart } from "@/components/commerce/useCart";
import { getCheckoutItems } from "@/lib/commerce";

const slug = "trung-toan-coffee-robusta";
const seed = [425, 424].map(variationId => ({ slug, variationId, quantity: 1 }));
if (localStorage.getItem("coffee-shop-cart-v1") === null) {
    localStorage.setItem("coffee-shop-cart-v1", JSON.stringify(seed));
}
window.turnstile = {
    render(_, options) { this.success = options.callback; return "fixture"; },
    execute() { this.success("fixture-token"); },
    remove() {},
};

function Harness() {
    const cart = useCart();
    const [variation, select] = React.useState(425);
    const selection = slug + "~" + variation + ":1";
    const items = getCheckoutItems(cart.items, [selection]);
    const { subtotal, error, sending, unresolved, receipt, shipping, submit, config, challengeContainer, warning, blocked, needsReview, accept, acknowledge } = useOrder(items, {
        enabled: cart.ready && items.length > 0,
        selection,
        onOrdered: cart.removeOrdered,
        isCartCurrent: cart.isCurrent,
    });
    React.useLayoutEffect(() => {
        window.state = { variation, subtotal, count: cart.count, error, sending, unresolved, receipt, shipping, warning, needsReview };
    });
    return <form onSubmit={submit}>
        <input name="name" defaultValue="Local Fixture" />
        <input name="phone" defaultValue="0900000000" />
        <input name="city" defaultValue="City" />
        <input name="ward" defaultValue="Ward" />
        <input name="address" defaultValue="Test address" />
        <input name="notes" defaultValue="" />
        <div ref={challengeContainer} />
        <button id="buy" disabled={blocked || sending || !config?.enabled || !items.length}>Submit</button>
        {needsReview && <button id="accept" type="button" onClick={accept}>Accept new price</button>}
        <button id="switch" type="button" onClick={() => select(424)}>Select another item</button>
        <button id="ack" type="button" onClick={acknowledge}>Confirm reconciliation</button>
        <button id="restock" type="button" onClick={() => cart.add(slug, 1, { variationId: 425 })}>Buy another</button>
        <button id="drop-other" type="button" onClick={() => cart.remove(slug,424)}>Drop other</button>
    </form>;
}
createRoot(document.getElementById("root")).render(<Harness />);
