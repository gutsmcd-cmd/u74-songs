// Runs the language model off the main thread.
import { pipeline, TextStreamer, env, type TextGenerationPipeline } from '@huggingface/transformers'

import { ensure as ensureFiles, transformersCache, MODELS_BASE } from './modelstore'
import { probeGpu, bindOrtDevice, lostReason, type GpuInfo } from './gpu'

const post = (m: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(m)
let gpuInfo: GpuInfo | null = null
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
  | { type: 'probe' }
  | { type: 'generate'; id: number; messages: { role: string; content: string }[]; maxNewTokens: number }

self.onmessage = async (e: MessageEvent<Msg & { type: string }>) => {
  const m = e.data
  try {
    if (m.type === 'probe') {
      gpuInfo = await probeGpu(true)
      bindOrtDevice((env.backends.onnx as unknown as { webgpu?: { device?: unknown } }))
      post({ type: 'gpu', gpu: gpuInfo })
    } else if (m.type === 'load') {
      if (!gpuInfo) { gpuInfo = await probeGpu(true); bindOrtDevice((env.backends.onnx as unknown as { webgpu?: { device?: unknown } })) }
      if (!gpuInfo.ok) throw new Error('no-webgpu:' + gpuInfo.reason)
      const key = `${m.model}|${m.device}|${m.dtype}`
      if (gen && loadedKey === key) { self.postMessage({ type: 'ready' }); return }
      gen = null
      await ensureFiles((p) => post({ type: 'progress', loaded: p.got, total: p.total }))
      const make = (device: string) => (pipeline as unknown as (...a: unknown[]) => Promise<unknown>)('text-generation', m.model, { device, dtype: m.dtype })
      // WebGPU only: the CPU (WASM) build of ONNX Runtime has no GatherBlockQuantized kernel, which this
      // 4-bit Gemma uses for its word embeddings, so a CPU fallback would fail anyway (and is very slow).
      gen = (await make('webgpu')) as TextGenerationPipeline
      loadedKey = key
      post({ type: 'ready', device: 'webgpu' })
    } else if (m.type === 'generate') {
      if (!gen) throw new Error('model not loaded')
      let tokens = 0
      const streamer = new TextStreamer(gen.tokenizer, {
        skip_prompt: true,
        skip_special_tokens: true,
        callback_function: (t: string) => post({ type: 'token', id: m.id, text: t, tokens }),
        token_callback_function: (ids: bigint[]) => { tokens += ids.length },
      })
      const out = await gen(m.messages as never, {
        max_new_tokens: m.maxNewTokens,
        do_sample: false,
        repetition_penalty: 1.1,
        streamer,
      } as never)
      const msgs = (out as unknown as { generated_text: { content: string }[] }[])[0].generated_text
      post({ type: 'done', id: m.id, text: msgs[msgs.length - 1].content, tokens, lost: lostReason() })
    }
  } catch (err) {
    post({ type: 'error', id: (m as { id?: number }).id, message: String((err as Error)?.message ?? err), lost: lostReason() })
  }
}
