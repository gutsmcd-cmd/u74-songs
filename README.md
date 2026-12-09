# 歌で覚える / Study Songs — Universe 74

**Offline AI: 880 MB one-time download / オフラインAI：初回のみ 880 MB ダウンロード**

Turn a topic or notes (or a summary from まとめ屋) into catchy memory lyrics — rap, pop, nursery rhyme or chant — then play them over a simple generated beat and melody (WebAudio) with karaoke-style lyrics. Optional robot-voice chant (speechSynthesis), lyrics/WAV export, and a "copy prompt & open Suno" button.

Honest note: it doesn't generate real sung vocals.

The AI runs in your browser (transformers.js, Google Gemma 3 1B instruct, 4-bit, 880 MB one-time download; needs WebGPU, e.g. recent Chrome on Android 12+ or a computer. Without WebGPU, nothing is downloaded and the optional Gemini key is offered). Optional Gemini key, off by default. Free, no ads, no login. Part of the [Universe 74 App House](https://gutsmcd-cmd.github.io/universe-74/).

Test without downloading a model: add `?mock` to the URL.

## Offline AI download / オフラインAIのダウンロード

Tap **Download offline AI** once (Wi-Fi recommended). The model files come from this same site, in small parts that are each checked (SHA-256). If the connection drops it retries by itself and continues where it left off, even after closing the app. When the card says **Ready**, the AI works with no internet, in the browser, the installed app (PWA) and the Android app alike.

「オフラインAIをダウンロード」を一度押すだけ（Wi-Fi推奨）。モデルはこのサイトから小分けで届き、1つずつ検査（SHA-256）します。途中で切れても自動で再試行し、アプリを閉じても続きから再開。「準備完了」と出たら、ブラウザ・ホーム画面アプリ・Androidアプリのどれでもネットなしで使えます。

## Graphics chip (WebGPU) checks — v1.2.0 / グラフィックチップの確認

Before anything is downloaded, the app checks WebGPU in the same worker that runs the model. It asks for a device with large GPU buffers (up to 1 GiB per storage binding, 2 GiB per buffer, capped by what the GPU offers) and only the optional features the GPU has, so a missing `shader-f16` cannot stop it: the shipped Gemma 3 1B q4 model computes in 32-bit floats. If WebGPU is missing, the GPU limits are too small (under 160 MB per storage binding; the model's largest weight is 151 MB), or the device cannot be created, the app says so and suggests the Gemini key. Inside the Android app (WebView) the message says the Android app cannot use WebGPU there and suggests Chrome.

After the model loads, a quick self-test asks it to repeat “The sun is bright today.” Garbled, empty, NaN-looking or wrong output, a stalled GPU (no token for 120 s at the start or 90 s between tokens), a lost GPU device or out-of-memory all show a plain message that suggests “Your own Gemini key”. While it writes, the status shows tokens, seconds and tokens per second, and the lyrics appear as they are written.

Known issue: a Dec 2026 report (ente-io/ente#14485) says ONNX Runtime 1.29+ WebGPU hangs the Mali GPU driver, and a Pixel 6 on Android 17 froze for 15+ minutes. This app uses ONNX Runtime Web 1.31. The stall guard stops waiting and explains, but it cannot unfreeze a hung GPU driver.

ダウンロードの前に、モデルを動かすのと同じワーカーでWebGPUを確認します。読み込み後に短い動作チェック（「The sun is bright today.」をくり返す）を行い、文字化け・停止・メモリ不足のときは「自分のGeminiキー」をすすめるメッセージを出します。書いている間はトークン数と秒数を表示します。
