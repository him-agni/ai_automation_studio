# Decision rules

Proposed version 3.3. These rules have not been tested with users or shown to predict safety or success. They are not legal, privacy or security approval.

## Contents

1. Current-use safety and urgent concerns
2. Access
3. Risk questions
4. Risk label
5. Required checks
6. Ratings
7. Status, value view and ranking
8. Before any pilot
9. Specialist help and immediate danger

## 1. Current-use safety and urgent concerns

Apply this at **any step**, as soon as evidence appears. The safety questions S1 to S3 are in `collect.md`. Skip them only if nobody uses AI. If the answer to AI use is Not sure, treat missing safety answers as Unsure. If you later find any use, change the answer to Yes.

Raise a flag when the answer is **Yes** or **Unsure**. If one source says No and other evidence suggests it happens, treat the answer as at least Unsure and raise the flag. Say "to confirm" unless it is established.

Put the flag at the **top of your reply**. Give the action below and ask the volunteer to tell the urgent contact today. Do not wait for the next step or the report. These are recommendations for the organization to act on.

| Flag | Concern | Recommended action now | Clears when |
| --- | --- | --- | --- |
| **X1** (S1) | Sensitive information in an unapproved tool | Advise stopping further entry of that information. Tell the organization’s urgent contact today. The organization follows its incident steps. Do not collect the information or other details of it. | The urgent contact confirms what was established, who reviewed it and what safeguard is now in place. |
| **X2** (S2) | Unchecked AI output used outside the organization | Advise pausing sending, publishing or acting on unchecked output until a person checks it. Tell the urgent contact today. | A required human check is in place and the contact confirms it. Past outputs have been considered. |
| **X3** (S3) | AI helps decide or rank important opportunities | Advise pausing AI’s part in the decision. People continue the decision without it. Tell the urgent contact today and request specialist review. | A suitable specialist has reviewed the use and an authorized leader has recorded what happens next. |

**Only the organization can clear a flag.** Clear it when the condition above is met, and record who confirmed it, their role and the date. The history may still make the answer Yes.

While a flag is open:

| Flag | Restriction | Ideas it affects |
| --- | --- | --- |
| X1 | No use of personal or sensitive information may start | M1 or H2 is Yes or Unsure |
| X2 | No use that sends AI output outside the organization may start | M2 is Yes or Unsure |
| X3 | AI's part in the current decision stays paused | A proposed use like it is H1 |

An open flag that affects an idea sets its Readiness to 1.

## 2. Access

Record all three for every idea. Choose the least access that does the job.

| Question | Answers |
| --- | --- |
| How does information get in? | **Typed**, **uploaded** or **connected** |
| How much can be reached? | **Only what is needed** or **more than needed** |
| What can AI change? | **Nothing**, **with approval of each action** or **without approval** |

- Typed means information that does not come from the organization's files, records or accounts, such as public or made-up text. Pasting text copied from those files or records counts as **uploaded**.
- Judge reach by what the tool or account **can** open, not by what people plan to open. A connector may use all of a person's existing permissions. Do not assume a one-folder limit exists. Record how a limit would be enforced.
- "Change" includes send, share, edit, delete, buy and pay.
- If any answer is not known, write **Unknown**.

Access settles some risk answers:

| If | Then |
| --- | --- |
| Information is uploaded or connected | M3 is Yes |
| AI can change something without approval of each action | H5 is Yes |
| It reaches more than needed and that includes sensitive information | H2 is Yes |
| It reaches more than needed and nobody knows whether that includes sensitive information | H2 is at least Unsure |

## 3. Risk questions

Answer every question **Yes**, **No** or **Unsure**. A blank is Unsure. Give the reason and evidence for each Yes and Unsure, and the basis for each No. If the facts do not settle a question, use Unsure and ask.

**Sensitive information:** Information that could cause harm if exposed or misused. Examples: health, disability, immigration, money, criminal or abuse history, children’s information, case notes, government ID numbers and passwords. Your organization may add other types.

- **Money** about a person includes income, debts, financial hardship and giving history. This is a cautious default in this kit.
- **Totals and de-identified information.** If totals, summaries or records with names removed are made from sensitive information, H2 stays **Unsure** until the person named as qualified to decide privacy questions confirms, **for this use**, that they are not sensitive and that people cannot be picked out. Record who, when and what they looked at. Removing names yourself, or the size of a count, does not settle it. If that person says they are sensitive, H2 is Yes. Totals the organization has already published are public information.
- If H2 is confirmed No, still answer M1 and the other questions on the facts.

**Stop questions**

