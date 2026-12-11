# COD checkout

Cloudflare serves the static storefront. At checkout, the browser calls `POST /api/orders`. The Worker validates the request, limits submissions and prices the items from the storefront catalog snapshot. The WordPress adapter then checks the current WooCommerce catalog and records the order. WooCommerce is the order system used by the store team.

```mermaid
flowchart LR
    WordPress[WordPress and WooCommerce] -->|Catalog and content at build| Assets[Cloudflare static storefront]
    Shopper[Customer] -->|Browse| Assets
    Shopper -->|Submit COD| Worker[Cloudflare Worker]
    Worker -->|Authenticated order request| WordPress
    WordPress -->|Stored order receipt| Worker
    WordPress -->|Fulfil and update status| Admin[WooCommerce Orders]
```

## Environment setup

1. Package the [order adapter](../wordpress/lavuon-cod-orders) as a ZIP and install it on a WooCommerce test site. The adapter requires VND catalog prices, WooCommerce taxes disabled and InnoDB order tables. Plugin activation creates a checkout ID table on that site. Set the `LAVUON_ORDER_SECRET` constant in `wp-config.php` to a random base64url or hex secret of at least 32 characters. Keep the secret out of the repository and the client bundle.
2. In the Worker environment, set `WOO_ORDER_ENDPOINT` to the adapter's `/lavuon/v1/cod-orders` REST URL and `WOO_ORDER_SECRET` to the matching secret. Use `pnpm exec wrangler secret put WOO_ORDER_SECRET` for a deployed Worker. Use `.dev.vars` for a local Worker connected to a test site. The existing WordPress host uses `/index.php/wp-json/` as its API base.
3. Optionally set `SHIPPING_FEE_VND` as a whole number. Orders at or above 500,000 VND have free shipping. Below that, an unset fee means the store confirms shipping by phone. The customer receipt leaves the final total unset until shipping is known.
4. Run `pnpm dev:api` and `pnpm dev` in separate terminals for development. Next proxies `/api/*` to the local Worker. Use test data for checkout.
5. In WooCommerce, configure the new order notification address and verify real mailbox delivery on staging. Configure the WordPress host to run WP-Cron regularly, especially because most traffic goes to the static storefront. WooCommerce's Action Scheduler moves saved COD orders from **Pending payment** to **On hold**. Verify the scheduled action and inspect **WooCommerce → Orders** when an email is delayed.

## Request and failure behavior

- The browser submits product slugs, variation IDs and quantities. The Worker derives prices and the adapter verifies them against WooCommerce before creating an order. A changed price or unavailable variation requires the customer to review the cart.
- The same `checkoutId` and payload return the original receipt. A changed payload with the same `checkoutId` returns `409`. The browser reuses the ID when the customer retries from the same form with the same data.
- `ORDER_RATE_LIMITER` covers `POST /api/orders` and its trailing-slash form. The initial threshold is 20 requests per IP per 60 seconds per Cloudflare location. Rate limits are approximate. `429` includes `Retry-After`. A missing or failed production binding returns `503` before contacting WooCommerce.
- The order route emits `checkout_order_request` to Workers Logs with `status`, `outcome` and `durationMs`. Investigate sustained `429` or `5xx` and compare submit latency against the staging baseline. If COD orders remain pending for several scheduler cycles, check **WooCommerce → Status → Scheduled Actions** and the host's cron execution.
- WordPress or WooCommerce downtime makes COD temporarily unavailable. Cloudflare continues to serve the last deployed catalog and the Zalo contact flow. This checkout collects COD order details and leaves online payment to a separate integration.

## Vietnam shipping address catalogue

- The checkout loads `/data/vietnam-addresses.json` from the storefront when the order form mounts. Customers select a province or city, then a ward, commune or special zone in that province. Changing province clears the ward selection. Customers can type the ward or the entire address. `city`, `ward` and `address` keep the same order API contract.
- The [bundled catalogue](../public/data/vietnam-addresses.json) is a compact snapshot of [Địa Chỉ Việt](https://diachiviet.com/du-lieu-mo/) under CC BY 4.0. It contains the source build date and only the names and administrative codes needed by checkout. The attribution link appears beside the address controls.
- Wrangler provisions the `ADDRESS_CATALOG` KV binding on deploy. The Worker checks the upstream `meta.json` at 21:17 UTC daily, which is 04:17 in Vietnam. It fetches the province and ward tables only for a newer `built` date. The Worker checks the version, counts and province–ward relationships, then stores the entire validated catalogue as one entry.
- An upstream timeout, outage or invalid response leaves KV untouched. A KV miss, older snapshot or read error falls back to the bundled catalogue. A failed browser request activates manual entry. A new catalogue applies to new form loads after cache expiry. It never rewrites addresses already stored in WooCommerce.

## Rollout and recovery

1. Run `pnpm test:commerce`. On staging, submit a test order and verify the variation, quantity, line prices, shipping and status under **WooCommerce → Orders**. Confirm the order email arrives.
2. Retry with the same ID after an interrupted response and check there is one order. Try the same ID with changed data and check `409`. Verify a legitimate mobile customer can retry after `429` without losing the form.
3. Simulate the Woo endpoint being unavailable. Confirm checkout reports a retry and the static landing page opens without order API requests. Restore the endpoint and repeat the original submission.
4. Record the Workers Logs rate and latency, mobile load time and order delivery results before opening COD. If campaign checkout depends on a vendor SLA, check the WordPress hosting limits and refresh the backup before deployment.
5. Follow the WordPress host's backup and restore process for the WooCommerce database. Test a restore on a separate site. The storefront can be rolled back independently, leaving WooCommerce order records available.

Review measured bottlenecks before introducing a message queue, circuit breaker, object storage or a search index. The current design uses WooCommerce's order workflow and Cloudflare's static asset delivery, rate limiting and logs.

## Local integration checks

- Run `wp eval-file tests/woocommerce-order-integration.php --path=<local-wordpress>` against a disposable WooCommerce instance with the adapter activated. Run once with HPOS and once with legacy order storage. The check captures the WooCommerce mail call without delivering email.
- With `pnpm dev:api` connected to a local WooCommerce fixture matching the storefront's Robusta variant and price, run `node scripts/check-orders-api.mjs` to exercise the HTTP route and durable replay. The check writes test orders to the configured test site.
