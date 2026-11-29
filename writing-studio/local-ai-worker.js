import { pipeline, TextStreamer } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

let generator = null;
let busy = false;
let runtime = "CPU / WASM";

self.onmessage = async (event) => {
 const { id, type, messages, options } = event.data || {};

 if (type === "load") {
  try {
   self.postMessage({ id, type: "progress", status: "Preparing the local CPU model…" });
   const progress_callback = (info) => {
    if (info?.status === "progress" && Number.isFinite(info.progress)) {
     self.postMessage({ id, type: "progress", status: "Downloading model files", progress: Math.max(0, Math.min(100, Math.round(info.progress))) });
    } else if (info?.status === "initiate") {
     self.postMessage({ id, type: "progress", status: "Preparing " + (info.file || "a model file") });
    }
   };
   let useWebGpu = false;
   try {
    if (self.navigator?.gpu) {
     const adapter = await self.navigator.gpu.requestAdapter();
     useWebGpu = !!adapter;
    }
   } catch (gpuError) {
    useWebGpu = false;
   }
   if (useWebGpu) {
    try {
     self.postMessage({ id, type: "progress", status: "Compatible graphics acceleration found. Preparing the GPU model…" });
     generator = await pipeline("text-generation", "onnx-community/Qwen2.5-0.5B-Instruct", {
      dtype: "q4", device: "webgpu", progress_callback
     });
     runtime = "WEBGPU · BACKGROUND";
    } catch (gpuError) {
     self.postMessage({ id, type: "progress", status: "Graphics acceleration is unavailable here. Switching to the compatible CPU model…" });
     generator = null;
    }
   }
   if (!generator) {
    generator = await pipeline("text-generation", "onnx-community/Qwen2.5-0.5B-Instruct", {
     dtype: "q4", device: "wasm", progress_callback
    });
    runtime = "CPU / WASM · BACKGROUND";
   }
   self.postMessage({ id, type: "ready", runtime });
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
  let textUpdates = 0;
  const startedAt = Date.now();
  try {
   self.postMessage({ id, type: "generation-start" });
   const streamer = new TextStreamer(generator.tokenizer, {
    skip_prompt: true,
    skip_special_tokens: true,
    callback_function: () => {
     textUpdates += 1;
     if (textUpdates === 1 || textUpdates % 8 === 0) {
      self.postMessage({
       id,
       type: "generation-progress",
       updates: textUpdates,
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
    updates: textUpdates,
    elapsedSeconds: Math.round((Date.now() - startedAt) / 1000)
   });
  } catch (error) {
   self.postMessage({ id, type: "error", message: error?.message || String(error) });
  } finally {
   busy = false;
  }
 }
};
