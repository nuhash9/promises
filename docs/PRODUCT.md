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

1. The recipient generates a one-time relationship code and shares it privately with a person they already know. That person proposes a description, due date with explicit time zone, observable definition of done, and optional context/change plan.
2. The proposal reserves one of the promiser’s three slots.
3. The recipient accepts, declines, or requests changes. A change request closes the draft and releases capacity; a revised agreement needs a fresh code. Acceptance requires a free slot and activates the agreement for both people.
4. The promiser checks in first using one of five honest outcomes and adds context.
5. The recipient records whether their perspective aligns and adds their own context.
6. Only “completed as agreed” plus aligned perspectives resolves as kept. An aligned non-completion records only that the agreement was not completed as written; it does not claim the people disagree.
7. A genuinely different perspective is labeled as such. In either kind of unresolved outcome, either participant may offer an optional repair, replacement, new conversation, or closure.
8. Stale proposals expire. Active promises close neutrally after a 72-hour post-deadline grace period. Unanswered outcome check-ins close without a shared resolution after seven days. Every automatic-close deadline is shown on the record.

Either participant may close an active or unresolved promise immediately without assigning blame. Blocking also closes every shared open promise and prevents new proposals in either direction.

Neither participant can unilaterally create a public verdict, and no outcome transfers value.

## Adversarial review

| Failure mode | Design response | Remaining risk |
| --- | --- | --- |
| Sybil accounts and collusion | No minting, transfers, public scores, or capacity growth; signup is controlled-beta gated | Throwaway accounts remain possible if an access code leaks |
| Handle squatting, typos, and unsolicited proposals | A proposal requires an exact handle and a recipient-generated one-time code | Codes can still be forwarded; users are told to share them privately |
| Recipient holds a promise hostage | Seven-day response window releases the slot without assigning blame | A meaningful conversation may still happen outside the app |
| Promiser disappears after accepting | Either person can close immediately; the 72-hour post-deadline grace records no check-in and releases capacity | Notifications are not yet implemented |
| Coercive or inappropriate promises | Explicit safety acknowledgement, adult-only rule, change request, immediate neutral exit, block-and-close, and durably stored report with operator alert | A broader launch requires validated moderation coverage and policy enforcement |
| Ambiguous success criteria | Required observable definition of done | Users can still write weak criteria; onboarding should be tested |
| Shame and conflict escalation | Private records, neutral outcome language, dual perspectives, repair-first flow | Any formalized promise can add emotional weight; qualitative research is required |
| Overcommitment | Three shared slots across promises made and accepted | Three is a hypothesis and should be tested, not gamified |
| Public reputation laundering | No public profiles, percentages, balances, or leaderboards | Users may still screenshot private history; product copy must avoid certification language |
| High-stakes misuse | Terms prohibit money, surveillance, health treatment, employment, housing, and eligibility decisions; controlled-beta access and moderation health gate launch | Policy and access control cannot prevent all misuse; beta research must measure coercion and misuse directly |

## Launch metrics

Do not optimize for promises created or daily engagement. Those metrics would reward overcommitment.

Prefer:

- recipients’ reported freedom to decline or request changes;
- percentage with a concrete definition of done;
- time from due date to honest self-check-in;
- participant-reported clarity, fairness, and relationship safety;
- blocks and reports per active pair;
- stale proposal and no-shared-resolution rates; and
- voluntary return after a completed or repaired promise.

Do not optimize acceptance, “kept” outcomes, next-step creation, streaks, or time in app. Each can turn healthy refusal or honest closure into an apparent product failure. During the controlled beta, review qualitative safety interviews alongside aggregate operational metrics before changing the three-slot hypothesis.

## Monetization guardrails

Monetization is intentionally deferred. Account access, safety controls, deletion, and export are baseline rights and must remain free. A future paid product could offer optional private reminder channels, reusable agreement templates, or carefully scoped community administration. It must never:

- sell capacity;
- take a cut from a miss;
- charge more after failure;
- expose or sell relationship data;
- create public trust rankings; or
- turn private history into employment, credit, insurance, housing, medical, or other eligibility signals.

The business should earn when people find the practice useful—not when they fail.

## Controlled-beta learning plan

Start with 15–30 adult pairs who already know one another. Interview both participants separately after their first proposal and first resolution, including different perspectives and neutral closes. Do not optimize acquisition, daily use, or total promises created.

Test these questions before changing the economy:

- Do three slots feel like useful permission to say “not yet,” or like an artificial scarcity game?
- Does recipient-created contact consent prevent surprise pressure without making ordinary proposals too cumbersome?
- Do the five self-report outcomes make honesty easier, or create loophole-seeking and semantic arguments?
- Does “different views” invite a useful conversation, or merely defer judgment outside the product?
- Do optional next steps feel supportive, or like a disguised obligation to reconcile?

Pause invitations and investigate any serious coercion, stalking, retaliation, or eligibility misuse. Revisit the slot count or release rules if more than one quarter of interviewed pairs say they closed a meaningful promise mainly to recover capacity. Revisit language and consent if more than one in ten participants reports feeling pressured to accept, align, or offer a repair. These are early warning thresholds for a small qualitative beta, not claims of statistical certainty.
