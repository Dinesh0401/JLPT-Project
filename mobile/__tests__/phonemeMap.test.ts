import { phonemeToMouth, mouthAt } from '../lib/phonemeMap';

describe('phonemeToMouth', () => {
  it('maps Japanese vowels to mouth shapes', () => {
    expect(phonemeToMouth('a')).toBe('a');
    expect(phonemeToMouth('i')).toBe('i');
    expect(phonemeToMouth('u')).toBe('u');
    expect(phonemeToMouth('e')).toBe('e');
    expect(phonemeToMouth('o')).toBe('o');
  });

  it('maps N to its own shape (case insensitive)', () => {
    expect(phonemeToMouth('N')).toBe('n');
    expect(phonemeToMouth('n')).toBe('n');
  });

  it('maps consonants to closed', () => {
    expect(phonemeToMouth('k')).toBe('closed');
    expect(phonemeToMouth('s')).toBe('closed');
    expect(phonemeToMouth('t')).toBe('closed');
  });

  it('unknown or empty phonemes become closed', () => {
    expect(phonemeToMouth('xyz')).toBe('closed');
    expect(phonemeToMouth('')).toBe('closed');
  });
});

describe('mouthAt', () => {
  const frames = [
    { phoneme: 'k', t_start_ms: 0, t_end_ms: 50 },
    { phoneme: 'o', t_start_ms: 50, t_end_ms: 150 },
    { phoneme: 'N', t_start_ms: 150, t_end_ms: 250 },
  ];

  it('picks the matching frame at time t', () => {
    expect(mouthAt(frames, 0)).toBe('closed');
    expect(mouthAt(frames, 100)).toBe('o');
    expect(mouthAt(frames, 200)).toBe('n');
  });

  it('returns closed outside any frame', () => {
    expect(mouthAt(frames, 9999)).toBe('closed');
    expect(mouthAt([], 100)).toBe('closed');
  });
});
