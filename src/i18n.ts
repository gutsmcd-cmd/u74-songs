export type Lang = 'en' | 'ja'
export const STR = {
  en: {
    title: 'Study Songs', sub: 'Universe 74 · if you can sing it, you can remember it',
    notes: 'Topic or notes', ph: 'e.g. The planets in order: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune', fromSum: 'Use my latest Summarizer summary',
    style: 'Style', rap: 'Rap', pop: 'Pop', nursery: 'Nursery rhyme', chant: 'Chant', outLang: 'Lyrics in', engine: 'Brain',
    small: 'On this device (Gemma 3 1B, 880 MB download, once)', better: 'On this device', noGpu: 'On-device lyrics need a phone or computer with WebGPU (recent Chrome on Android 12+ or desktop). This browser does not have it, so nothing was downloaded. Choose “Your own Gemini key” instead.', dlFail: 'The AI download stopped. Tap Download to continue where it left off.', gemini: 'Your own Gemini key (cloud)',
    noGpuApk: 'This Android app cannot use the graphics chip (WebGPU) here, so the on-device AI cannot run, even though the model is built into the app. Open Study Songs in the Chrome browser, or choose “Your own Gemini key” (needs internet).', gpuLimits: 'This device’s graphics chip (WebGPU) cannot hold the AI model’s largest piece (it needs 160 MB per GPU buffer). Nothing was downloaded or loaded. Choose “Your own Gemini key” instead.', gpuDevice: 'The graphics chip (WebGPU) refused to start for the AI model. Nothing was downloaded. Choose “Your own Gemini key” instead.', gpuInfo: '(GPU: {vendor} {arch}; 16-bit shaders: {f16}; largest GPU buffer: {buf} MB, per binding: {bind} MB)', selfTest: 'Quick check of the on-device AI…', stalled: 'The on-device AI stopped responding. On some phones (for example Pixel 6 with a Mali graphics chip) a known bug in the AI runtime can freeze the graphics chip for minutes. Close other apps, reload this page and try once more; if it happens again, choose “Your own Gemini key”.', badOutput: 'The on-device AI gave garbled output on this device (“{sample}”). This can happen with some phone graphics drivers. Choose “Your own Gemini key” for good lyrics.', gpuLost: 'The graphics chip (WebGPU) was reset while the AI was working, often because the phone ran out of memory or got hot. Close other apps, let the phone cool, and try again, or choose “Your own Gemini key”.', noMemory: 'Not enough memory to load the on-device AI (about 880 MB). Close other apps and tabs and try again, or choose “Your own Gemini key”.', progressTok: '{n} tokens · {s} s · {r} tokens/s', progressChr: '{n} characters · {s} s', 
    write: 'Write the song', play: '▶ Play', stopP: '■ Stop', voice: 'Robot voice chants the lyrics on the beat', melody: 'Melody follows the words',
    copy: 'Copy lyrics', save: 'Save lyrics .txt', wav: 'Save music .wav', suno: 'Copy prompt & open Suno', copied: 'Copied',
    edit: 'You can edit the lyrics, then press Play.', loading: 'Downloading the AI model (only the first time)…', writing: 'Writing lyrics…',
    done: 'Written in {s}s.', needNotes: 'Type a topic or some notes first.', needKey: 'Save a Gemini key in the Summarizer first, or pick another brain.',
    gpu: 'Running on your graphics chip (WebGPU).', cpu: 'No WebGPU here, so it runs on the processor. Expect a minute or more.',
    honest: 'Honest note: this app writes the lyrics and plays a simple beat with a melody line, with the words lit up karaoke-style. It does not make real sung vocals; the robot voice can chant the words, but it is a reading voice, not a singer. For a fully sung version, the Suno button copies a ready prompt so you can paste it there (Suno is a separate site with its own account and limits). The AI runs in your browser; your notes are not uploaded.',
    portal: '← Universe 74 App House', sumLink: 'Summarize a book first in the Summarizer →',
  },
  ja: {
    title: '歌で覚える', sub: 'ユニバース74・歌えれば、覚えられる',
    notes: 'テーマやノート', ph: '例：太陽系の惑星の順番　水星・金星・地球・火星・木星・土星・天王星・海王星', fromSum: 'まとめ屋の最新の要約を使う',
    style: 'スタイル', rap: 'ラップ', pop: 'ポップ', nursery: '童謡', chant: '掛け声', outLang: '歌詞の言語', engine: 'AI',
    small: 'この端末で（Gemma 3 1B・880 MB・初回のみ）', better: 'この端末で', noGpu: 'この端末でのAI作詞には WebGPU（Android 12以降の最新Chrome、またはパソコン）が必要です。このブラウザは対応していないため、ダウンロードはしていません。「自分のGeminiキー」を選んでください。', dlFail: 'AIのダウンロードが止まりました。「ダウンロード」を押すと続きから再開します。', gemini: '自分のGeminiキー（クラウド）',
    noGpuApk: 'このAndroidアプリでは、ここではグラフィックチップ（WebGPU）が使えないため、AIが内蔵されていても端末内のAIは動きません。Chromeブラウザで「歌で覚える」を開くか、「自分のGeminiキー」（ネット接続が必要）を選んでください。', gpuLimits: 'この端末のグラフィックチップ（WebGPU）は、AIモデルの一番大きな部分を置けません（GPUバッファ1つあたり160 MB必要）。ダウンロードも読み込みもしていません。「自分のGeminiキー」を選んでください。', gpuDevice: 'グラフィックチップ（WebGPU）がAIモデル用に起動できませんでした。ダウンロードはしていません。「自分のGeminiキー」を選んでください。', gpuInfo: '（GPU：{vendor} {arch}、16ビットシェーダー：{f16}、GPUバッファ最大：{buf} MB、1回の割り当て：{bind} MB）', selfTest: '端末内AIの動作チェック中…', stalled: '端末内AIが応答しなくなりました。一部のスマホ（MaliグラフィックチップのPixel 6など）では、AI実行環境の既知の不具合でグラフィックチップが数分間固まることがあります。他のアプリを閉じてページを再読み込みし、もう一度だけ試してください。また起きる場合は「自分のGeminiキー」を選んでください。', badOutput: 'この端末では端末内AIが文字化けした出力を出しました（「{sample}」）。一部のスマホのグラフィックドライバーで起きることがあります。良い歌詞にするには「自分のGeminiキー」を選んでください。', gpuLost: 'AIの処理中にグラフィックチップ（WebGPU）がリセットされました。メモリ不足や発熱が原因のことが多いです。他のアプリを閉じて冷ましてから再試行するか、「自分のGeminiキー」を選んでください。', noMemory: '端末内AI（約880 MB）を読み込むメモリが足りません。他のアプリやタブを閉じて再試行するか、「自分のGeminiキー」を選んでください。', progressTok: '{n}トークン · {s}秒 · 毎秒{r}トークン', progressChr: '{n}文字 · {s}秒', 
    write: '歌詞を作る', play: '▶ 再生', stopP: '■ 停止', voice: 'ロボット音声がビートに合わせて歌詞を読む', melody: '言葉に合わせてメロディを鳴らす',
    copy: '歌詞をコピー', save: '歌詞を.txtで保存', wav: '音楽を.wavで保存', suno: 'プロンプトをコピーしてSunoを開く', copied: 'コピーしました',
    edit: '歌詞は書き換えられます。直したら再生してください。', loading: 'AIモデルをダウンロード中（初回のみ）…', writing: '歌詞を書いています…',
    done: '{s}秒で完成。', needNotes: '先にテーマかノートを入力してください。', needKey: '先にまとめ屋でGeminiキーを保存するか、別のAIを選んでください。',
    gpu: 'グラフィックチップ（WebGPU）で動いています。', cpu: 'この端末はWebGPUに非対応なので、CPUで動きます。1分以上かかります。',
    honest: '正直なお知らせ：このアプリは歌詞を作り、シンプルなビートとメロディを鳴らしながら、カラオケのように歌詞を光らせます。本物の歌声は作れません。ロボット音声で歌詞を読み上げることはできますが、歌手ではなく読み上げの声です。ちゃんと歌った版がほしいときは、Sunoボタンでプロンプトをコピーして貼りつけてください（Sunoは別のサイトで、アカウントや利用回数の制限があります）。AIはブラウザの中で動くので、ノートがアップロードされることはありません。',
    portal: '← ユニバース74 アプリの家', sumLink: '本の要約はまとめ屋で →',
  },
} as const
export type Key = keyof typeof STR.en
export function fmt(s: string, v: Record<string, string | number>) { return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? '')) }
