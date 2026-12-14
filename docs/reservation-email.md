# Reservation email delivery

The reservation form posts JSON to `/api/reservations`. The Node.js handler validates the body, real calendar dates, 24-hour time, positive integer guest count, contact details and a stable seating-zone key. It rejects cross-origin requests, non-JSON bodies, oversized payloads and filled honeypots. Delivery uses the Brevo transactional API, with a 15-second timeout and no automatic retries.

The sender is always `rezervacije@petruscaffe.com`, configured centrally in `src/config/site.ts`. The guest's email/name are used only as Reply-To. The plain-text message includes all eight form fields and the form language. Requested times are in Europe/Belgrade. API response bodies, credentials and guest details are not logged. The app does not persist reservations in a database; the email provider and recipient mailboxes process/store the submitted details.

## Bot protection

`src/instrumentation-client.ts` initializes BotID for `POST /api/reservations`.
After validating input, the server verifies the request with `checkBotId()` before
contacting Brevo. Both sides explicitly select the free `basic` check level,
overriding the project-level detection setting. Bots receive HTTP 403; verification
errors receive HTTP 503 and do not send email. Existing honeypot and origin checks
remain in place. The form uses its localized error message and telephone fallback.

Vercel automatically routes BotID challenges; no Next.js configuration wrapper or
API key is required. Deploy the changes to activate protection on Vercel, then
verify a legitimate browser submission and inspect BotID checks in Firewall.
Local development bypasses detection by default, so local tests do not prove live
bot detection. Deep Analysis is not enabled by this integration.

Reference: [Vercel BotID setup](https://vercel.com/docs/botid/get-started).

## Brevo configuration

1. Create/sign in to the restaurant's Brevo account and enable transactional email sending.
2. Add and authenticate `petruscaffe.com` under sending domains, using the DNS records supplied by Brevo. Verify `rezervacije@petruscaffe.com` as a sender. Do not replace existing mailbox/MX records.
3. Create a dedicated API key with permission to send transactional email. This integration uses an API key, not an SMTP key.
4. Set the server-only `BREVO_API_KEY` in the deployment environment. Never prefix it with `NEXT_PUBLIC_`, commit it or paste it into chat.
5. Set `RESERVATIONS_ENV=stage` in local/staging/Vercel Preview. Set `RESERVATIONS_ENV=production` only for the actual public production deployment, then redeploy.

| Configuration                                                      | Recipient                     |
| ------------------------------------------------------------------ | ----------------------------- |
| Missing `RESERVATIONS_ENV` or `stage`                              | `igorbezanovic@gmail.com`     |
| `production`, with Vercel Production or outside Vercel             | `rezervacije@petruscaffe.com` |
| Vercel Preview/Development, even if mistakenly set to `production` | `igorbezanovic@gmail.com`     |

The mail environment is deliberately independent of the Contentful content environment. Unknown `RESERVATIONS_ENV` values or a missing API key disable sending and return HTTP 503. All reservation messages use the exact subject `Rezervacije "PETRUS"` in both stage and production. The browser cannot choose or override the recipient.

## Verification

Run `npm run check`, `npm run build` and `npm run test:e2e -- tests/reservation-delivery.spec.ts tests/reservation-form.spec.ts`.

Automated tests simulate Brevo responses; they do not send real emails. They cover environment routing, all form fields, unsafe/invalid input, provider failures, safe acknowledgements and the form in five languages on a mobile viewport.

After configuring Brevo, submit one clearly marked stage test and verify receipt in Igor's inbox, Brevo transactional logs and Reply-To behavior. Then verify the production recipient after activating production configuration. An HTTP 201 with `messageId` means Brevo accepted the message; it is not proof of inbox delivery or confirmation of the reservation. The visitor is asked to wait for the restaurant's confirmation. On failure, the form retains its values and displays the restaurant telephone number.

Repeated clicks while sending are blocked, and the same successfully submitted values are not sent again within the mounted form. This is not durable cross-tab/request idempotency. No availability, booking confirmation or automatic guest confirmation email is implemented. Apply deployment-level rate limits to this public endpoint as part of production operations.

References: [Brevo transactional API](https://developers.brevo.com/docs/send-a-transactional-email), [sender/domain setup](https://developers.brevo.com/docs/getting-started-with-senders-and-domains), [API keys](https://developers.brevo.com/docs/api-key-authentication).
