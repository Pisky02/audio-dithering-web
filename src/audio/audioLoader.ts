export interface DecodedAudio {
  samples: Float32Array;
  sampleRate: number;
  name: string;
}

const MAX_AUDIO_DURATION_SECONDS = 10;

async function decodeBuffer(
  arrayBuffer: ArrayBuffer,
  name: string,
): Promise<DecodedAudio> {
  const audioCtx = new AudioContext();
  try {
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    // DSP zpracovává první kanál; délku omezíme na 10 sekund kvůli paměťové náročnosti.
    const channelData = audioBuffer.getChannelData(0);
    const maxSamples = Math.round(
      audioBuffer.sampleRate * MAX_AUDIO_DURATION_SECONDS,
    );

    return {
      samples: channelData.slice(0, maxSamples),
      sampleRate: audioBuffer.sampleRate,
      name,
    };
  } finally {
    await audioCtx.close();
  }
}

export async function loadAudioFromUrl(
  url: string,
  name = "example.wav",
): Promise<DecodedAudio> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Nepodařilo se načíst audio soubor: ${url}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return decodeBuffer(arrayBuffer, name);
}

export async function loadAudioFile(file: File): Promise<DecodedAudio> {
  const arrayBuffer = await file.arrayBuffer();
  return decodeBuffer(arrayBuffer, file.name);
}
