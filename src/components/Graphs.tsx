import { useEffect, useRef, useState } from "react";
import type { SignalType } from "../audio/signalProcessor.ts";
import "./Graphs.css";

interface GraphsProps {
  input: Float32Array;
  output: Float32Array;
  error: Float32Array;
  sampleRate: number;
  signalType: SignalType;
  frequency: number;
  inputSpectrum: Float32Array;
  outputSpectrum: Float32Array;
  errorSpectrum: Float32Array;
}

type TraceType = "input" | "output" | "error";
type TraceVisibility = Record<TraceType, boolean>;
type TimeVisibilityState = {
  isAudio: boolean;
  visible: TraceVisibility;
};

const COLORS = {
  input: "#2563eb",
  output: "#dc2626",
  error: "#16a34a",
  zeroAxis: "#d1d5db",
  grid: "#e5e7eb",
  majorGrid: "#cbd5e1",
  text: "#6b7280",
};

const MIN_FREQ = 20;
const MAX_FREQ = 20_000;
const MIN_DB = -120;
const MAX_DB = 0;

const FREQ_GRID = [
  20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700, 800, 900,
  1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000, 20000,
];
const LABELED_GRID = new Set([
  20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000,
]);

const LEGEND_ITEMS: { id: TraceType; className: string }[] = [
  { id: "input", className: "graphs-section__legend-item--input" },
  { id: "output", className: "graphs-section__legend-item--output" },
  { id: "error", className: "graphs-section__legend-item--error" },
];

function TraceLegend({
  labels,
  visible,
  onToggle,
}: {
  labels: Record<TraceType, string>;
  visible: TraceVisibility;
  onToggle: (trace: TraceType) => void;
}) {
  return (
    <p className="graphs-section__legend">
      {LEGEND_ITEMS.map(({ id, className }, index) => (
        <span key={id}>
          {index > 0 && " | "}
          <button
            type="button"
            className={`graphs-section__legend-toggle ${className}`}
            aria-pressed={visible[id]}
            onClick={() => onToggle(id)}
          >
            ■ {labels[id]}
          </button>
        </span>
      ))}
    </p>
  );
}

