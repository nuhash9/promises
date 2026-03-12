# Promises App: Prototype Analysis

## Scope

This analysis is grounded in the code that exists in this repository today, not in a hypothetical mature product.

Current implementation facts:

- Users start with 100 trust.
- The promiser stakes trust immediately when creating a promise.
- The promisee can accept or decline without staking anything.
- For a kept promise, the promiser gets their stake back plus a 50% bonus, and the promisee gets a 50% bonus.
- For a broken promise, the promisee receives the full stake.
- The promisee alone decides whether an accepted promise was kept or broken.
- Data lives in an in-memory store, so balances and history reset when the server restarts.

That last point matters: the app currently behaves more like a demoable economic mechanic than a durable social system.

---

## What the Earlier Analysis Got Right

Several concerns from the earlier draft are directionally correct:

- **The app is a real commitment device.** Deducting the stake up front makes promises feel costly in a way that ordinary reminders do not.
- **The app mints trust on success.** Every kept promise creates new trust, so inflation and farming are not edge cases; they are built into the reward loop.
- **The promisee has a conflict of interest.** The same person who benefits from a broken outcome is the sole person allowed to declare it.
- **The current score can be gamed.** A user can build an impressive-looking record by completing small, low-risk promises.

Those observations survive contact with the code.

---

## Flaws in the Earlier Analysis

### 1. It overstates long-run conclusions for a short-run prototype

The earlier draft talks about what the app does "at scale" and "in the limit." That is useful as a thought experiment, but it is too confident for a prototype that stores all state in memory (`lib/store.ts`) and can lose its full economy on restart.

This does not make the incentive analysis wrong. It does mean the document should distinguish:

- **prototype risks we can observe now**, and
- **product risks we can only infer if the app becomes persistent and widely used**.

### 2. It underweights the biggest immediate problem: unilateral adjudication

The social discomfort of pressing "Mark Broken" is real, but the more fundamental issue is mechanical:

- the promisee risks nothing on acceptance,
- the promisee can hold an accepted promise open indefinitely,
- and the promisee alone resolves the promise.

That is a stronger flaw than "this may create awkward social dynamics." It is a direct power imbalance in the protocol itself.

### 3. It blurs two different concepts of trust

The product has two different "trust" signals:

- **trust balance**: the spendable currency a user stakes
- **trust score**: the kept / (kept + broken) ratio shown on the home page for promises the current user made

Those should not be treated as the same thing. The balance is inflationary and gameable through activity. The score ignores promise size, difficulty, and promises received.

### 4. It treats some speculative failures as more urgent than obvious product gaps

The earlier draft spends a lot of attention on deep social consequences like intrinsic-motivation crowding out. That may happen, but the code already exposes more basic issues:

- no deadlines,
- no dispute flow,
- no audit trail beyond status and timestamps,
- no persistence for longitudinal learning,
- no anti-farming logic.

Those are the first things users will run into.

### 5. Its implementation guidance is partially stale or incomplete

The high-level direction was reasonable, but the implementation notes were too narrow. In this codebase, changing the protocol is not just a `lib/store.ts` change. It also affects:

- `types/index.ts`
- `lib/actions.ts`
- `app/page.tsx`
- `components/PromiseCard.tsx`
- `components/CreatePromiseForm.tsx`

Any serious rule change touches both state transitions and the UI that explains them.

### 6. It bundles recovery ideas that do not all fit the product philosophy

The earlier document groups together:

- passive floor regeneration,
- co-signer recovery,
- and constrained trust purchase.

Those are not morally or economically equivalent. A purchasable recovery path especially cuts against the product's premise that trust should be earned through behavior, not restored through payment.

---

## Revised Risk Assessment

### 1. Highest-Priority Risks in the Actual Prototype

#### A. Unilateral resolution is the core design flaw

The promisee is effectively the sole judge of whether the promiser succeeded. That means the app currently asks the promiser to lock capital into a process they do not control and cannot appeal.

This is the first issue to fix because it undermines fairness even before inflation, farming, or score quality become serious problems.

#### B. Accepted promises can remain unresolved forever

There is no deadline or expiration state. Once a promise is accepted, the promiser's stake can stay locked until the promisee acts.

That creates a hostage-state failure mode:

- the promisee may forget,
- the promisee may avoid conflict,
- or the promisee may simply never return.

#### C. Successful promises inflate the economy by design

When a promise is kept, new trust is created for both parties. This guarantees that raw balance is not a stable signal of trustworthiness.

In a persistent version of the app, this would produce:

