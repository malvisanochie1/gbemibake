import type { RequestHandler } from 'express';
import { z } from 'zod';

import { fingerprint } from '../../lib/crypto.js';
import { badRequest, notFound } from '../../lib/http-error.js';
import { clientIp } from '../../middleware/client-ip.js';
import { isValidListenSignature } from './voice-notes.links.js';
import { findVoiceNoteAudio } from './voice-notes.repository.js';
import { saveVoiceNote } from './voice-notes.service.js';

const durationSchema = z.coerce.number().finite().min(0).max(600);
const listenQuerySchema = z.object({ expires: z.string(), signature: z.string().max(100) });

export const uploadVoiceNote: RequestHandler = async (request, response) => {
  if (!Buffer.isBuffer(request.body)) {
    throw badRequest('invalid_audio', 'Please record your voice note again.');
  }
  const duration = durationSchema.safeParse(request.header('x-duration-seconds'));
  if (!duration.success)
    throw badRequest('invalid_duration', 'Please record your voice note again.');

  const note = await saveVoiceNote(request.body, duration.data, fingerprint(clientIp(request)));
  response.status(201).json(note);
};

/** Streams a voice note to anyone holding a valid signed link, with Range support for iPhone. */
export const streamVoiceNote: RequestHandler = async (request, response) => {
  const id = z.uuid().safeParse(request.params.id);
  const query = listenQuerySchema.safeParse(request.query);
  if (
    !id.success ||
    !query.success ||
    !isValidListenSignature(id.data, query.data.expires, query.data.signature)
  ) {
    throw notFound('This voice note link has expired.');
  }

  const note = await findVoiceNoteAudio(id.data);
  if (!note) throw notFound('This voice note has been deleted.');

  response.setHeader('Content-Type', note.mimeType);
  response.setHeader('Accept-Ranges', 'bytes');
  response.setHeader('Cache-Control', 'private, max-age=3600');
  response.setHeader('Content-Disposition', 'inline');

  const range = /^bytes=(\d*)-(\d*)$/.exec(request.header('range') ?? '');
  if (range && (range[1] || range[2])) {
    const size = note.audio.length;
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      response.status(416).setHeader('Content-Range', `bytes */${size}`).end();
      return;
    }
    response.status(206);
    response.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
    response.setHeader('Content-Length', String(end - start + 1));
    response.end(note.audio.subarray(start, end + 1));
    return;
  }

  response.setHeader('Content-Length', String(note.audio.length));
  response.end(note.audio);
};
