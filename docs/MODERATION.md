# Moderation operations

Promises is a controlled beta, not an unattended self-service network. A human moderation path is a release requirement. Reports are stored in the application database first and then a minimal webhook alert is sent to the accountable owner. The alert contains a report ID and reason, not promise text, notes, handles, or participant IDs.

## Required production configuration

Set all of these before exposing the deployment to participants:

- `MODERATION_OWNER`: the name and role of the single person accountable for the queue during the current shift or launch window. Do not use a team name with no on-call owner.
- `MODERATION_WEBHOOK_URL`: an HTTPS endpoint that reaches the on-call moderation channel or case system.
- `MODERATION_WEBHOOK_SECRET`: a strong bearer secret of at least 24 characters. It is required for the controlled-beta health gate.
- `NEXT_PUBLIC_SUPPORT_EMAIL`: a monitored address published on the Safety page. It must not be a no-reply mailbox.
- `NEXT_PUBLIC_MODERATION_HOURS`: the honest human-reviewed coverage window shown beside that address, including a time zone.

`getModerationReadiness()` in `lib/moderation.ts` is the deploy-time/runtime readiness source. Production health must fail when readiness is false. Test the webhook with a non-sensitive synthetic report after each environment or secret change.

## Ownership and response target

The named owner checks the open queue at the beginning and end of every coverage window and acknowledges every new alert.

- Urgent safety indicators—credible threats, stalking, coercion, sexual exploitation, self-harm, or exposure of precise location/private credentials: acknowledge within 30 minutes during the published beta coverage window. Suspend contact in the product, preserve only what is needed for the case, and follow the urgent-safety boundary below.
- Other reports: acknowledge within 4 hours during the coverage window and resolve or document the next action within 24 hours.
- Webhook delivery failure or an unmonitored support inbox: stop new invitations until alerting is restored. The database queue remains the source of truth.

Publish the actual coverage window beside the support address during a beta. Do not imply 24/7 staffing unless it exists.

## Triage procedure

1. Open the oldest `open` report by ID from the alert. Query the database from an audited administrative session; do not paste promise content into chat or ticket tools.
2. Confirm whether the reported account and promise still exist. Review the minimum content needed to classify the report.
3. Check for repeated open reports involving the same account. Do not use the number of reports as a public score or as automatic proof of wrongdoing.
4. If continued contact is unsafe, suspend the reported account and revoke its sessions. Blocking by a participant is immediate and does not require moderator approval.
5. Record the decision in the report status using the current case convention: `reviewing`, `resolved_actioned`, `resolved_no_action`, or `escalated`. Add a separate restricted case note only if the operational system supports it; do not place case notes in promise events.
6. Respond through the monitored support channel when doing so is safe. Never reveal the reporter’s identity to the reported person.

Use the bundled parameterized workflow for routine queue work:

```bash
npm run reports:open
npm run reports:review -- review REPORT_ID
npm run reports:review -- resolve REPORT_ID resolved_no_action "Reason for the decision"
```

Equivalent Turso/libSQL commands for incident recovery are below (bind values; never interpolate user input):

```sql
SELECT id, reporter_id, reported_user_id, reporter_ref, reported_user_ref,
       promise_id, reason, created_at, status
FROM reports
WHERE status = 'open'
ORDER BY created_at ASC
LIMIT 25;

UPDATE reports SET status = 'reviewing' WHERE id = ? AND status = 'open';

UPDATE users SET status = 'suspended' WHERE id = ?;
DELETE FROM sessions WHERE user_id = ?;

UPDATE reports SET status = 'resolved_actioned' WHERE id = ?;
```

Use a transaction for account suspension and session revocation. A suspension is a safety containment action, not a public judgment. Restore access only after documented review by the named owner or a designated second reviewer.

Account deletion removes handles, account credentials, promise content, and direct report-to-account links. Open, reviewing, and escalated cases retain only the report reason, lifecycle fields, and one-way pseudonymous case references so either party cannot erase an unresolved safety case. Never attempt to reverse or publicly expose those references.

## Urgent-safety boundary

Promises is not an emergency, crisis, law-enforcement, or clinical service. If someone appears to be in immediate danger, direct them to local emergency services and a trusted person outside the app. Do not promise active monitoring, location tracing, or emergency intervention. Do not investigate beyond the data already available to the service, contact alleged victims outside the published support channel, or share account data without a valid legal basis.

For child sexual abuse material, credible imminent threats, or another category with a jurisdiction-specific reporting duty, stop ordinary triage and follow counsel-approved escalation instructions. Those instructions, jurisdiction, counsel contact, and evidence-preservation limits must be written and available to the named owner before inviting users from that jurisdiction.

## Launch gate and routine checks

Do not launch or continue accepting new invitations unless all checks pass:

- moderation readiness reports no issues;
- a named owner is currently covering the published window;
- a synthetic webhook alert reaches the destination and can be acknowledged;
- the support inbox accepts external mail and has a tested responder;
- the open-report query has been tested against production using least-privilege access;
- suspension revokes active sessions and prevents authentication;
- data retention and deletion jobs are operating;
- production `/api/health` is healthy with the remote database and moderation configuration.

At each release and weekly during beta, repeat the alert, inbox, queue, suspension, and retention checks. Record the date, owner, result, and follow-up item in the private operations log. Any failed check pauses new invitations until repaired.
