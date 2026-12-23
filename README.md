# AI automation studio

Claude Code skills that help volunteers support nonprofits. Each project lives in its own folder with its own README, and you run it from inside that folder.

Where each project stands and what comes next: [ROADMAP.md](ROADMAP.md).

| Project | What it does | Start here |
|---|---|---|
| [Website Auditing Automation](Website%20Auditing%20Automation/) | Audits a nonprofit's public website (donating, volunteering, getting help, events, accessibility, speed, privacy, content, software upkeep) and writes a short report of the top fixes. Read-only: it never submits anything. | [README](Website%20Auditing%20Automation/README.md) |
| [AI Readiness Assessment](AI%20Readiness%20Assessment/) | Guides a volunteer through a nonprofit AI readiness assessment: evidence, ideas, risk checks, roadmap and handoff. | Written, not yet tested; README to come |
| Content Calendar | Writes a 30-day social media calendar with formats, hooks, captions and weekly briefs. | Planned |
| Social Media Automation | Finds files in Drive, drafts posts, waits for approval, schedules them and tracks results. | Planned |
| Ad Grants Audit | Audits a Google Ad Grants account from its exports and writes a report and a 30-day plan. | Planned |
| Fundraising Assistant | Finds and qualifies company and foundation funders, keeps them in a CRM and drafts emails for approval. | Planned |
| Data Consolidation | Brings data from many files into one place, once or every month. | Planned |
| Deployment Migration | Plans a website's move to a new host and checks the site before and after. | Planned |
| Grant Writer | Drafts grant answers and funder reports from the organization's own documents. | Planned |
| Donor Thank-You | Drafts thank-yous and receipt wording within 48 hours of a gift. | Planned |
| Board Admin | Prepares agendas, board packets, minutes and action lists. | Planned |
| Procedure Writer | Writes step-by-step procedures and handoffs by interviewing staff. | Planned |
| Impact Tracker | Picks a few outcome measures and writes a monthly impact summary. | Planned |

## Getting the code
This repository is private; ask the owner for access.

```
git clone https://github.com/him-agni/ai_automation_studio.git
```

Then open the project's folder and follow its README. Windows volunteers need Git for Windows, Node.js and Claude Code; each project's README lists exactly what it needs.

## Rules for every project
- Never commit an organization's data, screenshots or audit folders. Each project's `.gitignore` keeps its working folders out.
- Use fake details only when testing anything on a live site.
