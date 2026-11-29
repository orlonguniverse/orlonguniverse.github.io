# Writing Studio AI · Stage 8I.7

The Writing Studio browser code calls the Supabase Edge Function `writing-studio-ai`. Provider credentials are kept in Supabase secrets and are never placed in the website JavaScript.

## Deploy once

From the repository root, with the Supabase CLI installed and authenticated:

```bash
supabase login
supabase link --project-ref kqfwtzrfqsfampqfzoal
supabase functions deploy writing-studio-ai
```

## Configure the provider

Create an API key with your chosen provider. For the default OpenAI connection, add the key as a Supabase secret:

```bash
supabase secrets set OPENAI_API_KEY=YOUR_API_KEY
```

Optional settings:

```bash
supabase secrets set WRITING_STUDIO_AI_MODEL=gpt-4.1-mini
supabase secrets set WRITING_STUDIO_AI_BASE_URL=https://api.openai.com/v1
```

The endpoint setting supports providers that implement the OpenAI Chat Completions-compatible API. For a different hosted compatible provider, set its API token as `OPENAI_API_KEY`, its model name as `WRITING_STUDIO_AI_MODEL`, and its compatible API root as `WRITING_STUDIO_AI_BASE_URL`.

After changing secrets, redeploy the function:

```bash
supabase functions deploy writing-studio-ai
```

## Security and privacy

- The function verifies the signed-in user's Supabase session and calls the existing `has_writing_studio_access()` access check before processing a request.
- The provider key stays server-side in Supabase secrets; it is never sent to the browser.
- Manuscript text is sent to the configured AI provider only when the user presses **Generate AI Edits**. Local proofreading remains local.
- Review the provider's data-retention and privacy terms before sending unpublished manuscript material.
- Provider usage may incur separate API charges. A ChatGPT subscription does not include API usage.
- No SQL migration is required.

## Current limits

Each request accepts up to 18,000 characters and returns up to three complete replacement proposals. The current UI applies a chosen proposal to the exact text range used to generate it, and refuses to apply it if the manuscript has changed in the meantime. Readability is recalculated locally after applying an edit.
