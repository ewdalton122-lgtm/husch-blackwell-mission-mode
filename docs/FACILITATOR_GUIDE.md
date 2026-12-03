# Mission Mode — facilitator guide

An interactive replica of the Private Wealth demo org. Customers run Dana's change request themselves,
mostly by asking Agentforce, while exploring the app freely. Nothing they do touches a real Salesforce org.

## Live link

**https://ewdalton122-lgtm.github.io/husch-blackwell-mission-mode/**

For this customer, share: **https://ewdalton122-lgtm.github.io/husch-blackwell-mission-mode/?ref=husch-blackwell**
(the `ref` tags their sessions in the Mission Mode Usage dashboard). The link unfurls with a Husch Blackwell × Salesforce
preview card in email, Slack and Teams. Source: github.com/ewdalton122-lgtm/husch-blackwell-mission-mode

## What the customer sees

1. **Intro card** — the premise and the four missions, plus the disclosure that this is a replica.
2. **The world** — the Private Wealth app: Accounts, Contacts, Engagements, Leads, Reports, Dashboards.
   Rebuilt from this org's real metadata and fictional records, so they can open anything, sort list views,
   follow the Harrington family hierarchy and inline-edit picklists.
3. **The missions** — a card at bottom left with the current goal and a running clock.
4. **The nudges** — if they wander for a while: a bell message from Dana, then a toast with the next step,
   then Agentforce offering "Take me there". Nothing blocks them; nudges pause while they're actively clicking.
5. **The edges** — deep Setup, other apps, creating and deleting records show a friendly
   "This area isn't open in the sandbox" card with a "Back to mission" button.

## The four missions

| # | Mission | How it's done | Real build time |
|---|---|---|---|
| 1 | Track conflict review | Ask Agentforce (fields + both access levels), then place the fields on the client page | 8:06 |
| 2 | Add a "Referral Received" stage | Agentforce says it can't, then by hand in Object Manager | 2:06 |
| 3 | Clear the right Harrington, then report it | Inline edits, then Report Builder | 5:55 |
| 4 | A week later: "I can't edit this field" | Ask Agentforce why, then one sentence to fix it | 2:38 |

The closing card compares the customer's time with our real recorded build (16:07 total, 2:38 follow-up).

## What's real, and what's replayed

- **Real:** every screen's look, the org's metadata and fictional records, the builder screens
  (Lightning App Builder, Object Manager, Report Builder) which are actual captures from the demo org,
  and every Agentforce reply, including the ones where it says it can't do something.
- **Replayed:** the Agentforce conversation. Customers type in their own words and the sandbox matches
  their intent to the real recorded answer. There's no live AI, which keeps it predictable in front of a client.
- **Simulated:** record edits live in the browser session only. A refresh starts over.

## Running a session

- Send the link. Add `?ref=<name>` to tag the session, for example `?ref=husch-blackwell`.
- Best on a desktop browser, 1100px wide or more. It warns on smaller screens.
- Let them explore first. The missions wait. If they stall, the nudges will bring them back, or you can
  point them at "Take me there" on the mission card.
- If someone gets stuck inside a builder screen, "Do this step for me" advances one step; "Hint" highlights
  the right spot.

## Good moments to watch for

- **The approval step in Mission 1** — the plan appears, nothing is created until they click Confirm.
  This is the part most IT leaders care about.
- **Mission 2's honest "no"** — Agentforce telling them it can't add a Stage value lands well with skeptics.
- **The report in Mission 3** — the two same-name Harrington entities, clearly separate, built from their own edits.
- **Mission 4** — a question and a sentence replacing a support ticket.

## Reading the analytics

Anonymous usage goes to the Salesforce org behind the demo. In the **Mission Mode** app:

- **Mission Mode Usage** dashboard — mission progress, nudges shown vs followed, most explored pages,
  boundary hits, Agentforce prompts by intent, and activity by campaign link.
- Reports live in the **Mission Mode** report folder.

Only the matched intent is stored, never what the customer typed. Sessions are random ids with no personal data.

## Known limits

- Only the paths we built exist. Anything else shows the sandbox boundary.
- The in-app Agentforce assistant from the demo org is deliberately not replicated: its greeting names
  another company, which is a leftover from a different demo in that org.
- Progress resets on refresh, by design, so each customer starts clean.
