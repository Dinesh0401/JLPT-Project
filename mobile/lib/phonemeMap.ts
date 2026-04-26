export type Mouth = 'closed' | 'a' | 'i' | 'u' | 'e' | 'o' | 'n';

const VOWELS = new Set(['a', 'i', 'u', 'e', 'o']);

export function phonemeToMouth(phoneme: string): Mouth {
  if (!phoneme) return 'closed';
  const p = phoneme.toLowerCase();
  if (VOWELS.has(p)) return p as Mouth;
  if (p === 'n') return 'n';
  return 'closed';
}

export interface PhonemeFrame {
  phoneme: string;
  t_start_ms: number;
  t_end_ms: number;
}

export function mouthAt(frames: PhonemeFrame[], tMs: number): Mouth {
  for (const f of frames) {
    if (tMs >= f.t_start_ms && tMs < f.t_end_ms) {
      return phonemeToMouth(f.phoneme);
    }
  }
  return 'closed';
}
