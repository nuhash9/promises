# Promises

Promises is a private, consent-based accountability app for commitments that involve another person.

The product deliberately rejects money stakes, transferable points, public reputation scores, and unilateral judgment. Each person has three fixed promise slots. A proposal reserves one slot; an accepted promise uses a slot for both people; and the promiser shares what happened before the other person records whether their perspectives align. A difference can lead to an optional next step or a neutral close instead of a payout or public failure mark.

## Product goal

Help people make fewer, clearer interpersonal promises—and make an honest repair easier when reality differs from the plan.

Read [PRODUCT.md](./docs/PRODUCT.md) for the mechanism decision, rejected alternatives, risk analysis, success metrics, and product guardrails.

## What is production-ready here

- Durable SQLite/libSQL storage with transactional state changes
- Turso-compatible remote persistence for serverless production
- Password authentication using `scrypt`
- Random, hashed, revocable database sessions in secure HTTP-only cookies
- Database-backed authentication rate limits
- Runtime validation and bounded input sizes
- Exact-handle lookup plus recipient-generated, one-time relationship invite codes
- Mutual consent, pre-acceptance change requests, either-person exit, dual-perspective resolution, and neutral timeouts
- Blocking that atomically closes shared open loops and reporting with an operator webhook
- Privacy-minimized lifecycle events, 365-day resolved-record retention, account export, and deletion
- Responsive, keyboard-accessible UI with reduced-motion support
- Automated mechanism and transactional store tests
- Security headers and patched framework dependencies

## Local development

Requires Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Without database environment variables, the app creates `data/promises.db` locally.

Run the complete verification suite with:

```bash
npm run check
```

## Production deployment

Use a managed libSQL/Turso database for multi-instance or serverless deployment:

```env
TURSO_DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your-token
NEXT_PUBLIC_APP_URL=https://your-domain.example
BETA_INVITE_CODE=a-private-controlled-beta-code
MODERATION_WEBHOOK_URL=https://your-operator-endpoint.example/reports
MODERATION_WEBHOOK_SECRET=a-long-random-webhook-bearer-secret
MODERATION_OWNER=Named on-call owner
NEXT_PUBLIC_MODERATION_HOURS=Weekdays 9am-5pm Eastern
NEXT_PUBLIC_SUPPORT_EMAIL=safety@example.com
CRON_SECRET=a-long-random-maintenance-secret
# Optional. Only trust a header your hosting edge overwrites.
TRUSTED_CLIENT_IP_HEADER=x-vercel-forwarded-for
```

The app creates its initial schema idempotently on startup. Deploy with a Node.js 22-compatible platform and run `npm run build` as the build step. `/api/health` returns 503 until persistence, canonical HTTPS origin, controlled-beta code, trusted client addressing, staffed moderation, and the maintenance secret are configured.

The included `Dockerfile` builds a standalone server and keeps production secrets at runtime; production still requires remote libSQL so instances cannot silently diverge. `vercel.json` calls the authenticated timeout/retention route daily. Other platforms must call `/api/maintenance` daily with `Authorization: Bearer $CRON_SECRET`. The CI gate verifies lint, types, transactional tests, dependency audit, build, and local runtime health; deployment-status checks then require the deployed `/api/health` endpoint to return 200.

Verify the moderation path before inviting anyone:

```bash
npm run reports:open
npm run reports:review -- review REPORT_ID
npm run reports:review -- resolve REPORT_ID resolved_actioned "Concise internal decision note"
```

## Important operating notes

- Reports are durably stored before the moderator webhook is attempted. Follow [the moderation runbook](./docs/MODERATION.md); this build is intended for a small controlled beta, not an unattended public launch.
- The product is restricted to adults and explicitly disallows coercion, surveillance, monetary promises, and high-stakes eligibility decisions.
- Promise history is visible only to the two participants. There are no public profiles or leaderboards.
- The three-slot constraint is a product boundary, not a claim about a person’s character.
- The UI states every automatic-close deadline. External email/push reminders are intentionally not offered because the app does not collect contact information; this tradeoff must be tested in beta.
