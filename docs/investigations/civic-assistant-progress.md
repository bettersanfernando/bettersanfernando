# Civic assistant: checkpoint

Working file for the `feat/civic-assistant` branch. Update it at each
milestone.

**Resume:** run `claude --continue` in the repository and say "resume the civic
assistant from docs/investigations/civic-assistant-progress.md". There is no
verified unattended resume: scheduled prompts in Claude Code last only as long
as the open session.

## Decisions

- Retrieval first, model second. The model only sees reviewed records, and is
  only called when a record was found.
- No database, vector store, or new dependency.
- Money guarantee: Workers Free returns error 3036 past 10,000 neurons a day
  and does not bill. Only free-plan models are accepted by the code.
- Cross-instance rate limiting: one Vercel WAF rule (included on Hobby), set in
  the dashboard. The in-process limiter is a second layer only.
- Dedicated `/assistant` page. A floating link on other pages opens it; there is
  no embedded chat widget.
- The existing Cloudflare token is kept, by the owner's decision.
- Conversations are never stored on the server.

## Status

| Phase                         | State |
| ----------------------------- | ----- |
| 1. Audit                      | Done  |
| 2. Architecture               | Done  |
| 3. Retrieval                  | Done  |
| 4. Guardrails                 | Done  |
| 5. Model benchmark            | Done  |
| 6. API route                  | Done  |
| 7. Page                       | Done  |
| 8. Security, QA, review, docs | Done  |

**Next action:** the owner reviews the preview deployment and decides on the
firewall rule and the release. See [CIVIC-ASSISTANT.md](../CIVIC-ASSISTANT.md).
Not merged or released.
