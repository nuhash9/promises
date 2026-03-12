# Promises App: Implications Analysis

## Overview

The Promises app gamifies interpersonal commitments by letting users stake "trust" (an in-app currency) on promises to each other. The promisee unilaterally judges whether the promise was kept or broken. Kept promises generate new trust (+50% bonus to both parties); broken promises transfer the full stake from promiser to promisee.

The core question: **Does financializing promises improve accountability, or does it damage the relationships and intrinsic motivations that make promises meaningful in the first place?**

---

## 1. Does This Help People in the Limit?

### Where It Helps

**Pre-commitment power.** Staking trust before a promise is accepted forces the promiser to think carefully about whether they can follow through. Research on commitment devices (Ariely, Karlan) shows that putting something at risk increases follow-through rates by 30-50%. The immediate deduction of trust at promise creation — before the promisee even accepts — is a strong design choice that front-loads the cost of commitment.

**Legibility.** Making promises explicit, written, and visible reduces the ambiguity that lets people silently drop commitments. In most relationships, broken promises go unacknowledged — the promiser forgets, the promisee feels resentful but says nothing. A written record with a clear resolution mechanism creates accountability that doesn't exist in natural social dynamics.

**Mutual benefit framing.** The +50% bonus for kept promises means both parties gain from successful follow-through. This aligns incentives toward cooperation rather than adversarial dynamics. The promisee has a financial reason to *want* the promiser to succeed, which is a healthy structural incentive.

### Where It Breaks Down at Scale

**Motivation crowding-out.** Frey & Jegen (2001) demonstrated that extrinsic financial incentives can destroy intrinsic motivation. The classic example: a daycare that started fining parents for late pickups saw late pickups *increase* — the fine transformed a social obligation ("I should respect the teachers' time") into a market transaction ("I'm paying for extra time"). The Promises app risks the same dynamic. Once keeping your word has a trust-currency price tag, removing the system may leave people *less* reliable than before. The app could train users to only keep promises when stakes are attached.

**Relational damage from "Mark Broken."** Clicking "Mark Broken" is a socially hostile act — it's a formal accusation that the other person failed. In practice, most people avoid direct confrontation in personal relationships. This creates two likely outcomes:
- (a) **Conflict avoidance**: Most users will mark everything as "kept" to avoid damaging the relationship, making the entire accountability mechanism meaningless.
- (b) **Relationship damage**: The few users who do mark promises as "broken" will find that the act of formal accusation damages the relationship more than the broken promise itself did. The app becomes a weapon in interpersonal conflicts rather than a tool for growth.

**Trust ≠ Trustworthiness.** The system conflates having a lot of trust currency with being a trustworthy person. A user who games trivial promises ("I promise to eat lunch today") accumulates enormous trust without actually being more reliable on things that matter. The trust score — kept/(kept+broken) — rewards volume over substance. There is no way for the system to distinguish between a user who kept 100 trivial promises and one who kept 10 meaningful, difficult ones.

**Bankruptcy spiral.** Users who break a few early promises lose their stake and quickly approach zero trust. At zero, they can't make new promises (nothing to stake), creating a permanent underclass of "bankrupt" users — the opposite of what healthy accountability looks like. Real-world trust rebuilds gradually through small acts; the current design offers no equivalent mechanism.

That said, the floor is not quite inescapable. Two design additions could provide recovery paths without undermining accountability:

- **Third-party staking (co-signer model):** A bankrupt user could make a promise where someone else stakes on their behalf. This requires finding a person who trusts you enough to put their own trust at risk — a meaningful signal, and arguably a more socially authentic recovery mechanism than passive regeneration. It mirrors real-world trust rebuilding, where someone vouches for you before you've re-established your own track record.

- **Constrained trust purchase:** Allow users to buy a small amount of trust, but *only* at the moment of creating a promise — not as a general top-up. This ties recovery directly to demonstrated commitment intent and prevents pure score inflation. You can't buy your way to a high balance; you can only buy enough to enter a specific promise you're actively making.

Both mechanisms are preferable to passive floor regeneration (Adjustment 3 below) because they require active participation rather than rewarding waiting. The current design is broken, but the fix is achievable without compromising the system's core incentives.

### Verdict

The app helps in the short term for specific, clear commitments between people who already have a healthy relationship. It works best as a lightweight commitment device for concrete, verifiable promises ("I'll send you the report by Friday").

In the limit — with sustained use across many relationships and promise types — it likely:
- **Calcifies social dynamics** by making trust quantitative and permanent
- **Punishes vulnerability** by making it financially risky to attempt ambitious promises
- **Makes people risk-averse** by systematically discouraging meaningful commitments in favor of trivial, safe ones

---

## 2. Stake Economy Equilibrium

Given known patterns from behavioral economics, game theory, and historical virtual economies, here is what the trust economy converges to:

