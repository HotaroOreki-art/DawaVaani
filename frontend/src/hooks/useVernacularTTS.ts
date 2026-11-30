import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportedLanguage } from '../types/prescription';

const LANG_CODE: Record<SupportedLanguage, string> = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN', mr: 'mr-IN', ta: 'ta-IN' };

interface TTSState {
  isPlaying: boolean;
  isPaused: boolean;
  progress: number;
  rate: number;
  isSupported: boolean;
  voiceAvailable: boolean;
}

export function useVernacularTTS(text: string, language: SupportedLanguage) {
  const [state, setState] = useState<TTSState>({
    isPlaying: false,
    isPaused: false,
    progress: 0,
    rate: 1,
    isSupported: typeof window !== 'undefined' && 'speechSynthesis' in window,
    voiceAvailable: false,
  });
  const intervalRef = useRef<number | null>(null);

  /* check voice availability */
  useEffect(() => {
    if (!state.isSupported) return;
    const check = () => {
      const voices = speechSynthesis.getVoices();
      const prefix = LANG_CODE[language].split('-')[0];
      setState((s) => ({ ...s, voiceAvailable: voices.some((v) => v.lang.startsWith(prefix)) }));
    };
    check();
    speechSynthesis.addEventListener('voiceschanged', check);
    return () => speechSynthesis.removeEventListener('voiceschanged', check);
  }, [language, state.isSupported]);

  const stop = useCallback(() => {
    if (state.isSupported) speechSynthesis.cancel();
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    setState((s) => ({ ...s, isPlaying: false, isPaused: false, progress: 0 }));
  }, [state.isSupported]);

  const play = useCallback(() => {
    if (!state.isSupported || !text) return;
    stop();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = LANG_CODE[language];
    utt.rate = state.rate;
    const voices = speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang === LANG_CODE[language]) || voices.find((v) => v.lang.startsWith(LANG_CODE[language].split('-')[0]));
    if (match) utt.voice = match;

    const est = Math.max(text.length * 55, 2000);
    utt.onstart = () => {
      setState((s) => ({ ...s, isPlaying: true, isPaused: false }));
      const t0 = Date.now();
      intervalRef.current = window.setInterval(() => {
        setState((s) => ({ ...s, progress: Math.min((Date.now() - t0) / est, 0.95) }));
      }, 80);
    };
    utt.onend = () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setState((s) => ({ ...s, isPlaying: false, isPaused: false, progress: 1 }));
      setTimeout(() => setState((s) => ({ ...s, progress: 0 })), 800);
    };
    utt.onerror = () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setState((s) => ({ ...s, isPlaying: false, isPaused: false, progress: 0 }));
    };
    speechSynthesis.speak(utt);
  }, [text, language, state.rate, state.isSupported, stop]);

  const pause = useCallback(() => {
    if (state.isSupported && state.isPlaying && !state.isPaused) {
      speechSynthesis.pause();
      setState((s) => ({ ...s, isPaused: true }));
    }
  }, [state.isPlaying, state.isPaused, state.isSupported]);

  const resume = useCallback(() => {
    if (state.isSupported && state.isPaused) {
      speechSynthesis.resume();
      setState((s) => ({ ...s, isPaused: false }));
    }
  }, [state.isPaused, state.isSupported]);

  const setRate = useCallback((r: number) => setState((s) => ({ ...s, rate: r })), []);

  useEffect(() => {
    return () => { if (state.isSupported) speechSynthesis.cancel(); if (intervalRef.current) clearInterval(intervalRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { ...state, play, pause, resume, stop, setRate };
}
