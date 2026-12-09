// WebGPU checks for the on-device model (Gemma 3 1B, 4-bit), done before anything is downloaded or loaded.
// The model is ~860 MB of weights. Its largest single weight (the 262,144-word embedding, 4-bit) is ~151 MB,
// so one GPU storage buffer must hold at least that. Chrome's default limits are 128 MiB per storage binding.

export type GpuReason = 'ok' | 'no-webgpu' | 'no-adapter' | 'limits' | 'device'
export interface GpuInfo {
  ok: boolean
  reason: GpuReason
  webview: boolean // inside an Android app's WebView (the offline APK), not the Chrome browser
  vendor: string
  architecture: string
  mali: boolean
  shaderF16: boolean
  subgroups: boolean
  subgroupSize: number
  maxBufferMB: number
  maxStorageBindingMB: number
  deviceMemoryGB: number
  detail: string
}

// Largest weight in model_q4 is 150,994,944 B (embedding, 4-bit), so a device needs at least 160 MiB per storage binding.
// Ask for more (up to 1 GiB / 2 GiB) when the adapter offers it: logits are vocab 262,144 x sequence, and KV caches grow.

type AnyGpu = { requestAdapter(o?: unknown): Promise<AnyAdapter | null> }
type AnyAdapter = {
  features: Set<string>
  limits: Record<string, number>
  info?: { vendor?: string; architecture?: string; description?: string }
  requestAdapterInfo?: () => Promise<{ vendor?: string; architecture?: string }>
  requestDevice(d?: unknown): Promise<AnyDevice>
}
type AnyDevice = { lost: Promise<{ reason?: string; message?: string }>; destroy(): void }

export const isWebView = () => /;\s*wv\)/.test(navigator.userAgent) || location.host === '127.0.0.1:8774' || location.hostname === 'appassets.androidplatform.net'
const MB = (n: number) => Math.round((n || 0) / 1048576)

/** Check WebGPU and create a device with the limits the model needs. The device is handed to ONNX Runtime when possible. */
export async function probeGpu(makeDevice = false): Promise<GpuInfo> {
  const info: GpuInfo = {
    ok: false, reason: 'no-webgpu', webview: isWebView(), vendor: '', architecture: '', mali: false,
    shaderF16: false, subgroups: false, subgroupSize: 0, maxBufferMB: 0, maxStorageBindingMB: 0,
    deviceMemoryGB: (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 0, detail: '',
  }
  const gpu = (navigator as unknown as { gpu?: AnyGpu }).gpu
  if (!gpu) return info
  let adapter: AnyAdapter | null = null
  try { adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' }) } catch (e) { info.detail = String(e) }
  if (!adapter) { info.reason = 'no-adapter'; return info }
  try {
    const ai = adapter.info ?? (adapter.requestAdapterInfo ? await adapter.requestAdapterInfo() : undefined)
    info.vendor = ai?.vendor ?? ''
    info.architecture = ai?.architecture ?? ''
  } catch { /* adapter info is optional */ }
  info.mali = /arm/i.test(info.vendor) || /mali/i.test(info.architecture)
  info.shaderF16 = adapter.features.has('shader-f16')
  info.subgroups = adapter.features.has('subgroups')
  info.subgroupSize = (adapter.info as unknown as { subgroupMinSize?: number } | undefined)?.subgroupMinSize ?? 0
  const L = adapter.limits
  info.maxBufferMB = MB(L.maxBufferSize)
  info.maxStorageBindingMB = MB(L.maxStorageBufferBindingSize)
  if ((L.maxStorageBufferBindingSize ?? 0) < 160 * 1024 * 1024 || (L.maxBufferSize ?? 0) < 160 * 1024 * 1024) {
    info.reason = 'limits'; return info
  }
  if (!makeDevice) { info.ok = true; info.reason = 'ok'; return info }
  // Ask for the limits we need (capped by what the adapter offers) and only the optional features it has,
  // so a missing shader-f16 never makes device creation fail. Gemma q4 computes in f32, so f16 is not needed.
  const requiredLimits: Record<string, number> = {
    maxStorageBufferBindingSize: Math.min(L.maxStorageBufferBindingSize, 1024 * 1024 * 1024),
    maxBufferSize: Math.min(L.maxBufferSize, 2 * 1024 * 1024 * 1024),
  }
  const requiredFeatures = ['shader-f16', 'subgroups'].filter((f) => adapter!.features.has(f))
  try {
    const device = await adapter.requestDevice({ requiredLimits, requiredFeatures })
    const ortEnv = (globalThis as unknown as { __ortWebgpuEnv?: { device?: unknown } }).__ortWebgpuEnv
    if (ortEnv) ortEnv.device = device
    else pendingDevice = device
    device.lost.then((l) => { deviceLost = `${l.reason ?? ''} ${l.message ?? ''}`.trim() || 'lost' })
    info.ok = true; info.reason = 'ok'
  } catch (e) { info.reason = 'device'; info.detail = String((e as Error)?.message ?? e) }
  return info
}

let pendingDevice: AnyDevice | null = null
let deviceLost = ''
export const lostReason = () => deviceLost
/** Give ONNX Runtime the device we created (called from the worker after transformers.js is imported). */
export function bindOrtDevice(ortEnv: { webgpu?: { device?: unknown } } | undefined) {
  if (!ortEnv?.webgpu) return
  ;(globalThis as unknown as { __ortWebgpuEnv?: unknown }).__ortWebgpuEnv = ortEnv.webgpu
  if (pendingDevice) { ortEnv.webgpu.device = pendingDevice; pendingDevice = null }
}
