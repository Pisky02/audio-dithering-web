import { useState } from "react";
import type { DspParameters, SignalType } from "../audio/signalProcessor.ts";
import type { DitherType } from "../audio/blocks/ditherGenerator.ts";
import type { NoiseShapingType } from "../audio/blocks/noiseShaper.ts";
import "./BlockDiagramSVG.css";

interface SvgProps {
  signalType: SignalType;
  ditherType: DitherType;
  noiseShapingType: NoiseShapingType;
  bitDepth: number;
  uploadedFileName: string | null;
  className: string;
  onChange: (updated: Partial<DspParameters>) => void;
  onToggleDither: () => void;
  onToggleNoiseShaping: () => void;
}

function Markers() {
  return (
    <defs>
      {(["main", "dither", "ns"] as const).map((kind) => (
        <marker
          key={kind}
          id={`arrow-${kind}`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path
            d="M 0 1 L 10 5 L 0 9 z"
            className={`diagram-arrow-${kind}`}
          />{" "}
        </marker>
      ))}
    </defs>
  );
}

interface SumNodeProps {
  cx: number;
  cy: number;
  circleClass: string;
  onClick: () => void;
}

function SumNode({ cx, cy, circleClass, onClick }: SumNodeProps) {
  return (
    <g onClick={onClick} className="diagram-clickable">
      <circle cx={cx} cy={cy} r={14} className={circleClass} />
      <line
        x1={cx - 8}
        y1={cy}
        x2={cx + 8}
        y2={cy}
        className="diagram-sum-cross"
      />
      <line
        x1={cx}
        y1={cy - 8}
        x2={cx}
        y2={cy + 8}
        className="diagram-sum-cross"
      />
    </g>
  );
}

interface InputBlockProps {
  signalType: SignalType;
  uploadedFileName: string | null;
  onChange: (updated: Partial<DspParameters>) => void;
}

function InputBlock({
  signalType,
  uploadedFileName,
  onChange,
}: InputBlockProps) {
  return (
    <g>
      <rect
        x="8"
        y="56"
        width="108"
        height="66"
        rx="6"
        className="diagram-input-box"
      />
      <text x="62" y="76" textAnchor="middle" className="diagram-label-main">
        x(n)
      </text>
      <foreignObject x="14" y="84" width="96" height="28">
        <select
          aria-label="Vstupní signál"
          className="diagram-select"
          value={signalType}
          onChange={(e) =>
            onChange({ signalType: e.target.value as SignalType })
          }
        >
          <option value="sine">Sinus</option>
          <option value="triangle">Trojúhelník</option>
          <option value="square">Obdélník</option>
          <option value="example">example.wav</option>
          <option value="upload">{uploadedFileName ?? "Nahrané WAV"}</option>
        </select>
      </foreignObject>
    </g>
  );
}

interface QuantizerBlockProps {
  bitDepth: number;
  onChange: (updated: Partial<DspParameters>) => void;
}

function QuantizerBlock({ bitDepth, onChange }: QuantizerBlockProps) {
  const [inputValue, setInputValue] = useState(String(bitDepth));
  const handleChange = () => {
    const newValue = Number(inputValue);

    if (inputValue.trim() === "" || !Number.isFinite(newValue)) {
      setInputValue(String(bitDepth));
      return;
    }

    const nextBitDepth = Math.min(16, Math.max(1, Math.round(newValue)));
    setInputValue(String(nextBitDepth));
    onChange({ bitDepth: nextBitDepth });
  };

  return (
    <g>
      <rect
        x="396"
        y="56"
        width="92"
        height="66"
        rx="6"
        className="diagram-quantizer-box"
      />
      <text
        x="442"
        y="77"
        textAnchor="middle"
        className="diagram-quantizer-title"
      >
        Q
      </text>
      <foreignObject x="403" y="84" width="75" height="28">
        <input
          type="number"
          min={1}
          max={16}
          step={1}
          value={inputValue}
          className="diagram-select"
          aria-label="Bitová hloubka"
          onChange={(e) => setInputValue(e.target.value)}
          onBlur={handleChange}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            }
          }}
        />
      </foreignObject>
    </g>
  );
}

interface DitherBranchProps {
  ditherType: DitherType;
  onChange: (updated: Partial<DspParameters>) => void;
  onToggle: () => void;
}

function DitherBranch({ ditherType, onChange, onToggle }: DitherBranchProps) {
  return (
    <g onClick={onToggle} className="diagram-clickable">
      <rect
        x="260"
        y="6"
        width="120"
        height="50"
        rx="6"
        className="diagram-dither-box"
      />
      <text x="320" y="22" textAnchor="middle" className="diagram-dither-text">
        d(n)
      </text>
      <foreignObject
        x="268"
        y="28"
        width="104"
        height="26"
        onClick={(e) => e.stopPropagation()}
      >
        <select
          aria-label="Typ ditheringu"
          className="diagram-select diagram-select--dither"
          value={ditherType}
          onChange={(e) =>
            onChange({ ditherType: e.target.value as DitherType })
          }
        >
          <option value="none">Vypnuto</option>
          <option value="rpdf">RPDF</option>
          <option value="tpdf">TPDF</option>
        </select>
      </foreignObject>
      <line
        x1="320"
        y1="56"
        x2="320"
        y2="74"
        className="diagram-dither-line"
        markerEnd="url(#arrow-dither)"
      />
    </g>
  );
}

