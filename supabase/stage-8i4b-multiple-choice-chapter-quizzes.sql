-- Stage 8I.4b — four-option, multiple-correct chapter quiz format
-- Existing quiz JSON is retained. The editor transparently converts legacy question/answer records.
alter table public.writing_studio_documents
  alter column quiz_questions
  set default '[{"question":"","options":[{"text":"","correct":false},{"text":"","correct":false},{"text":"","correct":false},{"text":"","correct":false}]},{"question":"","options":[{"text":"","correct":false},{"text":"","correct":false},{"text":"","correct":false},{"text":"","correct":false}]},{"question":"","options":[{"text":"","correct":false},{"text":"","correct":false},{"text":"","correct":false},{"text":"","correct":false}]}]'::jsonb;
comment on column public.writing_studio_documents.quiz_questions is 'Three chapter quiz questions, each with four options and one or more correct options; protected by existing document RLS.';
