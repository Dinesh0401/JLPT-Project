/**
 * useRecorder — MediaRecorder hook for capturing mic audio.
 * Returns start/stop controls and the recorded Blob.
 */

import { useState, useRef, useCallback } from 'react';

interface RecorderState {
  isRecording: boolean;
  audioBlob: Blob | null;
  error: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  reset: () => void;
}

export function useRecorder(): RecorderState {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const getSupportedMimeType = () => {
    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      return '';
    }

    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
    ];

    return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
  };

  const getRecorderErrorMessage = (err: unknown) => {
    if (typeof window === 'undefined') {
      return 'Microphone recording is only available in the browser.';
    }

    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      return 'Microphone access requires HTTPS or localhost.';
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      return 'This browser does not support microphone access.';
    }

    if (typeof MediaRecorder === 'undefined') {
      return 'This browser does not support audio recording.';
    }

    if (err instanceof DOMException) {
      switch (err.name) {
        case 'NotAllowedError':
        case 'SecurityError':
          return 'Microphone permission was blocked. Allow mic access in the browser and try again.';
        case 'NotFoundError':
          return 'No microphone was detected on this device.';
        case 'NotReadableError':
          return 'The microphone is busy or unavailable. Close other apps using it and try again.';
        case 'NotSupportedError':
          return 'This browser could not start audio recording with a supported format.';
        case 'AbortError':
          return 'Microphone recording was interrupted. Try again.';
      }
    }

    if (err instanceof Error && err.message) {
      return err.message;
    }

    return 'Unable to start microphone recording.';
  };

  const startRecording = useCallback(async () => {
    setError(null);
    setAudioBlob(null);
    chunksRef.current = [];

    try {
      if (typeof window === 'undefined') {
        throw new Error('Microphone recording is only available in the browser.');
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('This browser does not support microphone access.');
      }

      if (typeof MediaRecorder === 'undefined') {
        throw new Error('This browser does not support audio recording.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = getSupportedMimeType();

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: mimeType || recorder.mimeType || 'audio/webm',
        });
        setAudioBlob(blob);
        stopTracks();
        mediaRecorderRef.current = null;
      };

      recorder.start(100); // Collect data every 100ms
      setIsRecording(true);
    } catch (err) {
      stopTracks();
      mediaRecorderRef.current = null;
      setIsRecording(false);
      setError(getRecorderErrorMessage(err));
    }
  }, [stopTracks]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, [isRecording]);

  const reset = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    stopTracks();
    setAudioBlob(null);
    setError(null);
    setIsRecording(false);
  }, [stopTracks]);

  return { isRecording, audioBlob, error, startRecording, stopRecording, reset };
}
