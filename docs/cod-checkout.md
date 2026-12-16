# COD checkout

Cloudflare serves the static storefront. The checkout reads its current policy at `GET /api/checkout-config`. At `POST /api/orders` the Worker validates the request, limits submissions and forwards the customer's shipping quote and the storefront's item prices. The WordPress adapter checks the current WooCommerce catalog and shipping policy before recording the order.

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

1. Package the [order adapter](../wordpress/lavuon-cod-orders) as a ZIP and install it on a WooCommerce test site. The adapter requires VND catalog prices, WooCommerce taxes disabled and InnoDB order tables. Plugin activation creates a checkout ID table on that site. Generate a random base64url or hex secret of at least 32 characters. Set `LAVUON_ORDER_SECRET_HASH` in `wp-config.php` to its lowercase SHA-256 hex digest. This lets WordPress verify requests while the original secret is stored at the Worker. An existing `LAVUON_ORDER_SECRET` constant is supported when a digest is absent. Keep the secret out of the repository and client bundle.
2. In the Worker environment, set `WOO_ORDER_ENDPOINT` to the adapter's `/lavuon/v1/cod-orders` REST URL and `WOO_ORDER_SECRET` to the matching secret. Use `pnpm exec wrangler secret put WOO_ORDER_SECRET` for a deployed Worker. Use `.dev.vars` for a local Worker connected to a test site. The existing WordPress host uses `/index.php/wp-json/` as its API base.
   Create a Managed Turnstile widget for `lavuon.cafe` with no pre-clearance. Set `TURNSTILE_SITE_KEY` as a Worker variable and add `TURNSTILE_SECRET_KEY` as a Worker secret. Use the dummy keys in `.dev.vars.example` with localhost and an isolated WooCommerce instance.
3. In **WooCommerce → Settings → Payments → Cash on delivery → Manage**, enable COD on staging. Open **WooCommerce → Đặt hàng Là Vườn**, check **Bật nhận đơn từ lavuon.cafe**, and set the threshold and fee. The storefront checkbox starts disabled on a new install. The threshold defaults to 500,000 VND. A blank threshold disables threshold-based free shipping. A blank fee below the threshold means the store confirms it by phone, and the receipt leaves the final total unset. WooCommerce is the source of the checkout policy.
4. Run `pnpm dev:api` and `pnpm dev` in separate terminals for development. Next proxies `/api/*` to the local Worker. Use test data for checkout.
5. In WooCommerce, configure the new order notification address and verify real mailbox delivery on staging. Configure the WordPress host to run WP-Cron regularly, especially because most traffic goes to the static storefront. WooCommerce's Action Scheduler moves saved COD orders from **Pending payment** to **On hold**. Verify the scheduled action and inspect **WooCommerce → Orders** when an email is delayed.

## Request and failure behavior

- The browser submits slugs, variation IDs and quantities with `quotedUnitPrices` and `quotedSizeLabels` in the same order and `quotedShippingFee` in VND or null. Worker prices the lines independently and WordPress checks Woo prices, variation weight, availability, stock and shipping. A missing or stale quote permits a receipt lookup only. A 409 can update shipping, require explicit acceptance of corrected prices, or block a product pending a refresh. Refresh the deployed catalog if Woo is ahead.
- Web Locks serialize checkout on the same origin from verification through receipt handling. Before POST, IndexedDB stores the ID, a digest of normalized input salted with that ID, time, amounts and status. No raw contact details or challenge tokens are saved there. A cart repair record may instead store cart rows. Without storage or locks the form stops. Clearing site data, switching profiles or devices breaks local continuity.
- For 24 hours an identical retry reuses the ID. An unresolved attempt survives expiry, changed input and rejected retries, including a later 409 arriving before the original POST. Reconcile with the shop before authorizing a new purchase. This confirmation is a customer declaration. It cannot cancel an in-flight request. The 24 hours limit automatic reuse, not record retention. A 201 must match this submission. A 200 must match one of the previously submitted amount pairs. On an ambiguous response preserve the cart and the ID. If the cart changes during a confirmed POST, keep the cart and require acknowledgement before buying again.
- The adapter returns the original receipt for the same `checkoutId`, customer details and items even if shipping changes or COD is paused. The storefront disables submission while paused. If a response was lost before the pause, use the store contact link to reconcile the original order. Changes to the customer or basket with the same key return `409`. A new order fails closed if WordPress policy is unavailable or paused.
- `ORDER_RATE_LIMITER` covers `POST /api/orders` and its trailing-slash form. The initial threshold is 20 requests per IP per 60 seconds per Cloudflare location. Rate limits are approximate. `429` includes `Retry-After`. A missing or failed production binding returns `503` before contacting WooCommerce.
- `CHECKOUT_CONFIG_RATE_LIMITER` limits `GET /api/checkout-config` independently to 30 requests per IP per 60 seconds per Cloudflare location, before the cache read.
- Bind a `CHECKOUT_POLICY` KV namespace on Cloudflare. The `*/3 * * * *` schedule refreshes the snapshot over the existing authenticated WooCommerce GET. A successful read stores only the three public policy fields. Changes appear after the next successful refresh and KV propagation. If the host times out or returns invalid data, the last validated copy remains available for up to 24 hours. A missing or expired copy falls back to a direct authenticated read. Warm the namespace using a preview checkout config request before switching production traffic, and check for `checkout_policy_refreshed` in Worker logs after enabling the cron.
- Checkout loads and executes Turnstile after a valid submit. The Worker checks the Siteverify result, request hostname and `checkout_cod` action before forwarding the order. A retry requests a new token and keeps the checkout ID for identical customer details and items. The token stays out of WordPress and order logs.
- The order route emits `checkout_order_request` to Workers Logs with `status`, `outcome` and `durationMs`. Investigate sustained `429` or `5xx` and compare submit latency against the staging baseline. If COD orders remain pending for several scheduler cycles, check **WooCommerce → Status → Scheduled Actions** and the host's cron execution.
- WordPress or WooCommerce downtime makes COD temporarily unavailable. Cloudflare continues to serve the last deployed catalog and the Zalo contact flow. This checkout collects COD order details and leaves online payment to a separate integration.

