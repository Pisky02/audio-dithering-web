import type { DspParameters } from "../audio/signalProcessor.ts";
import { BlockDiagramSvg } from "./BlockDiagramSVG.tsx";
import "./BlockDiagram.css";

interface BlockDiagramProps {
  params: DspParameters;
  uploadedFileName: string | null;
  uploadError: string | null;
  onChange: (updated: Partial<DspParameters>) => void;
  onFileUpload: (file: File) => void;
  onToggleDither: () => void;
  onToggleNoiseShaping: () => void;
  onPlay: (signal: "input" | "output" | "error") => void;
  onStop: () => void;
}

const PLAY_BUTTONS = [
  { signal: "input", label: "▶ Přehrát vstup x(n)" },
  { signal: "output", label: "▶ Přehrát výstup y(n)" },
  { signal: "error", label: "▶ Přehrát chybu e(n)" },
] as const;

export function BlockDiagram({
  params,
  uploadedFileName,
  uploadError,
  onChange,
  onFileUpload,
  onToggleDither,
  onToggleNoiseShaping,
  onPlay,
  onStop,
}: BlockDiagramProps) {
  const svgClasses = [
    "block-diagram__svg",
    params.ditherType !== "none" && "is-dither-active",
    params.noiseShapingType !== "none" && "is-ns-active",
  ]
    .filter(Boolean)
    .join(" ");

  const isGenerated = ["sine", "square", "triangle"].includes(
    params.signalType,
  );

  return (
    <section className="block-diagram">
      <div className="block-diagram__header">
        <h2 className="block-diagram__title">Blokové schéma</h2>
        <span className="block-diagram__hint">
          Parametry lze měnit přímo v blocích, kliknutím na d(n) nebo H(z) větev
          zapnete/vypnete.
        </span>
      </div>

      <BlockDiagramSvg
        signalType={params.signalType}
        ditherType={params.ditherType}
        noiseShapingType={params.noiseShapingType}
        bitDepth={params.bitDepth}
        uploadedFileName={uploadedFileName}
        className={svgClasses}
        onChange={onChange}
        onToggleDither={onToggleDither}
        onToggleNoiseShaping={onToggleNoiseShaping}
      />

      <div className="block-diagram__controls">
        <div className="block-diagram__row">
          {isGenerated && (
            <label className="block-diagram__field">
              <span>
                Frekvence: <strong>{params.frequency} Hz</strong>
              </span>
              <input
                type="range"
                min={50}
                max={2000}
                step={10}
                value={params.frequency}
                onChange={(e) =>
                  onChange({ frequency: Number(e.target.value) })
                }
              />
            </label>
          )}

          <label className="block-diagram__field">
            <span>
              {isGenerated ? "Amplituda:" : "Zesílení vstupu:"}{" "}
              <strong>{params.amplitude.toFixed(1)}</strong>
            </span>
            <input
              type="range"
              min={0.1}
              max={isGenerated ? 1 : 4}
              step={0.1}
              value={params.amplitude}
              onChange={(e) => onChange({ amplitude: Number(e.target.value) })}
            />
          </label>
        </div>

        {params.signalType === "upload" && (
          <div className="block-diagram__row">
            <input
              type="file"
              accept=".wav,audio/wav,audio/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onFileUpload(file);
                e.target.value = ""; // resetuje input, aby se dal nahrát stejný soubor znovu
              }}
            />
            {uploadedFileName && (
              <span className="block-diagram__file-name">
                Načteno: {uploadedFileName}
              </span>
            )}
            {uploadError && (
              <span className="block-diagram__error" role="alert">
                {uploadError}
              </span>
            )}
          </div>
        )}

        <div className="block-diagram__row">
          {PLAY_BUTTONS.map(({ signal, label }) => (
            <button
              key={signal}
              type="button"
              className="block-diagram__btn"
              onClick={() => onPlay(signal)}
            >
              {label}
            </button>
          ))}
          <button type="button" className="block-diagram__btn" onClick={onStop}>
            ■ Stop
          </button>
        </div>
      </div>
    </section>
  );
}
