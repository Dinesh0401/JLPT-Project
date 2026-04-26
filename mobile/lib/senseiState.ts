export type SenseiState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'happy'
  | 'sad'
  | 'celebrating';

export type SenseiEvent =
  | { type: 'user_speech_start' }
  | { type: 'user_speech_end' }
  | { type: 'asr_final' }
  | { type: 'tts_start' }
  | { type: 'tts_done' }
  | { type: 'correct_answer' }
  | { type: 'wrong_answer' }
  | { type: 'reset' };

export function nextSenseiState(
  current: SenseiState,
  evt: SenseiEvent,
): SenseiState {
  switch (evt.type) {
    case 'user_speech_start':
      return 'listening';
    case 'user_speech_end':
      return current === 'listening' ? 'thinking' : current;
    case 'asr_final':
      return 'thinking';
    case 'tts_start':
      return 'speaking';
    case 'tts_done':
      return 'idle';
    case 'correct_answer':
      return 'celebrating';
    case 'wrong_answer':
      return 'sad';
    case 'reset':
      return 'idle';
    default:
      return current;
  }
}