export function Graphs({
  input,
  output,
  error,
  sampleRate,
  signalType,
  frequency,
  inputSpectrum,
  outputSpectrum,
  errorSpectrum,
}: GraphsProps) {
  const timeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const freqCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isAudio = signalType === "example" || signalType === "upload";
  const [timeVisibility, setTimeVisibility] = useState<TimeVisibilityState>({
    isAudio,
    visible: { input: true, output: !isAudio, error: !isAudio },
  });
  const [freqVisible, setFreqVisible] = useState<TraceVisibility>({
    input: true,
    output: true,
    error: true,
  });

  // Při přepnutí mezi generovaným signálem a audiem obnoví výchozí viditelnost.
  if (timeVisibility.isAudio !== isAudio) {
    setTimeVisibility({
      isAudio,
      visible: { input: true, output: !isAudio, error: !isAudio },
    });
  }
  const timeVisible = timeVisibility.visible;

  const samplesToDisplay = isAudio
    ? input.length
    : Math.min(input.length, Math.ceil((3 * sampleRate) / frequency) + 1);
  const maxFreq = Math.min(sampleRate / 2, MAX_FREQ);

  // 1. Vykreslení časového průběhu
  useEffect(() => {
    const canvas = timeCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const { width, height } = canvas;
    const midY = height / 2;
    const ampScale = midY - 12;

    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = COLORS.zeroAxis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(width, midY);
    ctx.stroke();

    if (samplesToDisplay < 2) return;

    const drawTimeTrace = (
      data: Float32Array,
      color: string,
      lineWidth = 1.5,
    ) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();

      if (samplesToDisplay <= width * 2) {
        // Detailní vykreslení vzorek po vzorku
        for (let i = 0; i < samplesToDisplay; i++) {
          const x = (i / (samplesToDisplay - 1)) * width;
          const y = midY - data[i] * ampScale;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      } else {
        // Obálková decimace (min-max v každém pixelu) pro dlouhé audio
        for (let px = 0; px < width; px++) {
          const start = Math.floor((px * samplesToDisplay) / width);
          const end = Math.max(
            start + 1,
            Math.floor(((px + 1) * samplesToDisplay) / width),
          );
          let min = Infinity;
          let max = -Infinity;
          for (let i = start; i < end; i++) {
            if (data[i] < min) min = data[i];
            if (data[i] > max) max = data[i];
          }
          const yTop = midY - max * ampScale;
          const yBottom = Math.max(midY - min * ampScale, yTop + 1); // zajistí, že se vykreslí alespoň 1 pixel
          ctx.moveTo(px, yTop);
          ctx.lineTo(px, yBottom);
        }
      }
      ctx.stroke();
    };

    if (timeVisible.input) drawTimeTrace(input, COLORS.input);
    if (timeVisible.output) drawTimeTrace(output, COLORS.output);
    if (timeVisible.error) drawTimeTrace(error, COLORS.error, 1.2);
  }, [input, output, error, samplesToDisplay, timeVisible]);

  // 2. Vykreslení frekvenčního spektra (logaritmická osa, dBFS)
  useEffect(() => {
    const canvas = freqCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    const bins = inputSpectrum.length;
    if (!canvas || !ctx || bins < 2) return;

    const { width, height } = canvas;
    const fftSize = (bins - 1) * 2;
    const plotLeft = 42;
    const plotWidth = width - 74;
    const logRange = Math.log(maxFreq / MIN_FREQ);

    const freqToX = (f: number) =>
      plotLeft + (Math.log(f / MIN_FREQ) / logRange) * plotWidth;
    const dbToY = (db: number) =>
      ((MAX_DB - Math.max(MIN_DB, Math.min(MAX_DB, db))) / (MAX_DB - MIN_DB)) *
      height;

    ctx.clearRect(0, 0, width, height);
    ctx.font = "11px sans-serif";

    // Vodorovná mřížka po 20 dB
    ctx.strokeStyle = COLORS.grid;
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    for (let db = MAX_DB; db >= MIN_DB; db -= 20) {
      const y = dbToY(db);
      ctx.beginPath();
      ctx.moveTo(plotLeft, y);
      ctx.lineTo(plotLeft + plotWidth, y);
      ctx.stroke();
      ctx.fillText(`${db} dB`, 6, Math.min(height - 4, Math.max(12, y - 2)));
    }

    // Svislá logaritmická mřížka frekvencí
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    for (const f of FREQ_GRID) {
      if (f > maxFreq) break;
      const x = freqToX(f);
      const isDecade = f === 100 || f === 1000 || f === 10000;
      ctx.strokeStyle = isDecade ? COLORS.majorGrid : COLORS.grid;
      ctx.lineWidth = isDecade ? 1 : 0.6;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();

      if (LABELED_GRID.has(f)) {
        ctx.fillText(f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`, x, height - 2);
      }
    }

    // Vykreslení spektrálních křivek s detekcí maxima v každém pixelu
    const drawSpectrum = (spectrum: Float32Array, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();

      for (let px = 0; px <= plotWidth; px++) {
        const fStart = MIN_FREQ * Math.exp((px / plotWidth) * logRange);
        const fEnd =
          MIN_FREQ *
          Math.exp((Math.min(px + 1, plotWidth) / plotWidth) * logRange);
        const exactStart = (fStart / sampleRate) * fftSize;
        const exactEnd = (fEnd / sampleRate) * fftSize;

        let valueDb = MIN_DB;

        if (exactEnd - exactStart <= 1) {
          // Nízké frekvence: 1 bin je širší než 1 pixel -> plynulá lineární interpolace
          const k0 = Math.min(bins - 2, Math.max(1, Math.floor(exactStart)));
          const frac = Math.max(0, Math.min(1, exactStart - k0));
          valueDb = spectrum[k0] * (1 - frac) + spectrum[k0 + 1] * frac;
        } else {
          // Vysoké frekvence: více binů v 1 pixelu -> detekce maxima
          const binStart = Math.max(1, Math.floor(exactStart));
          const binEnd = Math.min(bins - 1, Math.ceil(exactEnd));
          for (let k = binStart; k <= binEnd; k++) {
            if (spectrum[k] > valueDb) valueDb = spectrum[k];
          }
        }

        const x = plotLeft + px;
        const y = dbToY(valueDb);
        if (px === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    if (freqVisible.input) drawSpectrum(inputSpectrum, COLORS.input);
    if (freqVisible.output) drawSpectrum(outputSpectrum, COLORS.output);
    if (freqVisible.error) drawSpectrum(errorSpectrum, COLORS.error);
  }, [
    inputSpectrum,
    outputSpectrum,
    errorSpectrum,
    freqVisible,
    sampleRate,
    maxFreq,
  ]);

  return (
    <section className="graphs-section">
      <div>
        <div className="graphs-section__header">
          <h3 className="graphs-section__title">
            Časový průběh ({isAudio ? "prvních 10 sekund" : "3 periody"})
          </h3>
        </div>
        <TraceLegend
          labels={{
            input: "Vstup x(n)",
            output: "Výstup y(n)",
            error: "Chyba y(n)-x(n)",
          }}
          visible={timeVisible}
          onToggle={(id) =>
            setTimeVisibility((previous) => ({
              ...previous,
              visible: {
                ...previous.visible,
                [id]: !previous.visible[id],
              },
            }))
          }
        />
        <canvas
          ref={timeCanvasRef}
          width={800}
          height={260}
          className="graphs-section__canvas"
        />
      </div>

      <div>
        <h3 className="graphs-section__title">
          Spektrální analýza (logaritmická osa, {MIN_FREQ} – {maxFreq} Hz, dBFS)
        </h3>
        <TraceLegend
          labels={{
            input: "Spektrum vstupu",
            output: "Spektrum výstupu",
            error: "Spektrum chyby",
          }}
          visible={freqVisible}
          onToggle={(id) =>
            setFreqVisible((prev) => ({ ...prev, [id]: !prev[id] }))
          }
        />
        <canvas
          ref={freqCanvasRef}
          width={800}
          height={260}
          className="graphs-section__canvas"
        />
      </div>
    </section>
  );
}
