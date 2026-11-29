-- Stage 8I.4 — private chapter quiz metadata
alter table public.writing_studio_documents add column if not exists quiz_questions jsonb not null default '[{"question":"","answer":""},{"question":"","answer":""},{"question":"","answer":""}]'::jsonb;
comment on column public.writing_studio_documents.quiz_questions is 'Three optional chapter comprehension questions and answers, protected by existing document RLS.';
