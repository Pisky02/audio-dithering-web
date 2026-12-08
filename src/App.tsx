import { useEffect, useMemo, useRef, useState } from "react";
import {
  loadAudioFile,
  loadAudioFromUrl,
  type DecodedAudio,
} from "./audio/audioLoader.ts";
import { playAudio, stopAudio } from "./audio/audioPlayer.ts";
import type { DitherType } from "./audio/blocks/ditherGenerator.ts";
import type { NoiseShapingType } from "./audio/blocks/noiseShaper.ts";
import {
  runSignalProcessor,
  type DspParameters,
} from "./audio/signalProcessor.ts";
import { BlockDiagram } from "./components/BlockDiagram.tsx";
import { Graphs } from "./components/Graphs.tsx";

const DEFAULT_PARAMS: DspParameters = {
  signalType: "sine",
  frequency: 440,
  amplitude: 0.7,
  sampleRate: 44100,
  bitDepth: 4,
  ditherType: "none",
  noiseShapingType: "none",
};

function App() {
  const [params, setParams] = useState<DspParameters>(DEFAULT_PARAMS);
  const [exampleAudio, setExampleAudio] = useState<DecodedAudio | null>(null);
  const [uploadedAudio, setUploadedAudio] = useState<DecodedAudio | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const lastDither = useRef<Exclude<DitherType, "none">>("rpdf");
  const lastNs = useRef<Exclude<NoiseShapingType, "none">>("first-order");

  useEffect(() => {
    loadAudioFromUrl(`${import.meta.env.BASE_URL}example.wav`, "example.wav")
      .then(setExampleAudio)
      .catch((error) =>
        console.error("Chyba při načítání example.wav:", error),
      );
  }, []);

  const dspData = useMemo(() => {
    return runSignalProcessor(params, exampleAudio, uploadedAudio);
  }, [params, exampleAudio, uploadedAudio]);

  const updateParams = (updated: Partial<DspParameters>) => {
    if (updated.ditherType && updated.ditherType !== "none")
      lastDither.current = updated.ditherType;
    if (updated.noiseShapingType && updated.noiseShapingType !== "none")
      lastNs.current = updated.noiseShapingType;
    setParams((previous) => {
      const next = { ...previous, ...updated };
      if (updated.signalType && updated.signalType !== previous.signalType) {
        const isAudio =
          updated.signalType === "example" || updated.signalType === "upload";
        next.amplitude = isAudio ? 1 : 0.7;
      }
      return next;
    });
  };

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    try {
      const decoded = await loadAudioFile(file);
      setUploadedAudio(decoded);
      updateParams({ signalType: "upload" });
    } catch (error) {
      const message =
        error instanceof Error
          ? `Soubor se nepodařilo načíst: ${error.message}`
          : "Soubor se nepodařilo načíst.";
      console.error(message, error);
      setUploadError(message);
    }
  };

  const toggleDither = () =>
    updateParams({
      ditherType: params.ditherType === "none" ? lastDither.current : "none",
    });

  const toggleNoiseShaping = () =>
    updateParams({
      noiseShapingType:
        params.noiseShapingType === "none" ? lastNs.current : "none",
    });

  return (
    <main>
      <BlockDiagram
        params={params}
        uploadedFileName={uploadedAudio?.name ?? null}
        uploadError={uploadError}
        onChange={updateParams}
        onFileUpload={handleFileUpload}
        onToggleDither={toggleDither}
        onToggleNoiseShaping={toggleNoiseShaping}
        onPlay={(signal) => playAudio(dspData[signal], dspData.sampleRate)}
        onStop={stopAudio}
      />
      <Graphs
        input={dspData.input}
        output={dspData.output}
        error={dspData.error}
        sampleRate={dspData.sampleRate}
        signalType={params.signalType}
        frequency={params.frequency}
        inputSpectrum={dspData.inputSpectrum}
        outputSpectrum={dspData.outputSpectrum}
        errorSpectrum={dspData.errorSpectrum}
      />
    </main>
  );
}

export default App;
