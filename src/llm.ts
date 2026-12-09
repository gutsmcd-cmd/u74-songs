// Shared "brain" for Universe 74 apps: Gemma 3 1B instruct (4-bit) running in the browser on WebGPU
// (transformers.js), downloaded once and cached. Optional: a user's own free Gemini key, off by default.
import { probeGpu, type GpuInfo } from './gpu'
import { garbageReason, selfTestOk, SELFTEST_MESSAGES } from './quality'

export type Msg = { role: 'system' | 'user' | 'assistant'; content: string }
export type Engine = 'small' | 'better' | 'gemini'

// Gemma 3 1B instruct, 4-bit (the old Qwen2.5-0.5B 8-bit files produced garbage and could not write Japanese).
// WebGPU only: this export uses GatherBlockQuantized for its embeddings, which the CPU (WASM) runtime lacks.
export const MODELS = {
  small: { id: 'onnx-community/gemma-3-1b-it-ONNX', gpuDtype: 'q4', cpuDtype: 'q4', gpuMB: 880, cpuMB: 880 },
  better: { id: 'onnx-community/gemma-3-1b-it-ONNX', gpuDtype: 'q4', cpuDtype: 'q4', gpuMB: 880, cpuMB: 880 },
} as const

export const isMock = new URLSearchParams(location.search).has('mock')

export type GpuFail = 'no-webgpu' | 'no-adapter' | 'limits' | 'device'
export class GpuError extends Error { constructor(public reason: GpuFail, public gpu?: GpuInfo) { super('gpu:' + reason) } }
export class StalledError extends Error { constructor() { super('stalled') } }
export class BadOutputError extends Error { constructor(public reason: string, public sample: string) { super('bad-output:' + reason) } }

let worker: Worker | null = null
let seq = 0
type Wait = { onToken?: (t: string, n: number) => void; resolve: (s: string) => void; reject: (e: Error) => void }
const waits = new Map<number, Wait>()
let loadP: Promise<void> | null = null
let gpuP: Promise<GpuInfo> | null = null

function killWorker() {
  worker?.terminate(); worker = null; loadP = null; gpuP = null; selfTestP = null
  for (const w of waits.values()) w.reject(new StalledError())
  waits.clear()
}

function getWorker(): Worker {
  if (worker) return worker
  worker = new Worker(new URL('./llm.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (e) => {
    const d = e.data
    const w = d.id != null ? waits.get(d.id) : undefined
    if (d.type === 'token') w?.onToken?.(d.text, d.tokens ?? 0)
    else if (d.type === 'done') { waits.delete(d.id); d.lost ? w?.reject(new Error('gpu-lost: ' + d.lost)) : w?.resolve(d.text) }
    else if (d.type === 'error' && w) { waits.delete(d.id); w.reject(new Error(d.lost ? 'gpu-lost: ' + d.lost : d.message)) }
  }
  worker.onerror = (e) => { for (const w of waits.values()) w.reject(new Error(e.message || 'worker error')); waits.clear() }
  return worker
}

/** Check WebGPU in the worker (same place the model runs), create a device with the limits it needs. */
export function checkGpu(): Promise<GpuInfo> {
  if (gpuP) return gpuP
  gpuP = new Promise<GpuInfo>((resolve) => {
    const w = getWorker()
    let done = false
    const finish = (g: GpuInfo) => { if (!done) { done = true; resolve(g) } }
    const h = (e: MessageEvent) => { if (e.data.type === 'gpu') { w.removeEventListener('message', h); finish(e.data.gpu) } }
    w.addEventListener('message', h)
    w.onerror = () => { void probeGpu(false).then(finish) }
    w.postMessage({ type: 'probe' })
  })
  return gpuP
}

export async function hasWebGPU(): Promise<boolean> { return (await checkGpu()).ok }

export interface LoadInfo { device: 'webgpu' | 'mock' | 'cloud'; sizeMB: number }

export async function loadModel(engine: Engine, onProgress: (frac: number, loadedMB: number, totalMB: number) => void): Promise<LoadInfo> {
  if (isMock) { onProgress(1, 1, 1); return { device: 'mock', sizeMB: 0 } }
  if (engine === 'gemini') return { device: 'cloud', sizeMB: 0 }
  const gpu = await checkGpu()
  if (!gpu.ok) throw new GpuError(gpu.reason as GpuFail, gpu)
  const spec = MODELS[engine]
  if (loadP) { await loadP; return { device: 'webgpu', sizeMB: spec.gpuMB } }
  const w = getWorker()
  loadP = new Promise<void>((resolve, reject) => {
    const h = (e: MessageEvent) => {
      const d = e.data
      if (d.type === 'progress' && d.total) onProgress(d.loaded / d.total, d.loaded / 1e6, d.total / 1e6)
      else if (d.type === 'ready') { w.removeEventListener('message', h); resolve() }
      else if (d.type === 'error' && d.id == null) { w.removeEventListener('message', h); loadP = null; reject(new Error(d.message)) }
    }
    w.addEventListener('message', h)
    w.postMessage({ type: 'load', model: spec.id, device: 'webgpu', dtype: spec.gpuDtype })
  })
  await loadP
  return { device: 'webgpu', sizeMB: spec.gpuMB }
}

export const GEMINI_KEY = 'u74-gemini-key'

async function gemini(messages: Msg[], maxNewTokens: number): Promise<string> {
  const key = localStorage.getItem(GEMINI_KEY) || ''
  if (!key) throw new Error('No Gemini key saved')
  const sys = messages.filter(m => m.role === 'system').map(m => m.content).join('\n')
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: sys ? { parts: [{ text: sys }] } : undefined,
      contents: messages.filter(m => m.role !== 'system').map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: Math.max(maxNewTokens * 4, 2048), temperature: 0.4 },
    }),
  })
  if (!res.ok) throw new Error(`Gemini: ${res.status} ${(await res.text()).slice(0, 200)}`)
  const j = await res.json()
  return (j.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('')
}

