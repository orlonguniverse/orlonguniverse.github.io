# Writing Studio — Stage 8I.9: Research & Academic Writing

This stage adds a private, project-level research desk to the Writing Studio.

## 1. Apply the database migration

The website code and Supabase database are deployed separately. Run this migration once:

1. Open the [Orlong Supabase SQL Editor](https://supabase.com/dashboard/project/kqfwtzrfqsfampqfzoal/sql/new).
2. Open [stage-8i9-research-academic-writing.sql](https://github.com/orlonguniverse/orlonguniverse.github.io/blob/main/supabase/stage-8i9-research-academic-writing.sql).
3. Copy the entire SQL file into a new SQL Editor query.
4. Select **Run** and wait for the success result.

The migration is additive. It creates research source, note, claim and claim/source-link tables. It does not modify or delete existing projects, documents, versions, invitations or collaboration records.

## 2. Open the Research Desk

1. Refresh the [Writing Studio](https://orlonguniverse.github.io/writing-studio/) after the site deployment is available.
2. Open a project.
3. Expand **RESEARCH & REFERENCES**.

The research desk is scoped to that project. Project-level collaborators with access can read its research material. Project owners and Editors can add, update evidence status and remove research records. Reviewers can read but cannot change the research library. A document-only invitation does not grant access to project-wide research.

## 3. Add and cite sources

The source library supports books, journal articles, websites, reports, theses/dissertations, book chapters and other sources.

Enter the source metadata you have verified: author(s), year, title, publication/container, publisher, volume, issue, pages, DOI, URL, access date and an optional description. Authors can be entered as semicolon-separated names, for example `Smith, J.; Jones, A.`.

Choose APA 7th, MLA 9th or Chicago 17th author-date from **CITATION STYLE**. The Studio displays a formatted reference and can insert an in-text citation at the current cursor position in an open editable document. Use **COPY FORMATTED BIBLIOGRAPHY** to copy the project's reference list.

The formatter uses the metadata entered and is intentionally conservative. It does not retrieve, verify or invent source details. Check the required style guide and the original publication before submitting academic work. In particular, verify author formatting, capitalization, italics, punctuation, DOI/URL and page locators.

## 4. Research notes and evidence

Save direct quotations, paraphrases, summaries and your own observations against a source. Record a page or section locator so you can return to the original material. Keep direct quotations exact and clearly distinguished from your own paraphrase or interpretation.

## 5. Argument & Evidence Tracker

Record a claim and set its status to:
- **Needs evidence**
- **Partially supported**
- **Supported**
- **Counterevidence found**

A claim can be linked to a source in the library. This is a planning aid, not an automatic assessment of source quality or whether a claim is actually proven. Revisit the original source and assess relevance, method, limitations and conflicting evidence yourself.

## 6. Academic writing framework

In **PLAN & DEVELOP**, the **ACADEMIC ARGUMENT** prompt now provides a fuller structure covering the research question, thesis, abstract, introduction, literature review, conceptual framework, methodology, findings, discussion, limitations, conclusion and references.

The framework is a planning aid. It does not impose a universal structure: adapt it to the discipline, assignment instructions, research method and institution's requirements.

## Privacy and research integrity

- Research records are private to the project and protected by Supabase Row Level Security.
- The feature does not send manuscript or research notes to a paid AI service.
- It does not scrape websites, authenticate DOIs or fetch publications automatically.
- A formatted citation is not proof that a source exists or that the details are correct.
- Keep quotations, paraphrases and page references faithful to the source and follow your institution's academic-integrity rules.
