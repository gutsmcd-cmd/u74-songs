// Runs the language model off the main thread.
import { pipeline, TextStreamer, env, type TextGenerationPipeline } from '@huggingface/transformers'

import { ensure as ensureFiles, transformersCache, MODELS_BASE } from './modelstore'
// Everything comes from this site: model files from the verified model store, the runtime from ./ort/.
env.allowRemoteModels = false
env.allowLocalModels = true
env.localModelPath = MODELS_BASE
env.useBrowserCache = false
env.useCustomCache = true
env.customCache = transformersCache() as never
;(env.backends.onnx as { wasm: { wasmPaths: string; numThreads: number } }).wasm.wasmPaths = new URL('../ort/', self.location.href).href
;(env.backends.onnx as { wasm: { wasmPaths: string; numThreads: number } }).wasm.numThreads = 1

let gen: TextGenerationPipeline | null = null
let loadedKey = ''

type Msg =
  | { type: 'load'; model: string; device: 'webgpu' | 'wasm'; dtype: string }
  | { type: 'generate'; id: number; messages: { role: string; content: string }[]; maxNewTokens: number }

self.onmessage = async (e: MessageEvent<Msg>) => {
  const m = e.data
  try {
    if (m.type === 'load') {
      const key = `${m.model}|${m.device}|${m.dtype}`
      if (gen && loadedKey === key) { self.postMessage({ type: 'ready' }); return }
      gen = null
      await ensureFiles((p) => self.postMessage({ type: 'progress', loaded: p.got, total: p.total }))
      const make = (device: string) => (pipeline as unknown as (...a: unknown[]) => Promise<unknown>)('text-generation', m.model, { device, dtype: m.dtype })
      try { gen = (await make(m.device)) as TextGenerationPipeline } catch (e) {
        if (m.device === 'wasm') throw e
        gen = (await make('wasm')) as TextGenerationPipeline // WebGPU failed: fall back to the CPU
      }
      loadedKey = key
      self.postMessage({ type: 'ready' })
    } else if (m.type === 'generate') {
      if (!gen) throw new Error('model not loaded')
      const streamer = new TextStreamer(gen.tokenizer, {
        skip_prompt: true,
        skip_special_tokens: true,
        callback_function: (t: string) => self.postMessage({ type: 'token', id: m.id, text: t }),
      })
      const out = await gen(m.messages as never, {
        max_new_tokens: m.maxNewTokens,
        do_sample: false,
        repetition_penalty: 1.1,
        streamer,
      } as never)
      const msgs = (out as unknown as { generated_text: { content: string }[] }[])[0].generated_text
      self.postMessage({ type: 'done', id: m.id, text: msgs[msgs.length - 1].content })
    }
  } catch (err) {
    self.postMessage({ type: 'error', id: (m as { id?: number }).id, message: String((err as Error)?.message ?? err) })
  }
}
