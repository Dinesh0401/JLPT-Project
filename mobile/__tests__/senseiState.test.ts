import { nextSenseiState } from '../lib/senseiState';

describe('nextSenseiState', () => {
  it('transitions to listening on user speech start', () => {
    expect(nextSenseiState('idle', { type: 'user_speech_start' })).toBe(
      'listening',
    );
  });

  it('transitions to thinking on asr_final', () => {
    expect(nextSenseiState('listening', { type: 'asr_final' })).toBe(
      'thinking',
    );
  });

  it('transitions to speaking on tts_start', () => {
    expect(nextSenseiState('thinking', { type: 'tts_start' })).toBe('speaking');
  });

  it('returns to idle on tts_done', () => {
    expect(nextSenseiState('speaking', { type: 'tts_done' })).toBe('idle');
  });

  it('celebrates on correct_answer', () => {
    expect(nextSenseiState('idle', { type: 'correct_answer' })).toBe(
      'celebrating',
    );
  });

  it('saddens on wrong_answer', () => {
    expect(nextSenseiState('idle', { type: 'wrong_answer' })).toBe('sad');
  });

  it('user_speech_end from listening goes to thinking', () => {
    expect(nextSenseiState('listening', { type: 'user_speech_end' })).toBe(
      'thinking',
    );
  });

  it('user_speech_end from other states is a no-op', () => {
    expect(nextSenseiState('speaking', { type: 'user_speech_end' })).toBe(
      'speaking',
    );
  });

  it('reset always returns to idle', () => {
    expect(nextSenseiState('celebrating', { type: 'reset' })).toBe('idle');
  });
});
