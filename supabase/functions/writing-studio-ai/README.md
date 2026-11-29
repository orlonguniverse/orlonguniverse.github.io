# Writing Studio · Stage 8I.7 — Free local editorial model

The Writing Studio no longer calls the `writing-studio-ai` Supabase Edge Function. The optional 8I.7 editor uses Transformers.js and the open-weight `onnx-community/Qwen2.5-0.5B-Instruct` model directly in the user's browser.

## Cost and privacy

- No OpenAI API key is required.
- No paid AI API, hosted inference endpoint, API credits, or Supabase AI function is used.
- Model files are downloaded from the public Hugging Face model repository and cached by the browser. The selected quantized model file is roughly 483 MB for q4f16 or 786 MB for q4, before small tokenizer/runtime files.
- Text generation runs on the user's device using WebGPU when available, with a WASM/CPU fallback.
- Manuscript passages supplied to the local editor are not sent to Hugging Face, OpenAI, or a model inference server. The browser does need internet access to download the library and model files on first use.
- Browser cache deletion may require the model to be downloaded again.
- The compact model is less capable than large hosted models and may make mistakes. Users must review every suggestion.
- Existing Supabase storage for Writing Studio projects and documents is unchanged.

## Setup

No Supabase Edge Function deployment, API secret, SQL migration, or billing setup is needed for 8I.7.

The `writing-studio-ai` Edge Function has been retired. Do not set `OPENAI_API_KEY`, `WRITING_STUDIO_AI_MODEL`, or `WRITING_STUDIO_AI_BASE_URL` for this feature.

## Model

- Runtime: Transformers.js 3.8.1
- Model: `onnx-community/Qwen2.5-0.5B-Instruct`
- Quantization: 4-bit (`q4`)
- Execution: WebGPU where supported; WASM/CPU fallback

Model and runtime documentation:
- https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct
- https://huggingface.co/docs/transformers.js
