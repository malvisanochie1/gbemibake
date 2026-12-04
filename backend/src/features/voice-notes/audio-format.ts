/**
 * Identifies an audio file from its first bytes rather than trusting the
 * declared Content-Type. Covers what phone browsers record: WebM/Opus
 * (Chrome, Android), MP4/AAC (Safari, iPhone), Ogg and WAV.
 */
export function detectAudioMimeType(audio: Buffer): string | null {
  if (audio.length < 12) return null;

  if (audio.readUInt32BE(0) === 0x1a45dfa3) return 'audio/webm';
  if (audio.toString('ascii', 4, 8) === 'ftyp') return 'audio/mp4';
  if (audio.toString('ascii', 0, 4) === 'OggS') return 'audio/ogg';
  if (audio.toString('ascii', 0, 4) === 'RIFF' && audio.toString('ascii', 8, 12) === 'WAVE') {
    return 'audio/wav';
  }
  if (
    audio.toString('ascii', 0, 3) === 'ID3' ||
    (audio[0] === 0xff && ((audio[1] ?? 0) & 0xe0) === 0xe0)
  ) {
    return 'audio/mpeg';
  }
  return null;
}

export const FILE_EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/mpeg': 'mp3',
};
