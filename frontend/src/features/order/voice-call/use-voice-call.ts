'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api/http';
import { startVoiceCallSession } from '@/lib/api/orders.api';
import { isOwnerDevice } from '@/lib/utils/owner-device';

/** Pulls the human-readable message out of an OpenAI error reply. */
function readOpenAiMessage(body: string): string {
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string } };
    if (parsed.error?.message) return parsed.error.message.slice(0, 200);
  } catch {
    // Not JSON; fall through to the raw text.
  }
  return body.slice(0, 200) || 'no details';
}

export type CallState = 'idle' | 'connecting' | 'listening' | 'speaking' | 'ended' | 'error';

export type ToolHandler = (name: string, args: Record<string, unknown>) => Promise<unknown>;

const REALTIME_CALLS_URL = 'https://api.openai.com/v1/realtime/calls';

interface RealtimeEvent {
  type: string;
  name?: string;
  call_id?: string;
  arguments?: string;
}

/**
 * A live voice conversation with the ordering assistant over WebRTC. The
 * browser speaks to OpenAI directly with a two-minute key from our server;
 * tool calls are answered by onTool, which edits the visible order.
 */
export function useVoiceCall(onTool: ToolHandler) {
  const [state, setState] = useState<CallState>('idle');
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RTCDataChannel | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const onToolRef = useRef(onTool);

  useEffect(() => {
    onToolRef.current = onTool;
  }, [onTool]);

  const hangUp = useCallback((finalState: CallState = 'ended') => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    channelRef.current?.close();
    peerRef.current?.close();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (audioRef.current) audioRef.current.srcObject = null;
    channelRef.current = null;
    peerRef.current = null;
    streamRef.current = null;
    setState(finalState);
  }, []);

  useEffect(() => () => hangUp(), [hangUp]);

  const send = (event: object) => {
    if (channelRef.current?.readyState === 'open') channelRef.current.send(JSON.stringify(event));
  };

  const handleEvent = async (event: RealtimeEvent) => {
    if (event.type === 'output_audio_buffer.started') setState('speaking');
    if (
      event.type === 'output_audio_buffer.stopped' ||
      event.type === 'input_audio_buffer.speech_started'
    ) {
      setState('listening');
    }
    if (event.type !== 'response.function_call_arguments.done' || !event.name || !event.call_id)
      return;

    let args: Record<string, unknown> = {};
    try {
      args = event.arguments ? (JSON.parse(event.arguments) as Record<string, unknown>) : {};
    } catch {
      args = {};
    }
    const result = await onToolRef.current(event.name, args).catch((toolError: unknown) => ({
      ok: false,
      error: toolError instanceof Error ? toolError.message : 'failed',
    }));

    send({
      type: 'conversation.item.create',
      item: {
        type: 'function_call_output',
        call_id: event.call_id,
        output: JSON.stringify(result),
      },
    });
    send({ type: 'response.create' });
  };

  const start = useCallback(async () => {
    setError('');
    setState('connecting');
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === 'undefined') {
        throw new Error('Voice calls are not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      const session = await startVoiceCallSession();
      const peer = new RTCPeerConnection();
      peerRef.current = peer;

      const audio = new Audio();
      audio.autoplay = true;
      audioRef.current = audio;
      peer.ontrack = (trackEvent) => {
        audio.srcObject = trackEvent.streams[0] ?? null;
      };
      stream.getTracks().forEach((track) => peer.addTrack(track, stream));

      const channel = peer.createDataChannel('oai-events');
      channelRef.current = channel;
      channel.onmessage = (message) => {
        try {
          void handleEvent(JSON.parse(String(message.data)) as RealtimeEvent);
        } catch {
          // Ignore events that are not JSON.
        }
      };
      channel.onopen = () => {
        setState('listening');
        // Have the assistant greet first so the customer knows it's working.
        send({ type: 'response.create' });
      };
      peer.onconnectionstatechange = () => {
        if (peer.connectionState === 'failed' || peer.connectionState === 'disconnected') {
          setError('The call dropped. Check your connection and try again.');
          hangUp('error');
        }
      };

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      // The model and voice are fixed when the server mints the key.
      const answer = await fetch(REALTIME_CALLS_URL, {
        method: 'POST',
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${session.clientSecret}`,
          'Content-Type': 'application/sdp',
        },
        signal: AbortSignal.timeout(15_000),
      });
      if (!answer.ok) {
        const detail = await answer.text().catch(() => '');
        console.error(`Voice call refused (HTTP ${answer.status}): ${detail.slice(0, 300)}`);
        throw new Error(
          isOwnerDevice()
            ? `OpenAI refused the call (HTTP ${answer.status}): ${readOpenAiMessage(detail)}`
            : 'The voice assistant could not connect. Please try again.',
        );
      }
      await peer.setRemoteDescription({ type: 'answer', sdp: await answer.text() });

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
        startError instanceof DOMException
          ? 'Please allow microphone access to talk to the assistant.'
          : message,
      );
      hangUp('error');
    }
    // handleEvent and send only use refs, so they are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hangUp]);

  return { state, error, secondsLeft, start, hangUp: () => hangUp('ended') };
}