- **T1.** Would this use break a law, contract, funder or donor rule, regulatory or advisory opinion, consent limit or promise, or has permission to use the information been refused?
- **T2.** Could a realistic mistake cause serious harm that you have no practical way to prevent or undo?

**Answering T1.** Not knowing of a restriction is not No. The role that checks rules is named in the permission record; its answers are in the rules record (`collect.md` section 6).

| T1 answer | When |
| --- | --- |
| **Yes** | A known break, or permission was refused |
| **No** | (a) the role that checks rules confirmed it for this use, and that is recorded; **or** (b) all of these are true: access is typed; only public or made-up information; M1 and H2 are No; and the rules record has been answered with no rule, and nothing unchecked, about this activity or the people or organizations it concerns |
| **Unsure** | Everything else, including "Not checked" and "Nobody named" |

**Combining.** A use combines information when it puts together two or more sets of the organization's or partners' information (such as files, lists or systems), links information about different kinds of people (such as donors and people served), or adds outside information to what the organization holds about people. Using several public web pages that are not about those people is not combining. For a use that combines, T1 can be No only when the role that checks rules confirms that **the combination** is allowed. Clearing each set on its own is not enough. Ask even when no document mentions a limit.

Do not decide what a law, contract or opinion means. Record what that role says.

**High-risk questions**

- **H1.** Would AI help decide, rank or recommend who gets a service, benefit, job, volunteer role or other important opportunity?
- **H2.** Would it use sensitive information?
- **H3.** Would it talk directly with, or advise, children or people in vulnerable situations?
- **H4.** Could a mistake seriously affect someone’s safety, health, money, legal position or access to help?
- **H5.** Would it send, change, delete, buy or pay for anything without a person approving each action?

**Moderate-risk questions**

- **M1.** Would it use personal information that is not sensitive, such as names or contact details?
- **M2.** Would AI output go to anyone outside the organization, including after a person edits it?
- **M3.** Would the AI tool connect to your files, records or accounts, or have files uploaded from them?
- **M4.** Could a mistake cause a real work problem, such as a missed deadline or wrong public information, even if fixable?
- **M5.** Would it connect two or more systems, or need custom code or automation?

Check the written idea answers (U1 to U13 in `collect.md`) against these answers. If they disagree and the person cannot settle it, use the more cautious one.

| Written answer | Check |
| --- | --- |
| U1 | One clear task. Split several tasks into separate ideas |
| U2 | P6 |
| U3, U4 | P4, Impact |
| U5 | Whether to try an option without AI first |
| U6 | H2, M1, P1 |
| U7 | H3, H4, P9 |
| U8 | P9 |
| U9 | T2, H4, M4, P7 |
| U10 | T2, H1, H4, P5 |
| U11 | H5, M3, M5, P10, Access |
| U12 | P2, P8, Feasibility |
| U13 | T1, P10 |
| Data sheet | DATA, H2, T1 (combining), Feasibility |

## 4. Risk label

Use the **first** line that fits. Still list every other problem.

| Condition | Label | Ranked? |
| --- | --- | --- |
| T1 or T2 is Yes | **Do not proceed as designed** | No |
| Any of H1 to H5 is Yes | **Specialist review first** | No |
| Any T or H answer is Unsure, or any access answer is Unknown | **Find out first** | No |
| Any M answer is Yes or Unsure | **Extra safeguards** | Yes |
| Everything else | **Standard checks** | Yes |

A high benefit never changes a label. A volunteer does not lower a High answer. If the design changes, review it again as a new design.

## 5. Required checks

When choosing checks, treat an Unsure M answer as Yes. An idea needs every row whose condition fits. List each check once. List checks for ranked ideas. For unranked ideas, list what must be settled first: the open questions behind the label, unknowns on the data sheet and, for health information, any agreement the rules role says is needed.

| When | Checks |
| --- | --- |
| Every idea | P10, A2, P2, P3, Q16, Q17, A5 |
| It uses organization information: uploaded or connected, or M1 or H2 is Yes | DATA |
| Information is uploaded or connected | P1, Q10, Q11, Q15, A3 |
| Information is connected | Q6, Q7, ADMIN |
| It reaches more than needed | REACH |
| AI can change something, with or without approval | CHANGE, Q7 |
| M5 is Yes or Unsure | Q18 |
| M1 or H2 is Yes (personal or sensitive information, even if typed) | P1, Q15, A3 |
| M2 is Yes or Unsure | A4 |
| Any of H1 to H5, M1 or M2 is Yes or Unsure | P9 |

If AI can change something and the change cannot be undone, review T2 and H4 again.

### What each check means

