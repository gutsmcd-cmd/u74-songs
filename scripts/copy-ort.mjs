// Copies the ONNX Runtime WebAssembly files next to the app (public/ort/) so the AI runtime is
// served from this site and cached for offline use, never fetched from a CDN at run time.
import { readdirSync, copyFileSync, mkdirSync } from 'node:fs'
const src = 'node_modules/onnxruntime-web/dist/'
const want = (process.env.ORT_FILES || 'jsep,asyncify').split(',')
mkdirSync('public/ort', { recursive: true })
for (const f of readdirSync(src)) {
  const m = f.match(/^ort-wasm-simd-threaded\.?([a-z]*)\.(mjs|wasm)$/)
  if (m && want.includes(m[1] || 'plain')) { copyFileSync(src + f, 'public/ort/' + f); console.log('ort:', f) }
}
