// Detects garbage output from the on-device model (driver bugs can return wrong numbers, NaN or repeated symbols).

export function garbageReason(text: string): string | null {
  const s = text.trim()
  if (!s) return 'empty'
  if (/nan/i.test(s.replace(/[a-z]{2,}nan|nan[a-z]{2,}/gi, '')) && /\bnan\b/i.test(s)) return 'nan'
  if (s.includes('\uFFFD')) return 'replacement-chars'
  if (/[\u0000-\u0008\u000e-\u001f]/.test(s)) return 'control-chars'
  const chars = [...s].filter((c) => !/\s/.test(c))
  const letters = chars.filter((c) => /[\p{L}\p{N}]/u.test(c)).length
  if (chars.length >= 8 && letters / chars.length < 0.5) return 'mostly-symbols'
  if (/(.)\1{7,}/su.test(s)) return 'repeated-character'
  if (/(.{2,12}?)\1{5,}/su.test(s)) return 'repeated-fragment'
  const words = s.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []
  if (words.length >= 12) {
    const uniq = new Set(words).size
    if (uniq / words.length < 0.2) return 'repeated-words'
  }
  return null
}

/** Self-test: the model is asked to copy a short sentence. It must contain the key words. */
export const SELFTEST_MESSAGES = [
  { role: 'system' as const, content: 'You repeat text exactly. Reply with nothing else.' },
  { role: 'user' as const, content: 'Repeat exactly: The sun is bright today.' },
]
export function selfTestOk(text: string): boolean {
  if (garbageReason(text)) return false
  const s = text.toLowerCase()
  return s.includes('sun') && s.includes('bright')
}