### Trust Inflation

Kept promises generate +50% new trust out of thin air. There is no corresponding destruction mechanism — broken promises are redistributive (transferring existing trust), not deflationary. This means the total trust supply in the economy grows monotonically.

Two cooperative users starting with 100 trust each can generate unlimited trust:
- Round 1: Alice stakes 50 on a trivial promise to Bob. Bob marks it kept. Alice now has 125 (100 - 50 + 75), Bob has 125 (100 + 25). Total economy: 250 (was 200).
- Round 2: Bob stakes 50 on a trivial promise to Alice. Alice marks it kept. Bob has 150, Alice has 150. Total economy: 300.
- This pattern continues exponentially.

**Equilibrium**: Absolute trust numbers become meaningless. Without inflation controls, the "trust" metric carries no signal about reliability — only about activity volume and cooperation with farming partners.

### Collusion and Trust Farming

The app has no anti-collusion mechanism. Two rational actors will immediately discover that they can farm trust by exchanging trivial, guaranteed-to-succeed promises:

- Alice promises Bob: "I will breathe today." Stake: 50. Bob marks it kept.
- Bob promises Alice: "I will exist tomorrow." Stake: 50. Alice marks it kept.
- Net result per cycle: Both gain ~25 trust with zero real effort or commitment.

This is not hypothetical — every virtual economy with uncapped generation (game gold, social media engagement) develops farming behavior within weeks of launch. The incentive structure makes farming the dominant strategy: maximum trust gain, zero risk, zero effort.

### Loss Aversion and Risk Avoidance

Kahneman & Tversky's prospect theory establishes that people feel losses approximately 2x more intensely than equivalent gains. Applied to this system:

- A 50-stake promise risks losing 50 trust (felt as ~100 units of psychological pain)
- The potential gain is 25 trust bonus (felt as ~25 units of psychological pleasure)
- The expected utility is deeply negative even for promises the user is 80% confident they'll keep

**Prediction**: Users will adopt one of two strategies:
1. **Minimum viable stakes** — Using stake 1-3 for all promises, neutralizing the commitment device
2. **Certainty seeking** — Only making promises they are 100% certain to keep, which are by definition trivial

The promises that would benefit most from the commitment device — ambitious, uncertain, meaningful ones — are exactly the promises the economic structure discourages.

### Promisee Moral Hazard

The current design gives promisees zero risk and total control over resolution. This creates several perverse incentives:

- **Malicious farming**: A promisee can accept promises and mark them all "broken" to extract trust from promisers. There is no cost to false accusations.
- **Unconscious bias**: Even honest promisees have a financial incentive to mark promises "broken" when their own trust is low. The system creates a conflict of interest — the judge profits from the guilty verdict.
- **No accountability for judgment**: There is no reputation cost for promisees who frequently mark promises as broken. The trust score only measures *promiser* behavior.

The promisee is simultaneously judge, jury, and financial beneficiary of the verdict. This structure would be considered a conflict of interest in any legal or governance system.

### Wealth Concentration (Matthew Effect)

Users who succeed early accumulate trust, enabling them to make bigger stakes, earning bigger bonuses, compounding their advantage. Users who fail early run out of trust and can't participate. This is the Matthew Effect: "to those who have, more will be given."

Over time, the Gini coefficient of trust in the system will increase monotonically. A small number of power users (or farming pairs) will hold the vast majority of trust, while a long tail of users who attempted genuine promises and experienced a few failures will be effectively locked out.

This mirrors real-world wealth inequality dynamics, but compressed into a much faster timeline due to the 50% bonus rate.

### Steady-State Prediction

Given all of the above, after sustained use the app converges to:

1. **Power users** farm trust through trivial mutual promises with trusted partners, accumulating enormous trust balances that signal nothing about real reliability.
2. **Casual users** either make only tiny-stake promises (rendering the commitment device ineffective) or stop using the app after one bad experience wipes out their trust.
3. **Trust scores** become meaningless — everyone who farms has 100%, everyone who attempted real promises and experienced normal human failure has a damaged score.
4. **"Mark Broken"** goes mostly unused due to social discomfort, undermining the entire accountability mechanism. The rare uses become interpersonal weapons rather than honest assessments.
5. **The app becomes a trust-farming game** rather than an accountability tool, with engagement driven by the currency accumulation loop rather than genuine promise-keeping behavior.

---

## 3. Proposed Adjustments

### Adjustment 1: Promisee Skin in the Game

**Problem**: Promisees have zero risk and full control over resolution, creating moral hazard and incentivizing false "broken" verdicts.

**Solution**: Require the promisee to stake 25% of the promiser's stake when accepting a promise.

