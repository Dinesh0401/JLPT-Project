import { Audio } from 'expo-av';

// Singleton recording guard so we never have two at once
let activeRecording: Audio.Recording | null = null;

export async function requestMicPermission(): Promise<boolean> {
  const { status } = await Audio.requestPermissionsAsync();
  return status === 'granted';
}

export async function startRecording(): Promise<Audio.Recording> {
  // Cleanup any leftover recording first (fixes "Only one Recording" error)
  if (activeRecording) {
    try {
      await activeRecording.stopAndUnloadAsync();
    } catch {
      // ignore – it may already be stopped
    }
    activeRecording = null;
  }

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
  });

  const recording = new Audio.Recording();
  await recording.prepareToRecordAsync({
    android: {
      extension: '.m4a',
      outputFormat: Audio.AndroidOutputFormat.MPEG_4,
      audioEncoder: Audio.AndroidAudioEncoder.AAC,
      sampleRate: 16000,
      numberOfChannels: 1,
      bitRate: 64000,
    },
    ios: {
      extension: '.m4a',
      audioQuality: Audio.IOSAudioQuality.MEDIUM,
      sampleRate: 16000,
      numberOfChannels: 1,
      bitRate: 64000,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
    web: {} as never,
  });
  await recording.startAsync();
  activeRecording = recording;
  return recording;
}

export async function stopRecordingAndReadUri(
  recording: Audio.Recording,
): Promise<string | null> {
  try {
    await recording.stopAndUnloadAsync();
    activeRecording = null;
    return recording.getURI();
  } catch {
    activeRecording = null;
    return null;
  }
}

export class PlaybackQueue {
  private queue: string[] = [];
  private playing = false;
  private onDone?: () => void;
  private currentSound?: Audio.Sound;

  setOnDone(cb: () => void) {
    this.onDone = cb;
  }

  async stop() {
    this.queue = [];
    if (this.currentSound) {
      try {
        await this.currentSound.stopAsync();
        await this.currentSound.unloadAsync();
      } catch { /* ignore */ }
      this.currentSound = undefined;
    }
    this.playing = false;
  }

  async enqueue(uri: string) {
    this.queue.push(uri);
    if (!this.playing) void this.drain();
  }

  private async drain() {
    this.playing = true;
    // Switch audio mode back to playback before draining
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });
    } catch { /* ignore */ }

    while (this.queue.length > 0) {
      const uri = this.queue.shift()!;
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri },
          { shouldPlay: true },
        );
        this.currentSound = sound;
        await new Promise<void>((resolve) => {
          sound.setOnPlaybackStatusUpdate((status) => {
            if ('didJustFinish' in status && (status as { didJustFinish?: boolean }).didJustFinish) {
              void sound.unloadAsync();
              this.currentSound = undefined;
              resolve();
            }
          });
        });
      } catch (e) {
        console.warn('[PlaybackQueue] play error', e);
      }
    }
    this.playing = false;
    this.onDone?.();
  }
}