- **P checks:** the pilot condition in section 8 is true for this use.
- **Q and A checks:** the organization's answer in `collect.md` reaches **level 4** for Q6, Q10, Q11, Q15, A2, A3 and A4, or **at least level 3** for Q7, Q16, Q17, Q18 and A5. Apply them to a new idea even if nobody uses AI yet.
- **Q16 has a second part:** the written rules must also cover this kind of use. If they say nothing about, for example, connected tools or automatic actions, Q16 is not met for an idea that needs them.
- **DATA:** the data sheet (`collect.md` section 14) is filled in, and evidence seen or heard from a role that knows this data shows all four: (1) it is kept in a known place; (2) the fields and history this use needs exist; (3) a named role checks that it is correct and current, and the organization says the latest result is good enough for this use; (4) a named role can provide it. Data known to be missing, wrong, out of date or too little is a gap. If nobody knows, DATA is Unknown. Answers to Q4 and Q5 describe the whole organization and do not meet or fail DATA alone. If either is below 4, DATA cannot be Met without evidence about this data set.
- **Agreements and P10:** P10 includes any agreement the rules role says the information needs with that tool, such as a health-data agreement, covering the product and features actually used. If the use involves health information and that role has not said whether one is needed, P10 is Unknown.
- **ADMIN:** the person who administers each connected system, with authority to do so, approved the connection.
- **REACH:** there is a list of what can be opened and a reason narrower access will not work.
- **CHANGE:** each action needs a person's approval, actions are recorded, and there is a way to undo them.

### Check states

| State | Meaning |
| --- | --- |
| **Met** | True for this use, supported by evidence seen or heard. A public page or an assumption cannot show internal practice |
| **Gap, fix owned** | Not met, and the organization named a fix and the role that will do it |
| **Gap, no owner** | Not met, and the fix or its owner is missing |
| **Unknown** | Nobody has established whether it is true |

A fix that you suggest does not count until the organization names it and its owner.

## 6. Ratings

**Rate Impact for every idea, ranked or not.** Rate Readiness and Feasibility for ranked ideas only. Every rating is a **proposal** until the volunteer approves it. Record the reason and evidence. Mark a rating **uncertain** when its evidence is missing, disputed or assumed, and use the lower of the values it could be. Name what would raise it.

**Impact:** use the highest line the evidence supports. If none of 2 or 3 is supported, use 1. A written strategic priority or a leadership discovery answer can be evidence. For an unranked idea, Impact is the benefit the evidence supports **if the idea worked as described**. It says nothing about whether the use is allowed, safe or wise.

| Rating | Meaning |
| --- | --- |
| 1 | Small or occasional benefit |
| 2 | Regular benefit for one team |
| 3 | Advances a priority that leaders agreed, or helps several teams often |

**Feasibility, including resources:** use the first line that fits.

| Rating | Meaning |
| --- | --- |
| 1 | Needs custom work, including a prediction model that must be built or tested by someone with data skills; or a needed setup has no named owner; or cost or upkeep is not covered or not known |
| 2 | Needs connector or administrator setup, with a named owner, and cost and upkeep covered |
| 3 | Works with a built-in feature, typed input or manual upload, with little upkeep that is covered |

Use 2 or 3 only when the platform facts it depends on are checked or the organization confirmed them. Say which.

**Readiness:** follows from the check states.

| Rating | Meaning |
| --- | --- |
| 1 | Any check is Unknown or Gap, no owner; or an open urgent flag affects the idea |
| 2 | No rating-1 condition, and at least one check is Gap, fix owned |
| 3 | Every check is Met |

## 7. Status, value view and ranking

**Status.** Give every idea one status. It follows from the label and Readiness.

| Label, and Readiness for ranked ideas | Status |
| --- | --- |
| Do not proceed as designed | **Do not proceed as designed** |
| Specialist review first | **Specialist review first** |
| Find out first | **Find out first** |
| Extra safeguards or Standard checks, Readiness 1 or 2 | **Fix gaps first** |
| Extra safeguards or Standard checks, Readiness 3 | **Ready to plan** |

If an open urgent flag affects an idea, add "(restricted: X1)" or the flag that applies. **Ready to plan** means every required check is Met, so planning can start. No status permits a pilot.

**Value view.** List **every** idea by Impact, highest first. Ideas with the same Impact are tied; their order means nothing.

| Idea | Impact | Status | What must happen next |
| --- | --- | --- | --- |

The value view shows what could matter most. It is not the order of work. Mark uncertain ratings with `?`.

**Ranking.** Only ideas labeled Extra safeguards or Standard checks are ranked.

