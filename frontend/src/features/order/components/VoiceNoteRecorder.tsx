'use client';

import { LoaderCircle, Mic, RotateCcw, Square, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api/http';
import { uploadVoiceNote } from '@/lib/api/orders.api';

interface VoiceNoteRecorderProps {
  maxSeconds: number;
  isTranscriptionEnabled: boolean;
  voiceNoteId: string;
  transcript: string;
  onSaved: (voiceNoteId: string, transcript: string) => void;
  onCleared: () => void;
  onTranscriptChange: (transcript: string) => void;
}

type RecorderState = 'idle' | 'recording' | 'uploading' | 'saved' | 'error';

const PREFERRED_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

function formatSeconds(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Record like a WhatsApp voice note; the words appear underneath when speech-to-text is on. */
export function VoiceNoteRecorder({
  maxSeconds,
  isTranscriptionEnabled,
  voiceNoteId,
  transcript,
  onSaved,
  onCleared,
  onTranscriptChange,
}: VoiceNoteRecorderProps) {
  const [state, setState] = useState<RecorderState>(voiceNoteId ? 'saved' : 'idle');
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');
  const [playbackUrl, setPlaybackUrl] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef(0);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  useEffect(
    () => () => {
      if (playbackUrl) URL.revokeObjectURL(playbackUrl);
    },
    [playbackUrl],
  );

  const stopTracks = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const start = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setState('error');
      setError('Voice notes are not supported in this browser. You can type your message instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;
      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType, audioBitsPerSecond: 48_000 } : undefined,
      );
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        const seconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        stopTracks();
        void save(
          new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' }),
          seconds,
        );
      };
      recorder.onstart = () => {
        startedAtRef.current = Date.now();
      };
      recorderRef.current = recorder;
      setElapsed(0);
      recorder.start(1000);
      setState('recording');
      timerRef.current = window.setInterval(() => {
        const seconds = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setElapsed(seconds);
        if (seconds >= maxSeconds) recorder.stop();
      }, 250);
    } catch {
      stopTracks();
      setState('error');
      setError(
        'We could not use your microphone. Allow microphone access, or type your message instead.',
      );
    }
  };

  const stop = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  };

  const save = async (audio: Blob, seconds: number) => {
    setState('uploading');
    setPlaybackUrl(URL.createObjectURL(audio));
    try {
      const saved = await uploadVoiceNote(audio, Math.min(seconds, maxSeconds));
      onSaved(saved.id, saved.transcript ?? '');
      setState('saved');
    } catch (uploadError) {
      setState('error');
      setError(
        uploadError instanceof ApiError
          ? uploadError.message
          : 'The voice note did not upload. Please try again.',
      );
    }
  };

  const clear = () => {
    setPlaybackUrl('');
    setElapsed(0);
    setError('');
    setState('idle');
    onCleared();
  };

  return (
    <div className="rounded-3xl border border-berry-500/10 bg-berry-50/60 p-4 sm:p-5">
      {state === 'idle' || state === 'error' ? (
        <button type="button" onClick={start} className="flex w-full items-center gap-4 text-left">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-berry-500 text-cream-50 shadow-[0_12px_30px_-12px_rgb(229_9_20/0.9)] transition-transform duration-300 active:scale-90">
            <Mic className="size-6" />
          </span>
          <span>
            <span className="block font-semibold text-berry-950">Record a voice note</span>
            <span className="block text-sm text-berry-900/65">
              Tell Gbemi exactly what you want, up to {Math.round(maxSeconds / 60)} minutes.
            </span>
          </span>
        </button>
      ) : null}

      {state === 'recording' ? (
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={stop}
            aria-label="Stop recording"
            className="relative grid size-14 shrink-0 place-items-center rounded-full bg-berry-500 text-cream-50"
          >
            <span className="absolute inset-0 animate-ping rounded-full bg-berry-500/40 [animation-duration:1.8s]" />
            <Square className="relative size-5 fill-current" />
          </button>
          <div className="flex-1">
            <p className="font-semibold text-berry-950" aria-live="polite">
              Recording… {formatSeconds(elapsed)}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-berry-100">
              <div
                className="h-full rounded-full bg-berry-500 transition-[width] duration-300"
                style={{ width: `${Math.min(100, (elapsed / maxSeconds) * 100)}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-berry-900/55">Tap the square when you&apos;re done.</p>
          </div>
        </div>
      ) : null}

      {state === 'uploading' ? (
        <p className="flex items-center gap-3 font-semibold text-berry-950" aria-live="polite">
          <LoaderCircle className="size-5 animate-spin text-berry-500" />
          {isTranscriptionEnabled
            ? 'Saving and writing out your voice note…'
            : 'Saving your voice note…'}
        </p>
      ) : null}

      {state === 'saved' ? (
        <div>
          <div className="flex items-center gap-3">
            {playbackUrl ? (
              <audio controls src={playbackUrl} className="h-11 w-full min-w-0 flex-1" />
            ) : (
              <p className="flex-1 font-semibold text-berry-950">Voice note saved</p>
            )}
            <button
              type="button"
              onClick={clear}
              aria-label="Delete voice note"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-berry-700 shadow-sm"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
          {isTranscriptionEnabled ? (
            <label className="mt-4 block">
              <span className="text-xs font-bold tracking-[0.2em] text-berry-700 uppercase">
                What we heard (you can fix it)
              </span>
              <textarea
                value={transcript}
                onChange={(event) => onTranscriptChange(event.target.value.slice(0, 2000))}
                rows={3}
                placeholder="We couldn't make out the words, but Gbemi will hear your voice note."
                className="mt-2 w-full resize-none rounded-2xl border border-berry-500/15 bg-white px-4 py-3 text-berry-950 outline-none focus:border-berry-500"
              />
            </label>
          ) : null}
        </div>
      ) : null}

      {state === 'error' && error ? (
        <p className="mt-3 flex items-start gap-2 text-sm text-berry-700" role="alert">
          <RotateCcw className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