interface NoiseShapingBranchProps {
  noiseShapingType: NoiseShapingType;
  onChange: (updated: Partial<DspParameters>) => void;
  onToggle: () => void;
}

function NoiseShapingBranch({
  noiseShapingType,
  onChange,
  onToggle,
}: NoiseShapingBranchProps) {
  return (
    <g onClick={onToggle} className="diagram-clickable">
      <circle cx="255" cy="90" r="4" className="diagram-ns-dot" />
      <polyline
        points="255,90 255,175 425,175"
        className="diagram-ns-line"
        markerEnd="url(#arrow-ns)"
      />
      <text x="414" y="167" className="diagram-ns-minus">
        −
      </text>

      <circle cx="555" cy="90" r="4" className="diagram-ns-dot" />
      <polyline
        points="555,90 555,175 457,175"
        className="diagram-ns-line"
        markerEnd="url(#arrow-ns)"
      />

      <circle cx="441" cy="175" r="14" className="diagram-ns-sum" />
      <line x1="433" y1="175" x2="449" y2="175" className="diagram-ns-cross" />
      <line x1="441" y1="167" x2="441" y2="183" className="diagram-ns-cross" />

      <polyline
        points="441,189 441,262 384,262"
        className="diagram-ns-line"
        markerEnd="url(#arrow-ns)"
      />
      <text x="453" y="232" className="diagram-ns-error-label">
        e(n)
      </text>

      <rect
        x="260"
        y="232"
        width="122"
        height="60"
        rx="6"
        className="diagram-ns-box"
      />
      <text x="321" y="251" textAnchor="middle" className="diagram-ns-box-text">
        H(z)
      </text>
      <foreignObject
        x="268"
        y="257"
        width="106"
        height="28"
        onClick={(e) => e.stopPropagation()}
      >
        <select
          aria-label="Typ noise shapingu"
          className="diagram-select diagram-select--ns"
          value={noiseShapingType}
          onChange={(e) =>
            onChange({ noiseShapingType: e.target.value as NoiseShapingType })
          }
        >
          <option value="none">Vypnuto</option>
          <option value="first-order">1. řád</option>
          <option value="second-order">2. řád</option>
          <option value="psychoacoustic">psychoakustický</option>
        </select>
      </foreignObject>

      <polyline
        points="260,262 190,262 190,106"
        className="diagram-ns-line"
        markerEnd="url(#arrow-ns)"
      />
      <text x="173" y="118" className="diagram-ns-minus">
        −
      </text>
    </g>
  );
}

export function BlockDiagramSvg({
  signalType,
  ditherType,
  noiseShapingType,
  bitDepth,
  uploadedFileName,
  className,
  onChange,
  onToggleDither,
  onToggleNoiseShaping,
}: SvgProps) {
  return (
    <svg
      viewBox="0 0 730 315"
      className={className}
      role="img"
      aria-label="Blokové schéma kvantizéru s ditherem a noise shapingem"
    >
      <Markers />

      {/* hlavní dopředná větev x(n) → y(n) */}
      <InputBlock {...{ signalType, uploadedFileName, onChange }} />
      <line
        x1="116"
        y1="90"
        x2="174"
        y2="90"
        className="diagram-line-main"
        markerEnd="url(#arrow-main)"
      />
      <>
        <SumNode
          cx={190}
          cy={90}
          circleClass="diagram-sum-ns"
          onClick={onToggleNoiseShaping}
        />
        <line
          x1="204"
          y1="90"
          x2="304"
          y2="90"
          className="diagram-line-main"
          markerEnd="url(#arrow-main)"
        />
        <SumNode
          cx={320}
          cy={90}
          circleClass="diagram-sum-dither"
          onClick={onToggleDither}
        />
        <line
          x1="334"
          y1="90"
          x2="394"
          y2="90"
          className="diagram-line-main"
          markerEnd="url(#arrow-main)"
        />
      </>

      <QuantizerBlock {...{ bitDepth, onChange }} />
      <line
        x1="488"
        y1="90"
        x2="635"
        y2="90"
        className="diagram-line-main"
        markerEnd="url(#arrow-main)"
      />
      <circle cx="643" cy="90" r="4" className="diagram-endpoint" />
      <text x="656" y="95" className="diagram-label-main">
        y(n)
      </text>

      <DitherBranch
        {...{
          ditherType,
          onChange,
          onToggle: onToggleDither,
        }}
      />
      <NoiseShapingBranch
        {...{
          noiseShapingType,
          onChange,
          onToggle: onToggleNoiseShaping,
        }}
      />
    </svg>
  );
}