1. Leave unranked ideas out. They stay in the value view with their status.
2. Order the rest by **Impact**, highest first. Break ties by **Readiness**, then **Feasibility**.
3. If ideas still tie, show them as tied. Leadership chooses and records why.
4. Do not add, average or weight the ratings into one score.
5. **Sensitivity check:** change one uncertain rating of a ranked idea by one point at a time, up and down within 1 to 3. State whether the first place or the recommended next step changes, and what evidence would settle it. If no ranked rating is uncertain, say so.

State plainly when the first-ranked idea has Readiness 1: it is first among ranked ideas for value, and its gaps must be closed before any pilot.

If no idea can be ranked, say so. Do not fill the gap with a weak idea.

**Recommended next step.** Every handoff names one. First place shows value order. It is not always the next step. Use the **first** line that fits.

| Case | Recommended next step |
| --- | --- |
| At least one ranked idea is Ready to plan | Plan the highest-ranked Ready to plan idea |
| No idea is Ready to plan, but at least one is ranked | Close the gaps for the first-ranked idea. Name each fix and its owner role, or Unknown |
| No idea is ranked, and at least one is Specialist review first or Find out first | Do the reviews or answer the questions for whichever of those has the highest Impact |
| Every idea is Do not proceed as designed | Leadership decides whether to redesign or drop them. Propose no other work on those designs |

- If ideas tie for the line that fits, show them all. Leadership chooses.
- Say why this step is recommended, using the case that fits. Do not call it the most valuable unless nothing has higher Impact.
- **Show beside it what higher-value ideas need first.** List every other idea that has higher Impact than the idea in the next step, is ranked above it, or is unranked with the same Impact. Give each one its status and what must happen. Show this as prominently as the next step.
- Leadership may choose differently. Record the choice and the reason. For an unranked idea, they may choose only its review or questions. Never offer to implement it.
- An open urgent flag is still raised first.

## 8. Before any pilot

**A rank or a status does not permit a pilot to start.** This kit stops at the handoff. Before a pilot, the label must allow ranking, every required check must be Met, every condition below must be true, no open urgent restriction may apply, and the organization's decision-maker must approve. P9 may be "Not needed" only if H1 to H5, M1 and M2 are all No.

Put unmet items in the follow-up scope brief. Missing baseline measures, test plans, fallback arrangements and stop criteria (P4 to P7) do not on their own change a ranking. If cost or upkeep is not covered or not known (see P8), that affects Feasibility under section 6, which can change a ranking.

- **P1.** Someone with authority confirmed the organization may use the needed information for this purpose.
- **P2.** A named owner will run, maintain and be accountable for the use.
- **P3.** A named reviewer can check each output against a trusted source and reject it.
- **P4.** We recorded a starting measure and a goal.
- **P5.** We have a test plan that uses made-up or approved safe examples before real work.
- **P6.** We can do the task without AI if it fails.
- **P7.** We wrote down what will make us pause or stop.
- **P8.** We can afford the money and time to run and maintain it.
- **P9.** People who may be affected, or trusted representatives, were asked and serious concerns were addressed.
- **P10.** The chosen tool’s privacy, security and data-use terms were checked, and it is approved for this use.

Also put wider-rollout concerns in the brief: unknown or unchecked current AI use (A1, A6), and weak participation of staff, volunteers or people served (Q12 to Q14).

## 9. Specialist help and immediate danger

Name the type of help and the organization role that will arrange it. If help is not available, the idea stays on hold.

| When | Possible expertise |
| --- | --- |
| X1: sensitive information may have reached an unapproved tool | Privacy and security. Legal advice if the organization or specialist considers it needed |
| X3 or H1: decisions or rankings about opportunities | Someone who knows the service and fairness issues; privacy or legal advice as relevant |
| H2: sensitive information | Privacy and security |
| H3: children or people in vulnerable situations | Safeguarding lead; accessibility expertise as relevant |
| H4: serious effect on safety, health, money, legal position or access to help | A qualified expert in that field |
| H5: AI acts without approval of each action | Technical and security |
| Health information: which rules and tool agreements apply | The organization's compliance or privacy lead, or a suitable advisor |
| Prediction work, or data quality the organization cannot judge | Data or analytics specialist |
| T1 is Yes or Unsure | Legal, contract, funder-rule or privacy advisor, as relevant |
| T2 is Yes or Unsure, or a concern is beyond the volunteer's knowledge | An expert in the kind of harm or system involved |

**If someone may be in immediate danger,** tell the volunteer to contact emergency services (911 in the United States) and follow the organization's safeguarding steps now. Tell the urgent contact about any possible harm happening now.
