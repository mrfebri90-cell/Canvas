import { useEffect, useMemo, useRef, useState } from "react";
import { createFFmpeg, fetchFile, type FFmpeg } from "@ffmpeg/ffmpeg";
import { useEditorStore } from "./store/editorStore";
import AssetLibrary from "./components/AssetLibrary";
import CanvasArea from "./components/CanvasArea";
import TimelinePanel from "./components/TimelinePanel";
import InspectorPanel from "./components/InspectorPanel";

const fileTypes = "video/*,image/*,audio/*";

function App() {
  const addAssets = useEditorStore((state) => state.addAssets);
  const loadProject = useEditorStore((state) => state.loadProject);
  const saveProject = useEditorStore((state) => state.saveProject);
  const resetProject = useEditorStore((state) => state.resetProject);
  const selectedItemId = useEditorStore((state) => state.selectedItemId);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const togglePlay = useEditorStore((state) => state.togglePlay);
  const isPlaying = useEditorStore((state) => state.isPlaying);
  const deleteSelectedClips = useEditorStore((state) => state.deleteSelectedClips);
  const nudgeSelectedClips = useEditorStore((state) => state.nudgeSelectedClips);
  const snapGrid = useEditorStore((state) => state.snapGrid);
  const advancePlayhead = useEditorStore((state) => state.advancePlayhead);
  const canUndo = useEditorStore((state) => state.canUndo);
  const canRedo = useEditorStore((state) => state.canRedo);
  const playhead = useEditorStore((state) => state.playhead);
  const timelineClips = useEditorStore((state) => state.timelineClips);
  const assets = useEditorStore((state) => state.assets);
  const project = useEditorStore((state) => ({ assets: state.assets, canvasItems: state.canvasItems, timelineClips: state.timelineClips }));

  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<FFmpeg | null>(null);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [videoResolution, setVideoResolution] = useState("720p");
  const [exportProgress, setExportProgress] = useState(0);
  const [exportState, setExportState] = useState<"idle" | "running" | "success" | "error">("idle");
  const [exportError, setExportError] = useState<string | null>(null);

  const loadFfmpeg = async () => {
    if (ffmpegLoaded && videoRef.current) return videoRef.current;
    try {
      setExportState("running");
      const engine = createFFmpeg({
        log: false,
        progress: (progress) => {
          setExportProgress(Math.round((progress.ratio || 0) * 100));
        },
      });
      await engine.load();
      videoRef.current = engine;
      setFfmpegLoaded(true);
      setExportState("idle");
      return engine;
    } catch (error) {
      setExportState("error");
      setExportError("Unable to load FFmpeg runtime.");
      console.error(error);
      return null;
    }
  };

  const buildVideo = async () => {
    const engine = await loadFfmpeg();
    if (!engine) return;

    if (timelineClips.length === 0) {
      setExportState("error");
      setExportError("No clips available for export.");
      return;
    }

    try {
      setExportState("running");
      setExportError(null);
      setExportProgress(0);

      const resolutions = {
        "720p": { width: 1280, height: 720 },
        "1080p": { width: 1920, height: 1080 },
      };
      const { width, height } = resolutions[videoResolution as keyof typeof resolutions];

      const concatList: string[] = [];
      const fileNames: string[] = [];

      for (const [index, clip] of timelineClips.entries()) {
        const asset = assets.find((item) => item.id === clip.assetId);
        if (!asset || asset.type !== "video") continue;
        const inputName = `input${index}.mp4`;
        engine.FS("writeFile", inputName, await fetchFile(asset.src));
        fileNames.push(inputName);
        concatList.push(`file ${inputName}`);
      }

      if (concatList.length === 0) {
        setExportState("error");
        setExportError("No video clips found to export.");
        return;
      }

      const concatFile = "concat.txt";
      engine.FS("writeFile", concatFile, new TextEncoder().encode(concatList.join("\n")));
      const outputName = `output-${videoResolution}.mp4`;

      await engine.run(
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        concatFile,
        "-vf",
        `scale=${width}:${height}`,
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "23",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        outputName
      );

      const data = engine.FS("readFile", outputName);
      const blob = new Blob([data.buffer], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `canvas-export-${videoResolution}.mp4`;
      anchor.click();
      URL.revokeObjectURL(url);
      setExportState("success");
    } catch (error) {
      setExportState("error");
      setExportError("Export failed. Please try again.");
      console.error(error);
    }
  };

  const handleLoadProject = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      loadProject(data);
    } catch (error) {
      console.error(error);
    }
    event.target.value = "";
  };

  const projectStats = useMemo(() => ({
    assets: project.assets.length,
    canvas: project.canvasItems.length,
    clips: project.timelineClips.length,
  }), [project]);

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      }
      if (event.key === "Delete") {
        deleteSelectedClips();
      }
      if (event.key === " ") {
        event.preventDefault();
        togglePlay();
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        nudgeSelectedClips("left", snapGrid);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        nudgeSelectedClips("right", snapGrid);
      }
    };

    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, [undo, redo, deleteSelectedClips, togglePlay, nudgeSelectedClips, snapGrid]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      advancePlayhead(0.2);
    }, 200);
    return () => {
      window.clearInterval(interval);
    };
  }, [isPlaying, advancePlayhead]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-[1600px] px-4 py-4">
        <header className="mb-4 flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl shadow-slate-950/40 backdrop-blur-sm md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Canvas</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Modern video editor</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Upload media, arrange clips, compose canvas layers, and save your project state.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button onClick={undo} disabled={!canUndo} className="rounded-2xl bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
              Undo
            </button>
            <button onClick={redo} disabled={!canRedo} className="rounded-2xl bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
              Redo
            </button>
            <button onClick={() => togglePlay()} className="rounded-2xl bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-700">
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button onClick={deleteSelectedClips} className="rounded-2xl bg-rose-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-rose-400">
              Delete clip
            </button>
            <button onClick={buildVideo} disabled={exportState === "running"} className="rounded-2xl bg-blue-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50">
              {exportState === "running" ? "Rendering..." : "Export MP4"}
            </button>
            <label className="rounded-2xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-100 transition hover:border-slate-500">
              Resolution
              <select
                value={videoResolution}
                onChange={(event) => setVideoResolution(event.target.value)}
                className="ml-2 rounded-2xl bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none"
              >
                <option value="720p">720p</option>
                <option value="1080p">1080p</option>
              </select>
            </label>
            <button onClick={() => saveProject()} className="rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400">
              Save project
            </button>
            <button onClick={() => resetProject()} className="rounded-2xl border border-slate-700 px-4 py-3 text-sm text-slate-100 transition hover:border-slate-500">
              New project
            </button>
            <label className="cursor-pointer rounded-2xl border border-slate-700 px-4 py-3 text-sm text-slate-100 transition hover:border-slate-500">
              Load project
              <input ref={inputRef} onChange={handleLoadProject} accept="application/json" type="file" className="hidden" />
            </label>
          </div>
        </header>

        <div className="grid gap-4 xl:grid-cols-[320px_1fr_320px]">
          <AssetLibrary onAddAssets={addAssets} projectStats={projectStats} />
          <CanvasArea />
          <InspectorPanel selectedItemId={selectedItemId} />
        </div>
      </div>
      <div className="mx-auto mt-4 max-w-[1600px] px-4 pb-8">
        <div className="mb-4 rounded-3xl border border-slate-800 bg-slate-900/80 p-4 text-sm text-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-slate-300">Export status: <span className="font-semibold text-white">{exportState}</span></p>
              {exportState === "running" && <p className="text-slate-400">Progress: {exportProgress}%</p>}
              {exportState === "error" && <p className="text-rose-300">{exportError}</p>}
              {exportState === "success" && <p className="text-emerald-300">Download should start automatically.</p>}
            </div>
            <div className="rounded-2xl bg-slate-800 px-4 py-2 text-slate-300">Background export with FFmpeg.wasm</div>
          </div>
        </div>
        <TimelinePanel />
      </div>
    </div>
  );
}

export default App;
