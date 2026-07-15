# Promises

Promises is a private, consent-based accountability app for commitments that involve another person.

The product deliberately rejects money stakes, transferable points, public reputation scores, and unilateral judgment. Each person has three fixed promise slots. A proposal reserves one slot; an accepted promise uses a slot for both people; and the promiser shares what happened before the other person records whether their perspectives align. A difference opens a repair step instead of creating a payout or public failure mark.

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
- Exact-handle lookup instead of public user enumeration
- Mutual consent, dual-perspective resolution, expiry, and grace-period transitions
- Block and report controls
- Private event history for moderation and debugging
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
```

The app creates its initial schema idempotently on startup. Deploy with a Node.js 22-compatible platform and run `npm run build` as the build step.

For a single long-running Node server, a local `file:` database is also supported, but the database directory must live on a persistent volume and must not be shared concurrently by multiple application instances.

## Important operating notes

- Reports are stored for moderator review; a public launch needs a named moderation owner and response process.
- The product is restricted to adults and explicitly disallows coercion, surveillance, monetary promises, and high-stakes eligibility decisions.
- Promise history is visible only to the two participants. There are no public profiles or leaderboards.
- The three-slot constraint is a product boundary, not a claim about a person’s character.
