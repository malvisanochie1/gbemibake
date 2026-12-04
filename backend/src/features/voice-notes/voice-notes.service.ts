import { ORDER_LIMITS } from '../../config/business.js';
import { badRequest, HttpError } from '../../lib/http-error.js';
import { detectAudioMimeType } from './audio-format.js';
import { transcribe } from './transcription.service.js';
import { insertVoiceNote, totalStoredVoiceBytes } from './voice-notes.repository.js';

/** Keeps the free database tier safe even under a flood of uploads. */
const STORAGE_CEILING_BYTES = 300 * 1024 * 1024;

export async function saveVoiceNote(audio: Buffer, durationSeconds: number, uploaderHash: string) {
  if (audio.length === 0) throw badRequest('empty_audio', 'The recording was empty.');
  if (audio.length > ORDER_LIMITS.voiceNoteMaxBytes) {
    throw badRequest(
      'audio_too_large',
      'That recording is too long. Please keep it under 2 minutes.',
    );
  }
  if (durationSeconds < 1 || durationSeconds > ORDER_LIMITS.voiceNoteMaxSeconds + 2) {
    throw badRequest('audio_too_long', 'Please keep your voice note under 2 minutes.');
  }

  const mimeType = detectAudioMimeType(audio);
  if (!mimeType) throw badRequest('unsupported_audio', 'That recording format is not supported.');

  if ((await totalStoredVoiceBytes()) + audio.length > STORAGE_CEILING_BYTES) {
    throw new HttpError(
      503,
      'voice_notes_unavailable',
      'Voice notes are unavailable right now. Please type your message instead.',
    );
  }

  const transcript = await transcribe(audio, mimeType);
  const note = await insertVoiceNote({
    audio,
    mimeType,
    sizeBytes: audio.length,
    durationSeconds: Math.round(durationSeconds),
    transcript,
    uploaderHash,
  });
  if (!note) throw new Error('Voice note was not saved.');
  return { id: note.id, transcript: note.transcript };
}
