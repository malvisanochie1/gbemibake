/**
 * Plays queued Float32 audio without gaps. Posting "clear" empties the
 * queue at once, so the assistant stops the moment the customer interrupts.
 */
class SpeechPlayback extends AudioWorkletProcessor {
  constructor() {
    super();
    this.queue = [];
    this.offset = 0;
    this.wasPlaying = false;
    this.port.onmessage = (event) => {
      if (event.data === 'clear') {
        this.queue = [];
        this.offset = 0;
      } else {
        this.queue.push(event.data);
      }
    };
  }

  process(_inputs, outputs) {
    const output = outputs[0][0];
    let written = 0;

    while (written < output.length && this.queue.length > 0) {
      const current = this.queue[0];
      const count = Math.min(output.length - written, current.length - this.offset);
      output.set(current.subarray(this.offset, this.offset + count), written);
      written += count;
      this.offset += count;
      if (this.offset >= current.length) {
        this.queue.shift();
        this.offset = 0;
      }
    }
    output.fill(0, written);

    const isPlaying = written > 0;
    if (isPlaying !== this.wasPlaying) {
      this.wasPlaying = isPlaying;
      this.port.postMessage(isPlaying ? 'playing' : 'idle');
    }
    return true;
  }
}

registerProcessor('speech-playback', SpeechPlayback);
