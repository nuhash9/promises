# Product and mechanism decision

## Goal

Promises helps two people turn a vague interpersonal commitment into a clear, voluntary agreement and gives them a low-shame way to compare perspectives afterward.

The primary value is not motivation through fear. It is:

1. clarity before commitment;
2. consent from the person affected;
3. protection against overcommitment;
4. an honest, structured check-in; and
5. repair when the two people do not see the outcome the same way.

## Versions considered

### 1. Transferable “trust” currency — rejected

The original prototype deducted trust from the promiser, paid the recipient after a miss, and minted bonuses after success.

This fails because it gives the recipient a financial interest in declaring failure, allows friendly or controlled accounts to mint unlimited trust, turns activity into a misleading proxy for character, and can strand users at low balances. Username-only identity made every score trivial to manipulate.

### 2. Symmetric stakes — rejected

Making both parties stake removes one asymmetry but creates another bad game: both people can collude, both can be punished by ambiguity, and a relationship disagreement becomes a negotiation over points. It still invites optimization of the score rather than care for the promise.

### 3. Weighted commitment points — rejected

A fixed wallet with user-selected 1–5 point stakes avoids inflation and transfers. It still asks people to price the moral importance of each promise, encourages performative high stakes, and makes the interface feel financial.

### 4. Three fixed shared slots — selected

Every open promise occupies one of three slots. Slots cannot be bought, earned, transferred, lost, or displayed publicly. An accepted promise occupies a slot for both people.

This preserves the useful part of a stake—opportunity cost—without creating a currency or a moral score. The cost of a promise is simply having less room to make another one.

## Core protocol

1. The promiser proposes a description, due date, observable definition of done, and optional context/change plan.
2. The proposal reserves one of the promiser’s three slots.
3. The recipient accepts or declines. Acceptance requires a free slot and activates the agreement for both people.
4. The promiser checks in first using one of five honest outcomes and adds context.
5. The recipient records whether their perspective aligns and adds their own context.
6. Only “completed as agreed” plus aligned perspectives resolves as kept.
7. Every other combination opens a private repair step. The promiser records a concrete repair, apology, replacement, or closure.
8. Stale proposals expire. Active promises have a 72-hour grace period. Unanswered outcome check-ins close without a shared resolution after seven days.

Neither participant can unilaterally create a public verdict, and no outcome transfers value.

## Adversarial review

| Failure mode | Design response | Remaining risk |
| --- | --- | --- |
| Sybil accounts and collusion | No minting, transfers, public scores, or capacity growth | People can still create throwaway accounts to contact others; rate limits and exact handles reduce reach |
| Recipient holds a promise hostage | Seven-day response window releases the slot without assigning blame | A meaningful conversation may still happen outside the app |
| Promiser disappears after accepting | 72-hour post-deadline grace transitions to repair and releases capacity | Notifications are not yet implemented |
| Coercive or inappropriate promises | Explicit safety acknowledgement, adult-only rule, decline, block, and report controls | A public launch requires active moderation and policy enforcement |
| Ambiguous success criteria | Required observable definition of done | Users can still write weak criteria; onboarding should be tested |
| Shame and conflict escalation | Private records, neutral outcome language, dual perspectives, repair-first flow | Any formalized promise can add emotional weight; qualitative research is required |
| Overcommitment | Three shared slots across promises made and accepted | Three is a hypothesis and should be tested, not gamified |
| Public reputation laundering | No public profiles, percentages, balances, or leaderboards | Users may still screenshot private history; product copy must avoid certification language |
| High-stakes misuse | Terms prohibit money, surveillance, health treatment, employment, housing, and eligibility decisions | Policy alone cannot prevent all misuse; reports need operational follow-through |

## Launch metrics

Do not optimize for promises created or daily engagement. Those metrics would reward overcommitment.

Prefer:

- percentage of proposals accepted without revision pressure;
- percentage with a concrete definition of done;
- time from due date to honest self-check-in;
- percentage of differing perspectives that receive a repair plan;
- participant-reported clarity, fairness, and relationship safety;
- blocks and reports per active pair;
- stale proposal and no-shared-resolution rates; and
- voluntary return after a completed or repaired promise.

## Monetization guardrails

Monetization is intentionally deferred. A future paid product could offer private team or community administration, longer personal reflection history, or export tools. It must never:

- sell capacity;
- take a cut from a miss;
- charge more after failure;
- expose or sell relationship data;
- create public trust rankings; or
- turn private history into employment, credit, insurance, housing, medical, or other eligibility signals.

The business should earn when people find the practice useful—not when they fail.
