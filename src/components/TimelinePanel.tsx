import { useMemo, useState, type MouseEvent } from "react";
import { useEditorStore } from "../store/editorStore";
import { TimelineClip } from "../types";

const trackColors = ["bg-emerald-500/20", "bg-sky-500/20", "bg-violet-500/20"];

export default function TimelinePanel() {
  const timelineClips = useEditorStore((state) => state.timelineClips);
  const assets = useEditorStore((state) => state.assets);
  const selectedClipIds = useEditorStore((state) => state.selectedClipIds);
  const setPlayhead = useEditorStore((state) => state.setPlayhead);
  const playhead = useEditorStore((state) => state.playhead);
  const isPlaying = useEditorStore((state) => state.isPlaying);
  const timelineZoom = useEditorStore((state) => state.timelineZoom);
  const snapGrid = useEditorStore((state) => state.snapGrid);
  const togglePlay = useEditorStore((state) => state.togglePlay);
  const updateTimelineClip = useEditorStore((state) => state.updateTimelineClip);
  const toggleClipSelection = useEditorStore((state) => state.toggleClipSelection);
  const clearClipSelection = useEditorStore((state) => state.clearClipSelection);
  const splitClipAtPlayhead = useEditorStore((state) => state.splitClipAtPlayhead);
  const trimClipStart = useEditorStore((state) => state.trimClipStart);
  const trimClipEnd = useEditorStore((state) => state.trimClipEnd);
  const setZoom = useEditorStore((state) => state.setZoom);

  const [draggingClip, setDraggingClip] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  const timelineRange = useMemo(() => {
    const maxEnd = timelineClips.reduce((max, clip) => Math.max(max, clip.start + clip.duration), 0);
    return Math.max(20, Math.ceil(maxEnd / 5) * 5);
  }, [timelineClips]);

  const getAsset = (assetId: string) => assets.find((asset) => asset.id === assetId);

  const snap = (value: number) => Math.round(value / snapGrid) * snapGrid;

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>, clip: TimelineClip) => {
    event.stopPropagation();
    setDraggingClip(clip.id);
    setDragOffset(event.clientX - clip.start * 12 * timelineZoom);
    toggleClipSelection(clip.id, event.shiftKey || event.ctrlKey || event.metaKey);
  };

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!draggingClip) return;
    const nextStart = Math.max(0, snap(Math.round((event.clientX - dragOffset) / (12 * timelineZoom))));
    updateTimelineClip(draggingClip, { start: nextStart });
  };

  const handleMouseUp = () => setDraggingClip(null);

  const handleBackgroundClick = () => clearClipSelection();

  const zoomStep = 0.2;
  const zoomLevels = [0.6, 0.8, 1, 1.2, 1.5, 1.8, 2];

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/90 p-4 shadow-xl shadow-slate-950/30">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Timeline</p>
          <h2 className="text-xl font-semibold text-white">Sequence</h2>
        </div>
        <div className="rounded-2xl bg-slate-800 px-3 py-2 text-sm text-slate-200">
          Drag clips horizontally to reposition them.
        </div>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-slate-800 bg-slate-950/80 p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span>Zoom</span>
            <div className="flex items-center gap-1 rounded-2xl bg-slate-800 p-1">
              {zoomLevels.map((level) => (
                <button
                  key={level}
                  onClick={() => setZoom(level)}
                  className={`rounded-2xl px-3 py-1 text-xs transition ${timelineZoom === level ? "bg-emerald-500 text-slate-950" : "bg-slate-900 text-slate-300 hover:bg-slate-800"}`}
                >
                  {level}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Shortcut:</span>
            <span className="rounded-full bg-slate-800 px-2 py-1">Space</span>
            <span className="rounded-full bg-slate-800 px-2 py-1">Cmd/Ctrl+Z</span>
            <span className="rounded-full bg-slate-800 px-2 py-1">Delete</span>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-[repeat(8,minmax(0,1fr))] gap-1 text-[10px] text-slate-500">
          {Array.from({ length: Math.max(8, timelineRange / 5) }, (_, index) => (
            <div key={index} className="min-w-[56px] border-r border-slate-800 py-2 text-center">{index * 5}s</div>
          ))}
        </div>

        <div
          className="space-y-3"
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={handleBackgroundClick}
        >
          {[0, 1, 2].map((trackIndex) => (
            <div key={trackIndex} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.32em] text-slate-500">
                <span>Track {trackIndex + 1}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    className="rounded-2xl bg-slate-800 px-2 py-1 text-[10px] text-slate-300 hover:bg-slate-700"
                    onClick={() => setPlayhead(playhead + 1)}
                  >
                    +1s
                  </button>
                  <button
                    type="button"
                    className="rounded-2xl bg-slate-800 px-2 py-1 text-[10px] text-slate-300 hover:bg-slate-700"
                    onClick={() => setPlayhead(Math.max(0, playhead - 1))}
                  >
                    -1s
                  </button>
                </div>
              </div>
              <div className="relative h-24 overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/80">
                <div className="absolute inset-y-0 left-0 w-full bg-[repeating-linear-gradient(90deg,rgba(148,163,184,.12),rgba(148,163,184,.12)_1px,transparent_1px,transparent_60px)]" style={{ transform: `scaleX(${timelineZoom})`, transformOrigin: 'left' }} />
                <div className="pointer-events-none absolute inset-y-0 left-0 w-full bg-gradient-to-r from-slate-950/0 via-slate-950/60 to-slate-950/0" />
                {timelineClips
                  .filter((clip) => clip.track === trackIndex)
                  .map((clip) => {
                    const asset = getAsset(clip.assetId);
                    const isSelected = selectedClipIds.includes(clip.id);
                    return (
                      <div
                        key={clip.id}
                        className={`absolute top-4 h-14 overflow-hidden rounded-3xl border p-3 text-xs text-slate-100 shadow-lg shadow-slate-950/40 ${trackColors[trackIndex % trackColors.length]} ${isSelected ? "border-emerald-400" : "border-slate-700"}`}
                        style={{ left: clip.start * 12 * timelineZoom, width: clip.duration * 12 * timelineZoom }}
                        onMouseDown={(event) => handleMouseDown(event, clip)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold truncate">{asset?.name || "Clip"}</span>
                          <span className="rounded-full bg-slate-950/80 px-2 py-1 text-[10px] text-slate-300">{clip.duration}s</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-300">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              splitClipAtPlayhead(clip.id);
                            }}
                            className="rounded-2xl bg-slate-800 px-2 py-1 hover:bg-slate-700"
                          >
                            Split
                          </button>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                trimClipStart(clip.id, snapGrid);
                              }}
                              className="rounded-2xl bg-slate-800 px-2 py-1 hover:bg-slate-700"
                            >
                              Trim←
                            </button>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                trimClipEnd(clip.id, snapGrid);
                              }}
                              className="rounded-2xl bg-slate-800 px-2 py-1 hover:bg-slate-700"
                            >
                              Trim→
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-emerald-400"
                  style={{ left: playhead * 12 * timelineZoom }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
