'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api/http';
import { startVoiceCallSession, type VoiceSession } from '@/lib/api/orders.api';
import { isOwnerDevice } from '@/lib/utils/owner-device';

export type CallState = 'idle' | 'connecting' | 'listening' | 'speaking' | 'ended' | 'error';

export type ToolHandler = (name: string, args: Record<string, unknown>) => Promise<unknown>;

const LIVE_URL =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';
const PLAYBACK_RATE = 24_000;
const GREETING_CUE = '(The customer has just joined the call. Greet them now.)';

interface FunctionCall {
  id: string;
  name: string;
  args?: Record<string, unknown>;
}

interface LiveMessage {
  setupComplete?: unknown;
  toolCall?: { functionCalls?: FunctionCall[] };
  serverContent?: {
    modelTurn?: { parts?: { inlineData?: { data?: string } }[] };
    interrupted?: boolean;
  };
  goAway?: unknown;
}

/** Thrown when Google closes the line before the call is set up. */
class SetupError extends Error {}

const toBase64 = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
};

const pcmToFloat = (base64: string) => {
  const binary = atob(base64);
  const samples = new Int16Array(binary.length / 2);
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = binary.charCodeAt(index * 2) | (binary.charCodeAt(index * 2 + 1) << 8);
  }
  return Float32Array.from(samples, (sample) => sample / 32768);
};

/**
 * A live voice conversation with the ordering assistant over Gemini Live.
 * The browser talks to Google directly with a single-use token from our
 * server; tool calls are answered by onTool, which edits the visible order.
 */
export function useVoiceCall(onTool: ToolHandler) {
  const [state, setState] = useState<CallState>('idle');
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const socketRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const micContextRef = useRef<AudioContext | null>(null);
  const speakerContextRef = useRef<AudioContext | null>(null);
  const playbackRef = useRef<AudioWorkletNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const onToolRef = useRef(onTool);

  useEffect(() => {
    onToolRef.current = onTool;
  }, [onTool]);

  const hangUp = useCallback((finalState: CallState = 'ended') => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    const socket = socketRef.current;
    socketRef.current = null;
    if (socket) {
      socket.onclose = null;
      socket.close();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void micContextRef.current?.close().catch(() => undefined);
    void speakerContextRef.current?.close().catch(() => undefined);
    micContextRef.current = null;
    speakerContextRef.current = null;
    playbackRef.current = null;
    setState(finalState);
  }, []);

  useEffect(() => () => hangUp(), [hangUp]);

  const send = (message: object) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(message));
    }
  };

  const answerTools = async (calls: FunctionCall[]) => {
    const functionResponses = await Promise.all(
      calls.map(async (call) => {
        const result = await onToolRef
          .current(call.name, call.args ?? {})
          .catch((toolError: unknown) => ({
            ok: false,
            error: toolError instanceof Error ? toolError.message : 'failed',
          }));
        return { id: call.id, name: call.name, response: { result } };
      }),
    );
    send({ toolResponse: { functionResponses } });
  };

  /** Opens the Live socket and resolves once Google confirms the setup. */
  const connect = (session: VoiceSession) =>
    new Promise<void>((resolve, reject) => {
      const socket = new WebSocket(`${LIVE_URL}?access_token=${encodeURIComponent(session.token)}`);
      socketRef.current = socket;
      let isReady = false;

      socket.onopen = () => send({ setup: session.setup });
      socket.onerror = () => undefined;
      socket.onclose = (event) => {
        if (!isReady) {
          reject(new SetupError(event.reason || `closed with code ${event.code}`));
          return;
        }
        setError(
          isOwnerDevice() && event.reason
            ? `The call ended: ${event.reason}`
            : 'The call dropped. Check your connection and try again.',
        );
        hangUp('error');
      };
      socket.onmessage = async (messageEvent) => {
        const raw =
          typeof messageEvent.data === 'string'
            ? messageEvent.data
            : await (messageEvent.data as Blob).text();
        let message: LiveMessage;
        try {
          message = JSON.parse(raw) as LiveMessage;
        } catch {
          return;
        }

        if (message.setupComplete) {
          isReady = true;
          resolve();
          return;
        }
        if (message.toolCall?.functionCalls?.length) {
          void answerTools(message.toolCall.functionCalls);
          return;
        }
        if (message.serverContent?.interrupted) {
          playbackRef.current?.port.postMessage('clear');
        }
        for (const part of message.serverContent?.modelTurn?.parts ?? []) {
          if (part.inlineData?.data) {
            playbackRef.current?.port.postMessage(pcmToFloat(part.inlineData.data));
          }
        }
      };
    });

  const startAudio = async (stream: MediaStream) => {
    const speaker = new AudioContext({ sampleRate: PLAYBACK_RATE });
    speakerContextRef.current = speaker;
    await speaker.audioWorklet.addModule('/voice/playback.worklet.js');
    const playback = new AudioWorkletNode(speaker, 'speech-playback');
    playback.port.onmessage = (event) => {
      setState(event.data === 'playing' ? 'speaking' : 'listening');
    };
    playback.connect(speaker.destination);
    playbackRef.current = playback;

    const microphone = new AudioContext();
    micContextRef.current = microphone;
    await microphone.audioWorklet.addModule('/voice/capture.worklet.js');
    const capture = new AudioWorkletNode(microphone, 'microphone-capture');
    capture.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
      send({
        realtimeInput: { audio: { data: toBase64(event.data), mimeType: 'audio/pcm;rate=16000' } },
      });
    };
    microphone.createMediaStreamSource(stream).connect(capture);
    await Promise.all([speaker.resume(), microphone.resume()]);
  };

  const start = useCallback(async () => {
    setError('');
    setState('connecting');
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined') {
        throw new Error('Voice calls are not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      let session = await startVoiceCallSession();
      try {
        await connect(session);
      } catch (setupError) {
        if (!(setupError instanceof SetupError)) throw setupError;
        // The chosen voice may not be offered by this model; retry once with the backup.
        console.error(`Voice setup failed: ${setupError.message}`);
        session = await startVoiceCallSession({ useFallbackVoice: true });
        await connect(session).catch((retryError: unknown) => {
          throw new Error(
            isOwnerDevice() && retryError instanceof Error
              ? `Google refused the call: ${retryError.message}`
              : 'The voice assistant could not connect. Please try again.',
          );
        });
      }

      await startAudio(stream);
      setState('listening');
      // Have the assistant greet first so the customer knows it's working.
      send({
        clientContent: {
          turns: [{ role: 'user', parts: [{ text: GREETING_CUE }] }],
          turnComplete: true,
        },
      });

      setSecondsLeft(session.maxCallSeconds);
      timerRef.current = window.setInterval(() => {
        setSecondsLeft((seconds) => {
          if (seconds <= 1) {
            hangUp('ended');
            return 0;
          }
          return seconds - 1;
        });
      }, 1000);
    } catch (startError) {
      const message =
        startError instanceof ApiError || startError instanceof Error
          ? startError.message
          : 'The voice assistant could not start.';
      setError(
        startError instanceof DOMException && startError.name === 'NotAllowedError'
          ? 'Please allow microphone access to talk to the assistant.'
          : message,
      );
      hangUp('error');
    }
    // connect, send and startAudio only use refs, so they are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hangUp]);

  return { state, error, secondsLeft, start, hangUp: () => hangUp('ended') };
}
