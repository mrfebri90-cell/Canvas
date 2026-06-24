import { ChangeEvent } from "react";
import { useEditorStore } from "../store/editorStore";
import { Asset } from "../types";

interface AssetLibraryProps {
  onAddAssets: (files: FileList) => Promise<void>;
  projectStats: { assets: number; canvas: number; clips: number };
}

function getIcon(type: Asset["type"]) {
  switch (type) {
    case "video":
      return "🎥";
    case "audio":
      return "🎧";
    case "image":
      return "🖼️";
    default:
      return "📄";
  }
}

export default function AssetLibrary({ onAddAssets, projectStats }: AssetLibraryProps) {
  const assets = useEditorStore((state) => state.assets);
  const removeAsset = useEditorStore((state) => state.removeAsset);
  const addCanvasItem = useEditorStore((state) => state.addCanvasItem);
  const addTimelineClip = useEditorStore((state) => state.addTimelineClip);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;
    onAddAssets(files);
    event.target.value = "";
  };

  return (
    <aside className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-4 shadow-xl shadow-slate-950/20">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Assets</p>
          <h2 className="text-xl font-semibold text-white">Library</h2>
        </div>
        <label className="cursor-pointer rounded-2xl bg-slate-800 px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-700">
          Upload
          <input type="file" accept="video/*,image/*,audio/*" multiple hidden onChange={handleFileChange} />
        </label>
      </div>

      <div className="grid gap-3">
        <div className="space-y-2 rounded-3xl bg-slate-950/70 p-4">
          <p className="text-xs uppercase tracking-[0.32em] text-slate-500">Project overview</p>
          <div className="grid gap-2 text-sm text-slate-300">
            <p>Assets: <span className="text-white">{projectStats.assets}</span></p>
            <p>Canvas items: <span className="text-white">{projectStats.canvas}</span></p>
            <p>Timeline clips: <span className="text-white">{projectStats.clips}</span></p>
          </div>
        </div>

        <div className="rounded-3xl bg-slate-950/70 p-4">
          <p className="mb-3 text-xs uppercase tracking-[0.32em] text-slate-500">Library</p>
          <div className="space-y-3 max-h-[420px] overflow-y-auto scrollbar-thin pr-1">
            {assets.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-900/60 p-6 text-center text-slate-400">
                No assets yet. Upload files to begin.
              </div>
            ) : (
              assets.map((asset) => (
                <div key={asset.id} className="group rounded-3xl border border-slate-800 bg-slate-900/80 p-3 transition hover:border-slate-600">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800 text-lg">
                        {getIcon(asset.type)}
                      </div>
                      <div>
                        <p className="font-medium text-white">{asset.name}</p>
                        <p className="text-xs text-slate-500">{asset.type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 transition group-hover:opacity-100">
                      <button onClick={() => addTimelineClip(asset)} className="rounded-2xl bg-slate-800 px-3 py-2 text-xs text-slate-200 hover:bg-slate-700">
                        + Timeline
                      </button>
                      <button onClick={() => addCanvasItem(asset)} className="rounded-2xl bg-slate-800 px-3 py-2 text-xs text-slate-200 hover:bg-slate-700">
                        + Canvas
                      </button>
                      <button onClick={() => removeAsset(asset.id)} className="rounded-2xl bg-rose-500 px-3 py-2 text-xs text-slate-950 hover:bg-rose-400">
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
