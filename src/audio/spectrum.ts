const N = 8192; // délka FFT okna (mocnina 2, rozlišení ~5,4 Hz při fs = 44,1 kHz)
const EPSILON = 1e-7; // pojistka proti log10(0), odpovídá prahu -140 dBFS

/** Vypočítá jednostranné amplitudové spektrum v dBFS z okna 8192 vzorků. */
export function computeMagnitudeSpectrumDb(signal: Float32Array, startOffset: number): Float32Array {
  const sampleCount = Math.min(signal.length - startOffset, N);
  const xw = new Float32Array(N);
  let windowSum = 0;

  // 1. Váhování Hannovým oknem – rovnice (1.20)
  for (let n = 0; n < sampleCount; n++) {
    const wWin = 0.5 * (1 - Math.cos((2 * Math.PI * n) / sampleCount));
    xw[n] = signal[n + startOffset] * wWin;
    windowSum += wWin;
  }

  // Normalizace koherentním ziskem nastaví sinus s amplitudou 1 přibližně na 0 dBFS.
  const Gc = windowSum > 0 ? windowSum / N : 0.5;

  // 2. Výpočet FFT – rovnice (1.19)
  const { real, imag } = fft(xw);

  // 3. Jednostranné amplitudové spektrum v dBFS – rovnice (1.21)
  const halfN = N / 2;
  const spectrumDb = new Float32Array(halfN + 1);

  for (let k = 0; k <= halfN; k++) {
    const magnitude = Math.hypot(real[k], imag[k]); // |X(k)|
    const sideFactor = k === 0 || k === halfN ? 1 : 2;
    const normalized = (sideFactor * magnitude) / (N * Gc);
    spectrumDb[k] = 20 * Math.log10(normalized + EPSILON);
  }

  return spectrumDb;
}

/** Rekurzivní Radix-2 FFT (rozklad na sudé a liché vzorky) */
function fft(x: Float32Array): { real: Float32Array; imag: Float32Array } {
  const len = x.length;
  if (len === 1) {
    return { real: new Float32Array([x[0]]), imag: new Float32Array([0]) };
  }

  const half = len / 2;
  const even = new Float32Array(half);
  const odd = new Float32Array(half);
  for (let i = 0; i < half; i++) {
    even[i] = x[2 * i];
    odd[i] = x[2 * i + 1];
  }

  const E = fft(even);
  const O = fft(odd);
  const real = new Float32Array(len);
  const imag = new Float32Array(len);

  for (let k = 0; k < half; k++) {
    const angle = (-2 * Math.PI * k) / len; // -2*pi*k / N
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // W_N^k * O(k)
    const tRe = cos * O.real[k] - sin * O.imag[k];
    const tIm = cos * O.imag[k] + sin * O.real[k];

    real[k] = E.real[k] + tRe;
    imag[k] = E.imag[k] + tIm;
    real[k + half] = E.real[k] - tRe;
    imag[k + half] = E.imag[k] - tIm;
  }

  return { real, imag };
}