- balance inflation,
- farming incentives between friendly pairs,
- and widening gaps between highly active users and everyone else.

#### D. The score rewards safe repetition more than meaningful reliability

The current trust score is based on counts, not stakes or difficulty. A user can improve their score through small, easy, repeatable promises and avoid ambitious commitments that carry meaningful uncertainty.

#### E. The demo architecture hides some harms while also blocking useful learning

Because the store is in memory:

- the app does not yet expose the full long-run damage from inflation or concentration,
- but it also cannot generate reliable evidence about whether the concept helps users.

Right now, the app is good for exploring mechanics, not for validating social outcomes.

---

### 2. Lower-Confidence, Longer-Term Risks

These concerns are still worth tracking, but they are less immediate than the protocol problems above:

- **motivation crowding-out**: users may start treating promises as transactions instead of commitments,
- **relationship strain**: the resolution flow may turn ordinary disappointments into formal accusations,
- **risk aversion**: users may choose only trivial promises because losses feel worse than gains.

These are plausible, but the current product should first solve fairness and completion mechanics.

---

## Recommended Adjustments

### 1. Add shared resolution or a dispute path first

**Why first:** The current app gives too much authority to the promisee.

Two reasonable options:

- **Dual confirmation:** the promisee proposes kept or broken, and the promiser must confirm or contest.
- **Dispute window:** once marked broken, the promiser gets a short window to challenge before the outcome finalizes.

**Implementation surface:**

- `types/index.ts`: add statuses such as `disputed` or `awaiting_confirmation`
- `lib/store.ts`: enforce new transitions
- `lib/actions.ts`: expose new server actions
- `components/PromiseCard.tsx`: render contest / confirm controls
- `app/page.tsx`: include new statuses in active/history groupings

### 2. Add deadlines and explicit expiration

**Why second:** locked stake without a time boundary is a poor user experience even if both parties are honest.

Recommended behavior:

- promises may include a deadline,
- after the deadline, unresolved promises move to `expired`,
- expiration should resolve funds by a clear rule rather than leaving them trapped.

Whether expiration should fully refund the promiser or apply a small penalty is a product choice, but the important thing is to remove indefinite lockup.

### 3. Separate currency from reputation in both language and product logic

**Why third:** the app currently uses "trust" to mean both a spendable balance and a reliability signal.

Better structure:

- keep **trust balance** as the amount available to stake,
- present **reliability** as a separate metric,
- and make clear that balance is not the same thing as character.

Even without changing the full economy, renaming and clarifying these metrics would prevent users from reading too much into a high balance.

### 4. Add anti-farming controls before scaling persistence

**Why fourth:** once data becomes durable, farming becomes the obvious dominant strategy.

Good options:

- diminishing bonus for repeated pairs,
- a cap on minted bonus per time period,
- or weighting rewards by partner diversity instead of pure volume.

The simplest useful first step is pair-based diminishing returns.

### 5. Add a recovery path, but do not make trust directly purchasable

**Why fifth:** zero-balance lockout is a real problem, but buying trust undermines the product's core metaphor.

Better recovery models:

- a small protected floor,
- a probationary low-stakes mode,
- or a co-signer model where another user vouches by backing the promise.

If the goal is social accountability, social recovery fits better than direct purchase.

### 6. Make the app measurable before making it more complex

Before adding a large number of economic rules, it would help to make the app capable of teaching us something:

- persist users and promises,
- capture why a promise was marked broken,
- and store enough history to inspect completion rates, dispute rates, and pair concentration.

Otherwise the system becomes more elaborate without becoming more knowable.

---

## Suggested Priority Order

If this evolves incrementally, the order should be:

1. **Shared resolution / disputes**
2. **Deadlines / expiration**
3. **Metric separation: balance vs reliability**
4. **Anti-farming reward controls**
5. **Recovery path**
6. **Persistence and instrumentation improvements throughout**

The earlier draft put more emphasis on recovery and broad economic equilibrium. Those matter, but the prototype's first job is to become fair, finishable, and interpretable.

---

## Bottom Line

The concept is interesting because it makes commitments legible and costly. But the current prototype does not yet have the governance needed for that cost to feel fair.

The strongest revised conclusion is:

- **as a prototype, the app is a useful exploration of commitment mechanics;**
- **as a social protocol, it is currently too unilateral and too economically loose to treat trust balances as meaningful.**

Fix fairness first, then time bounds, then reward shaping. Only after that is it worth drawing strong conclusions about whether financializing promises helps or harms relationships.
