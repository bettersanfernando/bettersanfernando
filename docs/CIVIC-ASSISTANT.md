# Civic assistant

`/assistant` answers questions about the City of San Fernando, Pampanga in
English, Filipino, or Taglish, using only records published on this site.

## How an answer is made

1. `src/app/api/assistant/route.ts` accepts a same-origin JSON request, caps
   its size, validates it, and applies the per-visitor limit.
2. `guard.ts` handles crises, emergencies, abuse, threats, sexual content,
   prompt injection, politics, private-person lookups, and off-topic requests
   with fixed replies from `replies.ts`. No model is called.
3. `guard.ts` removes swearing and personal details (email, mobile, ID and
   card numbers) from what is left. An angry resident still gets an answer.
4. `retrieve.ts` finds records using `concepts.ts` (how residents phrase
   things), barangay names, project filters, and the site search index. If
   nothing matches, the reply says so and links to search.
   A question about a fund gets the report for the period asked, and the record
   states its dates. If that period, or an ordinance number, is not published,
   the reply says so first instead of passing off another one.
5. `prompt.ts` sends those records and the question to Workers AI.
6. `verify.ts` checks each line before it is sent, against the record it cites.
   A sentence with an amount, phone, duration, date, time, weekday, email, or
   web address missing from that record is dropped, and the reply says a detail
   was left out. In lists (health centers, hotlines, projects), a phone or
   amount must also sit under the entry the sentence names.
7. The page shows the text with links to the records it used. Links always come
   from the records, never from the model.

If the model is unavailable or the daily quota is used up, the matching records
are shown without a written answer.

The browser may send the resident's last three questions and the record IDs
from the last answer. It cannot send earlier answers, so those cannot be forged.

## Model and cost

| Setting         | Value                                                     |
| --------------- | --------------------------------------------------------- |
| Model           | `@cf/google/gemma-4-26b-a4b-it`                           |
| Free allowance  | 10,000 neurons a day, shared by the Cloudflare account    |
| Cost per answer | About 27 neurons (estimate), so roughly 330 answers a day |
| Past the limit  | Workers Free returns an error; it does not bill           |
| Accepted models | Only those in `FREE_MODELS` (`provider.ts`)               |

Keep the Cloudflare account on **Workers Free**. On Workers Paid, usage past the
allowance is billed and the code cannot prevent that.

Benchmark of 2026-12-23, through the full pipeline. A case passes when the
answer has the published facts, no known wrong claim, and the right language.

| Model                 | Short set (6) | Full set (15) | Neurons per answer |
| --------------------- | ------------- | ------------- | ------------------ |
| Gemma 4 26B           | 6             | 15            | 23                 |
| GLM 4.7 Flash         | 6             | 12            | 17                 |
| SEA-LION v4 27B       | 5             | 15            | 75                 |
| Llama 4 Scout         | 5             | 15            | 59                 |
| Llama 3.3 70B         | 4             | 12            | 77                 |
| gpt-oss-120b          | 3             | 9             | 103                |
| gpt-oss-20b           | 2             | 5             | 51                 |
| Mistral Small 3.1 24B | failed        | not run       | not measured       |

The sets are small and each case ran once, so treat close scores as ties. The
full set ran on the final version; the short set ran on an earlier one. Gemma
costs the least of the models that passed every case. Mistral returned errors
that were not investigated. To repeat it for one model, about 350 neurons, run
`pnpm assistant:benchmark --models=@cf/google/gemma-4-26b-a4b-it --set=full
--show`. Without `--models` it tests all of them and uses about 6,000 neurons.

## Deployment

Set these in Vercel as server-only variables, never with `NEXT_PUBLIC_`:

| Variable                | Required | Purpose                                     |
| ----------------------- | -------- | ------------------------------------------- |
| `CLOUDFLARE_ACCOUNT_ID` | For AI   | Workers AI account                          |
| `CLOUDFLARE_API_TOKEN`  | For AI   | Token limited to Workers AI                 |
| `ASSISTANT_MODEL`       | No       | Another model from `FREE_MODELS`            |
| `ASSISTANT_AI`          | No       | `off` stops model calls; records still show |

Then add one rate-limit rule in the Vercel Firewall: path equals
`/api/assistant`, 20 requests per 60 seconds per IP, action 429. The limits in
`limits.ts` (15 requests a minute and 40 written answers a day per visitor)
are per server instance, so this rule is the shared one. Checked 2026-12-23:
Hobby includes one rate-limit rule and 1,000,000 allowed requests, counted per
region. Without the rule, one person could use up the day's free answers; the
site would then show records only until 00:00 UTC, at no cost.

**Rollback:** set `ASSISTANT_AI=off` and redeploy to stop AI use. To remove the
feature, revert its commit; it has no database or stored state.

## Privacy

The server stores no conversations. Logs hold outcome names such as
`assistant:cached`, never questions or addresses. The conversation stays in the
browser tab's session storage until the tab closes or the resident starts over.

## Known limits

- The verifier can miss a figure given the wrong meaning within one record, such
  as a tax rate called the total fee, and it cannot check claims without figures.
- Finance records say that pesos are assumed when a report names no currency.
  Quarterly reports are running totals, so a single quarter cannot be answered.
- Word lists and patterns miss new phrasing. They are a first filter; the model
  has no tools, secrets, or write access to misuse.
- Crisis numbers in `replies.ts` are not part of the civic export. They match a
  [Commission on Human Rights statement of 2025-10-10](https://chr.gov.ph/statement-of-the-commission-on-human-rights-on-the-celebration-of-world-mental-health-day-and-national-mental-health-week/).
  The NCMH site blocks automated reads, so it was not checked. City hotlines
  come from the civic export and matched the
  [Citizens Portal](https://citizensportal.csfp.io/hotlines) on 2026-12-23,
  except the second police number (0956-820-5255), which comes from police
  Facebook posts. No number was test-called. Recheck before each release.
- A fluent Filipino speaker should review the word list and replies. There is
  no Kapampangan list.

## Checks

`pnpm assistant:smoke` covers retrieval, guardrails, verification, limits,
failures, and streaming with a scripted model. It needs no network or quota.
Add a case there when a resident's question is answered wrongly.
