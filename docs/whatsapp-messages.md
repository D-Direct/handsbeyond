# WhatsApp job update messages (DRAFT, for approval)

These are the automatic messages a customer gets on WhatsApp. Each one must be
approved by the Hands Beyond team, then submitted to Meta as a **utility**
template. Template names match `supabase/notifications.sql`.

`{{1}}` and so on are filled in automatically when the message is sent.
Every message ends with a "View job" button that opens the job page
(`https://handsbeyond.com/account/job/?id=...`).

| Template | When it is sent | Message |
|---|---|---|
| `request_received` | Customer sends a request | Hi {{1}}, we have your request {{2}} for {{3}}. We're finding the right helper and will message you here when someone is assigned. |
| `price_to_accept` | Helper sends a price or quote | Hi {{1}}, there is a price for your request {{2}} ({{3}}): {{4}}. Please review and accept it on the job page. |
| `agent_assigned` | Job confirmed with a helper | Good news {{1}}: {{2}} will help with {{3}} on {{4}}. Reference {{5}}. |
| `agent_on_the_way` | Helper starts travelling | {{1}} is on the way for job {{2}}. |
| `visit_started` | Helper starts the visit | {{1}} has started the visit for job {{2}}. |
| `visit_done` | Helper finishes | {{1}} has finished job {{2}}. Please check the visit report and let us know within 48 hours if anything is wrong. |
| `report_ready` | Visit report sent to customer | The visit report for job {{1}} is ready, with notes and photos. |
| `budget_request` | Helper asks for extra budget | {{1}} is asking for an extra {{2}} for job {{3}}: "{{4}}". Please approve or decline on the job page. |
| `job_cancelled` | Job cancelled | Job {{1}} ({{2}}) has been cancelled. Reply here if you have any questions. |
| `no_agent_found` | Nobody available | Sorry {{1}}, we couldn't find a helper for {{2}} at that time. Reply here and we'll help you pick another time. |

Agent messages (`job_offer`, `job_confirmed`, `job_cancelled`, `budget_decided`)
show in the agent app's Updates list for now; phone push notifications come later.

## Rules (from WhatsApp)
- Only send to customers who ticked "Send me job updates on WhatsApp".
- Utility messages must be about a job the customer asked for. No offers or
  promotions (those are "marketing" messages, charged about 35x more).
- A customer reply opens a 24-hour window in which agents and staff can chat
  freely. After 24 hours only approved templates can be sent.
