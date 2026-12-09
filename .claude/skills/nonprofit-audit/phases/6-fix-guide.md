# Phase 6: Fix guide

Run [../references/fix-guide-prompt.md](../references/fix-guide-prompt.md) as your instructions.

1. **Selected findings:** the IDs the user named, at most 3. If none were named, suggest up to 3 from the report's Top fixes and ask.
2. **Site profile:** ask the person who will make the change to fill the prompt's `<site_profile>` block:
   - platform;
   - editor;
   - access role;
   - experience;
   - backups;
   - who approves.

   Platform clues from `audit-state.md` are unverified hints, not answers.
3. **Official sources:** use WebSearch and WebFetch on official help pages only (the platform's, the theme's or plugin maker's, the outside service's). Open and read each page you cite; a search result alone is not a source. Record title, URL, date checked and the page's update date.
4. Write the guide to `fix-guide.md` in the audit folder.
5. Work through [../references/qa.md](../references/qa.md), "Fix guide", and fix every failure.

**Done when** `fix-guide.md` exists, every selected ID has steps, safe checks or a clear reason for stopping, and every Fix guide QA item passes.
