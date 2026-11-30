import { useCallback, useEffect, useRef, useState } from 'react';
import { transcribeAudio, type ApiParseResponse } from '../services/dawavaaniApi';

export type VoiceCaptureState = 'ready' | 'listening' | 'processing' | 'error';

interface UseVoiceCaptureOptions {
  onTranscriptUpdate: (text: string) => void;
  onParsed?: (parsed: ApiParseResponse) => void;
  onSimulateSample?: () => void;
}

function pickMime(): { mime: string; extension: string } {
  if (typeof MediaRecorder === 'undefined') return { mime: '', extension: 'webm' };
  const candidates = [
    { mime: 'audio/webm;codecs=opus', extension: 'webm' },
    { mime: 'audio/webm', extension: 'webm' },
    { mime: 'audio/ogg;codecs=opus', extension: 'ogg' },
    { mime: 'audio/mp4', extension: 'm4a' },
  ];
  const found = candidates.find((item) => MediaRecorder.isTypeSupported(item.mime));
  return found ?? { mime: '', extension: 'webm' };
}

export function useVoiceCapture({
  onTranscriptUpdate,
  onParsed,
  onSimulateSample,
}: UseVoiceCaptureOptions) {
  const isSpeechSupported =
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined';

  const [captureState, setCaptureState] = useState<VoiceCaptureState>('ready');
  const [statusMessage, setStatusMessage] = useState(
    isSpeechSupported
      ? 'Local Whisper mic is ready. Tap to record, type/dictate below, or choose a demo preset.'
      : 'This browser cannot record audio. Paste dictation or choose a demo preset below.'
  );

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const stopListening = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  }, []);

  const startLiveMic = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setCaptureState('error');
      setStatusMessage('This browser cannot record audio. Paste dictation or choose a demo preset.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const { mime, extension } = pickMime();
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        releaseStream();
        recorderRef.current = null;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mime || 'audio/webm' });
        if (blob.size < 100) {
          setCaptureState('error');
          setStatusMessage('The recording was empty. Hold the microphone a little longer and try again.');
          return;
        }
        setCaptureState('processing');
        setStatusMessage('Transcribing locally with faster-whisper…');
        try {
          const parsed = await transcribeAudio(blob, `capture.${extension}`, 'en');
          if (onParsed) onParsed(parsed);
          else onTranscriptUpdate(parsed.transcript);
          setCaptureState('ready');
          setStatusMessage(
            parsed.transcript
              ? 'Local Whisper transcript parsed. Review the medicines before approval.'
              : 'Whisper returned an empty transcript. Try again or use a demo preset.'
          );
        } catch (error) {
          setCaptureState('error');
          setStatusMessage(error instanceof Error ? error.message : 'Local transcription failed.');
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setCaptureState('listening');
      setStatusMessage('Recording for local Whisper. Tap again to stop and transcribe.');
    } catch {
      releaseStream();
      setCaptureState('error');
      setStatusMessage('Microphone permission was denied. Allow the mic, or choose a demo preset.');
    }
  }, [onParsed, onTranscriptUpdate]);

  const runSimulatedExtraction = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setCaptureState('processing');
    setStatusMessage('Loading the safety-lock demo preset…');
    timerRef.current = window.setTimeout(() => {
      onSimulateSample?.();
      setCaptureState('ready');
      setStatusMessage('Demo preset loaded and parsed locally.');
    }, 300);
  }, [onSimulateSample]);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }
      releaseStream();
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return {
    captureState,
    statusMessage,
    isSpeechSupported,
    startLiveMic,
    stopListening,
    runSimulatedExtraction,
  };
}
