# Event requests

Feature branch: `codex/event-requests`. Customer page: `/events`.

Venue booking hours displayed beside the date selection in the event planner: Monday–Thursday and Saturday after 3 p.m., plus Sundays. Friday nights are unavailable. These hours apply to booking the Redbrick space; off-site scheduling remains subject to confirmation. Start times are requested in the notes and reviewed manually; the date-only availability check does not enforce time-of-day restrictions.

Private Notion database: https://app.notion.com/p/41cf8678437081d883c2d272458caf30

The database has an Approved calendar and Pending requests view. Both event types share the same full-day capacity. New requests are Pending. Before approving a request, check the Approved calendar and approve only one event per day. Notion allows manual duplicate approvals; this website does not enforce uniqueness on edits made inside Notion. Declined and Cancelled requests do not block a date.

## Connect the website

Create an internal Notion connection with Read content and Insert content capabilities. Grant it access only to Redbrick Event Requests using Content access in the Developer portal (or Connections in the database menu). Set `NOTION_EVENTS_TOKEN` in `.env.local` and in the hosting provider's environment settings before deploying. Never put this token in a NEXT_PUBLIC variable. The chat's Notion connection does not supply website credentials.

The server uses Notion API version 2025-09-03 and the created data source ID in `src/lib/event-notion.ts`. It reads approved dates without caching, checks again on submission, and writes Pending requests with server-calculated totals. The public endpoint returns only availability, never customer information. Requests are disabled when availability cannot be checked. Open pages refresh availability every minute.

## Pricing

Prices confirmed by owner, before tax: large one-topping pizza $10; specialty/other pizza $12; sandwich $8; tea or lemonade $14/gallon; cookies $0.75 each; banana bread $20/loaf. Additional options: cold brew $125/5-gallon package or $230/10-gallon package; hot coffee $25 for the first gallon plus $20 for each additional gallon (no four-gallon cap; first four totals $25/$45/$65/$85); tomato or potato soup $36/4-pound portion, serves 4–8 people; large salad $27.50 or $39.99 with chicken. All on-site events and off-site catering are staffed, with a $30/hour staffed event charge. Hot coffee and cold brew include cups and creamer. Estimate is food plus event charge; guest count only changes the per-person display. Tax, automatic portions, capacity limits, and additional fees have not been configured. Half-hour increments are used in the initial interface, subject to owner review.

## Verification and launch

### Owner email alerts

New requests saved to Notion send a Resend email to `info@redbrick618.com`. The message includes contact details, menu, server-calculated estimate, and the Notion record link; Reply targets the customer. Configure `RESEND_API_KEY` and `EVENTS_EMAIL_FROM` in `.env.local` and hosting environment settings. Use a verified sending domain, preferably a dedicated subdomain such as `notifications.redbrick618.com`, with a sender such as `Redbrick Events <events@notifications.redbrick618.com>`. Add only the sending DNS records Resend provides; do not change the existing mailbox's root MX records. Use a sending-only API key scoped to the verified domain.

Alerts are not active until those settings are provided. Transient send errors get one retry using a stable idempotency key. Missing configuration and failed sends are logged with the Notion page ID; saved requests still return success to avoid duplicate submissions. There is no durable retry queue yet, so continue checking Notion for requests if email delivery fails. A successful API response means accepted by Resend, not verified inbox delivery; confirm a real test email before launch.

Run `node --test tests/events.cjs`, `npx tsc --noEmit`, and `npm run build`.
Tests mock Notion; after configuring the token, verify a real Pending submission, an approved date blocked for both event types, and a Cancelled date reopened. Do not deploy before those checks. There is no automatic customer confirmation email. The page confirms receipt only after Notion succeeds. Production abuse controls/rate limiting and duplicate-submit protection remain launch follow-ups; the initial form has origin checks, input validation, and a honeypot only.
