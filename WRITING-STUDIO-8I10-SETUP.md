# Writing Studio · 8I.10 Advanced Manuscript Tools

## Database setup
1. Open the [Supabase SQL Editor](https://supabase.com/dashboard/project/kqfwtzrfqsfampqfzoal/sql/new).
2. Open [stage-8i10-advanced-manuscript-tools.sql](https://github.com/orlonguniverse/orlonguniverse.github.io/blob/main/supabase/stage-8i10-advanced-manuscript-tools.sql).
3. Copy the complete SQL file, paste it into Supabase SQL Editor and click **Run**.
4. Refresh the Writing Studio with **Ctrl + Shift + R**.

## Features
- Project-wide manuscript search with document-type and case-sensitivity filters; open a match at its position.
- Shared project reference library for characters, locations and terminology, with aliases and canon notes.
- Custom document groups for parts, acts, sections, appendices and custom structures. Groups do not alter chapter numbering.
- Live statistics: total words, document and chapter counts, average length, estimated reading time and longest document.
- Bulk import of multiple TXT, Markdown and DOCX files as separate new documents. Existing work is never overwritten.
- Full project backup ZIP containing project metadata, every document in HTML and TXT, saved version records, global references, document groups and research records.
- Compare a saved version against the current draft from Version History; restore remains available.
- Existing individual and project exports remain available (DOCX, Markdown, print/PDF, HTML and Scrivener-compatible RTF).

## Privacy and permissions
New reference and grouping tables use project-role row-level security. Owners and Editors can manage records; Reviewers can read. Document-only invitations do not receive project-wide access. Search and statistics run in the browser over documents the signed-in account can already read. No manuscript text is sent to an external service by these tools.

## Notes
Search uses saved documents currently loaded for the project. Save the current draft before searching to include newest changes. Reference matching never rewrites manuscript text automatically. Groups are organisational metadata only. Version comparison is line-level, not a full Word-style redline. Bulk import creates new documents and never replaces existing ones. The full backup is a preservation/export archive, not a one-click restore/import package. Inspect exports before publication or submission.