function mock(messages: Msg[]): string {
  const u = messages[messages.length - 1].content
  if ((window as unknown as { __mockReply?: (u: string) => string }).__mockReply) return (window as unknown as { __mockReply: (u: string) => string }).__mockReply(u)
  const words = u.replace(/\s+/g, ' ').split(' ').filter(w => w.length > 3).slice(-12)
  return `MOCK: ${words.join(' ')}`
}

// Stall watchdog: on Pixel 6 (Mali) a known ONNX Runtime WebGPU bug can hang the GPU for minutes.
// If the model produces nothing for this long (first token after loading can be slow: shader compiling), stop and say so.
const FIRST_TOKEN_MS = 120_000
const NEXT_TOKEN_MS = 90_000

function rawGenerate(messages: Msg[], maxNewTokens: number, onToken?: (t: string, n: number) => void): Promise<string> {
  const id = ++seq
  return new Promise((resolve, reject) => {
    let timer = 0
    const arm = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(() => { waits.delete(id); killWorker(); reject(new StalledError()) }, ms) }
    arm(FIRST_TOKEN_MS)
    waits.set(id, {
      onToken: (t, n) => { arm(NEXT_TOKEN_MS); onToken?.(t, n) },
      resolve: (s) => { clearTimeout(timer); resolve(s) },
      reject: (e) => { clearTimeout(timer); reject(e) },
    })
    getWorker().postMessage({ type: 'generate', id, messages, maxNewTokens })
  })
}

let selfTestP: Promise<void> | null = null
/** Quick self-test once per model load: copy a short sentence. Garbage or wrong output means this GPU gives bad results. */
export function selfTest(onTick?: (s: number) => void): Promise<void> {
  if (selfTestP) return selfTestP
  const t0 = performance.now()
  const tick = onTick ? window.setInterval(() => onTick(Math.round((performance.now() - t0) / 1000)), 1000) : 0
  selfTestP = rawGenerate(SELFTEST_MESSAGES, 16).then((out) => {
    if (!selfTestOk(out)) throw new BadOutputError(garbageReason(out) ?? 'wrong-answer', out.slice(0, 80))
  }).catch((e) => { selfTestP = null; throw e }).finally(() => clearInterval(tick))
  return selfTestP
}

export async function generate(engine: Engine, messages: Msg[], maxNewTokens: number, onToken?: (t: string, n: number) => void): Promise<string> {
  if (isMock) { const s = mock(messages); onToken?.(s, 1); await new Promise(r => setTimeout(r, 30)); return s }
  if (engine === 'gemini') { const s = await gemini(messages, maxNewTokens); onToken?.(s, 0); return s }
  const out = await rawGenerate(messages, maxNewTokens, onToken)
  const bad = garbageReason(out)
  if (bad) throw new BadOutputError(bad, out.slice(0, 80))
  return out
}
