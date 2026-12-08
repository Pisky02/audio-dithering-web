import type { DecodedAudio } from "./audioLoader.ts";
import { generateWaveform } from "./blocks/waveformGenerator.ts";
import { dither, type DitherType } from "./blocks/ditherGenerator.ts";
import { quantize } from "./blocks/quantizer.ts";
import { noiseShaping, type NoiseShapingType } from "./blocks/noiseShaper.ts";
import { computeMagnitudeSpectrumDb } from "./spectrum.ts";

export type SignalType = "sine" | "square" | "triangle" | "example" | "upload";

export interface DspParameters {
  signalType: SignalType;
  frequency: number;
  amplitude: number;
  sampleRate: number;
  bitDepth: number;
  ditherType: DitherType;
  noiseShapingType: NoiseShapingType;
}

export interface DspResult {
  input: Float32Array;
  output: Float32Array;
  error: Float32Array;
  inputSpectrum: Float32Array;
  outputSpectrum: Float32Array;
  errorSpectrum: Float32Array;
  sampleRate: number;
}

function scaleSamples(samples: Float32Array, gain: number): Float32Array {
  if (gain === 1) return samples;
  const scaled = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    scaled[i] = samples[i] * gain;
  }
  return scaled;
}

export function runSignalProcessor(
  params: DspParameters,
  exampleAudio: DecodedAudio | null,
  uploadedAudio: DecodedAudio | null,
): DspResult {
  // Jeden kvantizační krok pokrývá 2 / 2^bitDepth normalizovaného rozsahu.
  const LSB = Math.pow(2, 1 - params.bitDepth);

  let input: Float32Array;
  let inputSampleRate = params.sampleRate;

  // Audio se zpracuje s dekódovanou vzorkovací frekvencí, generovaný signál s vybranou.
  switch (params.signalType) {
    case "example":
      input = scaleSamples(exampleAudio ? exampleAudio.samples : new Float32Array(2048), params.amplitude);
      inputSampleRate = exampleAudio
        ? exampleAudio.sampleRate
        : params.sampleRate;
      break;

    case "upload":
      input = scaleSamples(uploadedAudio ? uploadedAudio.samples : new Float32Array(2048), params.amplitude);
      inputSampleRate = uploadedAudio
        ? uploadedAudio.sampleRate
        : params.sampleRate;
      break;

    default:
      input = generateWaveform(
        params.signalType,
        params.frequency,
        params.amplitude,
        params.sampleRate,
      );
      break;
  }

  const length = input.length;
  const output = new Float32Array(length);
  const error = new Float32Array(length);
  const maxLoopError = 1.5 * LSB;
  // Noise shaping pracuje s předchozími chybami kvantizace, nejnovější je první.
  const errorHistory = [0, 0, 0];

  for (let n = 0; n < length; n++) {
    const x = input[n];
    const feedback = noiseShaping(params.noiseShapingType, errorHistory);
    const u = x - feedback;
    const d = dither(params.ditherType, LSB);
    const y = quantize(u + d, LSB);

    // Omezí uloženou chybu, aby se extrémní hodnota nepřenášela do další iterace.
    const rawLoopError = y - u;
    const eLoop = Math.min(Math.max(rawLoopError, -maxLoopError), maxLoopError);

    errorHistory[2] = errorHistory[1];
    errorHistory[1] = errorHistory[0];
    errorHistory[0] = eLoop;

    output[n] = y;
    error[n] = y - x;
  }

  // Najde první vzorek, který je dostatečně odlišný od nuly, aby se mohl použít pro výpočet spektra.
  let fftOffset = 0;
  for (let n = 0; n < input.length; n++) {
    if (Math.abs(input[n]) > 1e-2) {
      fftOffset = Math.max(0, Math.min(n, input.length - 8192));
      break;
    }
  }

  return {
    input,
    output,
    error,
    sampleRate: inputSampleRate,
    inputSpectrum: computeMagnitudeSpectrumDb(input, fftOffset),
    outputSpectrum: computeMagnitudeSpectrumDb(output, fftOffset),
    errorSpectrum: computeMagnitudeSpectrumDb(error, fftOffset),
  };
}