## Vietnam shipping address catalogue

- The checkout loads `/data/vietnam-addresses.json` from the storefront when the order form mounts. Customers select a province or city, then a ward, commune or special zone in that province and enter the street address. Changing province clears the ward selection. `city`, `ward` and `address` keep the same order API contract.
- The [bundled catalogue](../public/data/vietnam-addresses.json) is a compact snapshot of [Địa Chỉ Việt](https://diachiviet.com/du-lieu-mo/) under CC BY 4.0. It contains the source build date and only the names and administrative codes needed by checkout. The attribution link appears beside the address controls.
- Wrangler provisions the `ADDRESS_CATALOG` KV binding on deploy. The Worker checks the upstream `meta.json` at 21:17 UTC daily, which is 04:17 in Vietnam. It fetches the province and ward tables only for a newer `built` date. The Worker checks the version, counts and province–ward relationships, then stores the entire validated catalogue as one entry.
- An upstream timeout, outage or invalid response leaves KV untouched. A KV miss, older snapshot or read error falls back to the bundled catalogue. If the browser cannot load the catalogue, customers can retry or contact the store. A new catalogue applies to new form loads after cache expiry. It never rewrites addresses already stored in WooCommerce.

## Rollout and recovery

Pause new orders during the contract upgrade. Back up Woo and test the schema migration, then install the adapter, deploy the Worker and storefront together, refresh policy and test an old tab. Older callers without variation labels must reload before new orders. Existing receipts keep their original request hash format. Do not roll back the plugin independently while new orders are in flight. Follow the [Woo recovery guide](woo-recovery.md) for queue inspection, stock, email and manual recovery.

Monitor `checkout_queue_attention` (manual cases or automatic queue age ≥180 seconds), `checkout_queue_health_unavailable`, missing scheduled refreshes and sustained 429/5xx. Verify that alerts reach a named operator. Restrict Woo and backup access, define retention for receipts, logs and backups with the store, and rehearse deletion without removing active deduplication keys.

1. Run `pnpm test:commerce`. On staging, submit a test order and verify the variation, quantity, line prices, shipping and status under **WooCommerce → Orders**. Confirm the order email arrives.
2. Retry with the same ID after an interrupted response and check there is one order. Try the same ID with changed data and check `409`. Verify a legitimate mobile customer can retry after `429` without losing the form.
3. Simulate the Woo endpoint being unavailable. Confirm checkout reports a retry and the static landing page opens without order API requests. Restore the endpoint and repeat the original submission.
4. Record the Workers Logs rate and latency, mobile load time and order delivery results before opening COD. If campaign checkout depends on a vendor SLA, check the WordPress hosting limits and refresh the backup before deployment.
5. Follow the WordPress host's backup and restore process for the WooCommerce database. Test a restore on a separate site. The storefront can be rolled back independently, leaving WooCommerce order records available.

Review measured bottlenecks before introducing a message queue, circuit breaker, object storage or a search index. The current design uses WooCommerce's order workflow and Cloudflare's static asset delivery, rate limiting and logs.

## Local integration checks

- Run `wp eval-file tests/woocommerce-order-integration.php --path=<local-wordpress>` against a disposable WooCommerce instance with the adapter activated. Run once with HPOS and once with legacy order storage. The check captures the WooCommerce mail call without delivering email.
- With `pnpm dev:api` connected to a local WooCommerce fixture matching the storefront's Robusta variant and price, run `node scripts/check-orders-api.mjs` to exercise the HTTP route and durable replay. The check writes test orders to the configured test site.
