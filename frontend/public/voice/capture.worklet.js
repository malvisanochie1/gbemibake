/**
 * Turns microphone audio into 16 kHz, 16-bit PCM chunks of about 32 ms,
 * whatever rate the device records at, and posts them to the page.
 */
const TARGET_RATE = 16000;
const CHUNK_SAMPLES = 512;

class MicrophoneCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / TARGET_RATE;
    this.position = 0;
    this.chunk = new Int16Array(CHUNK_SAMPLES);
    this.filled = 0;
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;

    while (this.position < channel.length) {
      const index = Math.floor(this.position);
      const sample = Math.max(-1, Math.min(1, channel[index]));
      this.chunk[this.filled++] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      if (this.filled === CHUNK_SAMPLES) {
        this.port.postMessage(this.chunk.buffer, [this.chunk.buffer]);
        this.chunk = new Int16Array(CHUNK_SAMPLES);
        this.filled = 0;
      }
      this.position += this.ratio;
    }
    this.position -= channel.length;
    return true;
  }
}

registerProcessor('microphone-capture', MicrophoneCapture);
