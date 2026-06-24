import { useMemo, useState } from "react";
import { useEditorStore } from "../store/editorStore";
import { Asset, CanvasItem } from "../types";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export default function CanvasArea() {
  const assets = useEditorStore((state) => state.assets);
  const canvasItems = useEditorStore((state) => state.canvasItems);
  const selectedItemId = useEditorStore((state) => state.selectedItemId);
  const selectItem = useEditorStore((state) => state.selectItem);
  const updateCanvasItem = useEditorStore((state) => state.updateCanvasItem);
  const deleteCanvasItem = useEditorStore((state) => state.deleteCanvasItem);

  const [dragging, setDragging] = useState<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const [resizing, setResizing] = useState<{ id: string; startX: number; startY: number; startWidth: number; startHeight: number } | null>(null);

  const selectedItem = useMemo(() => canvasItems.find((item) => item.id === selectedItemId), [canvasItems, selectedItemId]);

  const getAsset = (assetId: string) => assets.find((asset) => asset.id === assetId);

  const startDrag = (event: React.MouseEvent<HTMLDivElement>, item: CanvasItem) => {
    event.stopPropagation();
    selectItem(item.id);
    setDragging({ id: item.id, offsetX: event.clientX - item.x, offsetY: event.clientY - item.y });
  };

  const startResize = (event: React.MouseEvent<HTMLDivElement>, item: CanvasItem) => {
    event.stopPropagation();
    selectItem(item.id);
    setResizing({ id: item.id, startX: event.clientX, startY: event.clientY, startWidth: item.width, startHeight: item.height });
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      updateCanvasItem(dragging.id, {
        x: clamp(event.clientX - dragging.offsetX, 0, 1000),
        y: clamp(event.clientY - dragging.offsetY, 0, 600),
      });
    }
    if (resizing) {
      updateCanvasItem(resizing.id, {
        width: Math.max(80, resizing.startWidth + event.clientX - resizing.startX),
        height: Math.max(60, resizing.startHeight + event.clientY - resizing.startY),
      });
    }
  };

  const handlePointerUp = () => {
    setDragging(null);
    setResizing(null);
  };

  const canvasClasses = "relative h-[560px] overflow-hidden rounded-[32px] border border-slate-800 bg-slate-950/80 p-4 shadow-xl shadow-slate-950/50";

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between rounded-3xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl shadow-slate-950/20">
        <div>
          <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Canvas</p>
          <h2 className="text-xl font-semibold text-white">Preview</h2>
        </div>
        <div className="rounded-2xl bg-slate-800 px-3 py-2 text-sm text-slate-200">
          Click, drag, resize, and arrange objects.
        </div>
      </div>

      <div
        className={canvasClasses}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClick={() => selectItem(null)}
      >
        <div className="absolute inset-0 overflow-hidden rounded-[28px] border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950/40">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-slate-700/40" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-slate-700/40" />
          <div className="pointer-events-none absolute inset-0 grid grid-cols-12">
            {Array.from({ length: 12 }, (_, index) => (
              <div key={index} className="border-r border-slate-800/60" />
            ))}
          </div>
        </div>

        {canvasItems.map((item) => {
          const asset = getAsset(item.assetId);
          const isSelected = selectedItemId === item.id;
          return (
            <div
              key={item.id}
              className="absolute"
              style={{ left: item.x, top: item.y, width: item.width, height: item.height }}
            >
              <div
                className={`relative h-full w-full overflow-hidden rounded-3xl border ${isSelected ? "border-emerald-400" : "border-slate-800"} bg-slate-950/90 shadow-2xl shadow-slate-950/20 transition`}
                onMouseDown={(event) => startDrag(event, item)}
              >
                {item.type === "image" && asset ? (
                  <img src={asset.src} alt={asset.name} className="h-full w-full object-cover" />
                ) : item.type === "video" && asset ? (
                  <video src={asset.src} className="h-full w-full object-cover" muted loop />
                ) : item.type === "audio" ? (
                  <div className="flex h-full items-center justify-center bg-slate-900 text-slate-300">
                    <span>Audio track</span>
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 bg-slate-900/80 p-3 text-slate-100">
                    <textarea
                      value={item.text}
                      readOnly
                      className="h-full w-full resize-none border-0 bg-transparent text-left text-white outline-none"
                      style={{ fontSize: item.fontSize, color: item.color }}
                    />
                  </div>
                )}

                {isSelected && (
                  <>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        deleteCanvasItem(item.id);
                      }}
                      className="absolute right-2 top-2 rounded-full bg-slate-900/90 px-2 py-1 text-xs font-semibold text-white shadow-lg shadow-slate-950/40"
                    >
                      Delete
                    </button>
                    <div
                      className="absolute right-1 bottom-1 h-5 w-5 cursor-se-resize rounded-full bg-emerald-400/90"
                      onMouseDown={(event) => startResize(event, item)}
                    />
                  </>
                )}
              </div>
            </div>
          );
        })}

        {canvasItems.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-center text-slate-500">
            <div>
              <p className="text-lg font-semibold text-slate-300">Drag assets onto the canvas to start.</p>
              <p className="mt-2 text-sm text-slate-500">Select a media item and move or resize it inside the preview area.</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