Revised payouts:
| Scenario | Promiser | Promisee |
|----------|----------|----------|
| Kept | Gets stake back + 50% bonus | Gets acceptance stake back + 50% bonus (on promiser's stake) |
| Broken | Loses stake | Gets promiser's stake but loses own acceptance stake |

This makes "Mark Broken" costly for the promisee — they sacrifice their acceptance stake. A promisee who honestly believes the promise was broken accepts the cost as fair. A promisee trying to profit from false accusations now faces a real loss.

**Implementation**: Modify `acceptPromise()` in `lib/store.ts` to deduct promisee stake. Modify `resolvePromise()` to handle dual-stake payouts. Add `promiseeStake` field to Promise type in `types/index.ts`.

### Adjustment 2: Diminishing Returns on Repeated Pairs

**Problem**: Flat 50% bonus on every kept promise enables unlimited trust farming between cooperative pairs.

**Solution**: Scale the bonus based on how many promises have been resolved between the same pair. First promise: 50% bonus. Each subsequent promise between the same pair reduces the bonus: 40%, 30%, 20%, 10%, 5% (floor).

This rewards building new trust relationships over farming existing ones. Users are incentivized to make promises to diverse partners — which is closer to the social behavior the app should encourage.

**Implementation**: Add a `calculateBonus()` function in `lib/store.ts` that queries resolved promise history between the pair. Use this in `resolvePromise()` instead of the fixed 0.5 multiplier.

### Adjustment 3: Trust Floor (Bankruptcy Protection)

**Problem**: Users who hit 0 trust are permanently locked out with no recovery path.

**Solution**: Three approaches, in increasing order of design quality:

1. **Passive floor + regeneration** (simplest): Set a trust floor of 10. Users can never drop below 10. Optionally add slow passive regeneration (+1 trust per day when below 10). This ensures users always have a path back, but rewards patience over action.

2. **Co-signer staking** (better): Allow a third party to stake on behalf of a bankrupt promiser. The co-signer vouches for the bankrupt user with their own trust, mirroring how real-world trust rebuilds through social proof. Requires no trust handout — recovery must be earned through a relationship.

3. **Constrained trust purchase** (complementary): Allow users to purchase a small amount of trust, but only at the moment of creating a promise — not as a general balance top-up. This ties the purchase to demonstrated intent and prevents speculative accumulation. The constraint "only when a promise is being made" is the key — it means you're buying in because you're committing to something, not just restoring a score.

Options 2 and 3 are preferable to option 1 because they require active participation. Passive regeneration rewards waiting; these reward commitment.

**Implementation**: For option 1 — add floor checks in `resolvePromise()` and `createPromise()` in `lib/store.ts`. For option 2 — add a `backerUserId` and `backerStake` field to the Promise type and handle stake deduction/return from the backer in `resolvePromise()`. For option 3 — add a `purchaseTrust()` function callable only during promise creation, with a per-promise cap.

### Adjustment 4: Promise Deadlines

**Problem**: Promises can linger in "accepted" status forever. A promisee who accepts but never resolves holds the promiser's stake hostage indefinitely.

**Solution**: Add an optional deadline field. If a promise passes its deadline without resolution, it auto-resolves as "expired": promiser gets stake back minus a 10% penalty, promisee gets nothing. This prevents indefinite hostage situations and adds temporal urgency that mirrors real-world promises.

**Implementation**: Add `deadline?: number` to Promise type. Add `'expired'` to PromiseStatus. Add expiration check logic in `lib/store.ts`. Add deadline picker in `CreatePromiseForm.tsx`.

### Adjustment 5: Dispute Mechanism

**Problem**: The promisee's "Mark Broken" verdict is final and unilateral. This discourages honest use (promisers fear unfair judgment) and provides no recourse for disagreements.

**Solution**: When a promisee marks a promise "broken," open a 24-hour dispute window. If the promiser contests, the promise enters a "disputed" state: both parties lose 10% of the stake, and the remaining 90% is returned to the promiser. This makes false accusations costly for promisees (they lose their acceptance stake + 10%) while protecting promisers from unilateral unfair judgment.

The 10% mutual loss on disputes represents the real-world cost of broken trust — even when the facts are ambiguous, the relationship has been damaged, and both parties bear some cost.

**Implementation**: Add `'disputed'` status and `disputedAt` field to Promise type. Add `disputePromise()` function in `lib/store.ts`. Add dispute button in `PromiseCard.tsx` for promisers when status is "broken" and within the dispute window.

---

## Priority Order

If implementing incrementally:
1. **Trust floor** (Adjustment 3) — prevents the worst user experience (bankruptcy)
2. **Promisee skin in the game** (Adjustment 1) — fixes the most fundamental incentive misalignment
3. **Diminishing returns** (Adjustment 2) — prevents economy-breaking farming
4. **Deadlines** (Adjustment 4) — prevents hostage situations
5. **Disputes** (Adjustment 5) — most complex, but addresses fairness
