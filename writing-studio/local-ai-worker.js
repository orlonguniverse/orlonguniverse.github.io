import { pipeline, TextStreamer } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

let generator = null;
let busy = false;

self.onmessage = async (event) => {
 const { id, type, messages, options } = event.data || {};

 if (type === "load") {
  try {
   self.postMessage({ id, type: "progress", status: "Preparing the local CPU model…" });
   generator = await pipeline("text-generation", "onnx-community/Qwen2.5-0.5B-Instruct", {
    dtype: "q4",
    progress_callback: (info) => {
     if (info?.status === "progress" && Number.isFinite(info.progress)) {
      self.postMessage({ id, type: "progress", status: "Downloading model files", progress: Math.max(0, Math.min(100, Math.round(info.progress))) });
     } else if (info?.status === "initiate") {
      self.postMessage({ id, type: "progress", status: "Preparing " + (info.file || "a model file") });
     }
    }
   });
   self.postMessage({ id, type: "ready" });
  } catch (error) {
   self.postMessage({ id, type: "error", message: error?.message || String(error) });
  }
  return;
 }

 if (type === "generate") {
  if (!generator) {
   self.postMessage({ id, type: "error", message: "The local model is not loaded. Reload it and try again." });
   return;
  }
  if (busy) {
   self.postMessage({ id, type: "error", message: "The local editor is already processing a request. Please wait for it to finish." });
   return;
  }

  busy = true;
  let tokenCount = 0;
  const startedAt = Date.now();
  try {
   self.postMessage({ id, type: "generation-start" });
   const streamer = new TextStreamer(generator.tokenizer, {
    skip_prompt: true,
    skip_special_tokens: true,
    callback_function: () => {
     tokenCount += 1;
     if (tokenCount === 1 || tokenCount % 8 === 0) {
      self.postMessage({
       id,
       type: "generation-progress",
       tokens: tokenCount,
       elapsedSeconds: Math.round((Date.now() - startedAt) / 1000)
      });
     }
    }
   });
   const result = await generator(messages, { ...(options || {}), streamer });
   self.postMessage({
    id,
    type: "result",
    result,
    tokens: tokenCount,
    elapsedSeconds: Math.round((Date.now() - startedAt) / 1000)
   });
  } catch (error) {
   self.postMessage({ id, type: "error", message: error?.message || String(error) });
  } finally {
   busy = false;
  }
 }
};
