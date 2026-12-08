let activeContext: AudioContext | null = null;

export function stopAudio(): void {
  if (activeContext) {
    activeContext.close();
    activeContext = null;
  }
}

export function playAudio(samples: Float32Array, sampleRate: number): void {
  stopAudio();
  if (samples.length === 0) return;

  // Vzorkovací frekvence signálu zachová původní rychlost i výšku přehrávání.
  const ctx = new AudioContext({ sampleRate });
  activeContext = ctx;

  const buffer = ctx.createBuffer(1, samples.length, sampleRate);
  buffer.getChannelData(0).set(samples);

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();

  source.onended = () => {
    if (activeContext === ctx) {
      activeContext = null;
      ctx.close();
    }
  };
}
