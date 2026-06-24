import { useMemo } from "react";
import { useEditorStore } from "../store/editorStore";

interface InspectorPanelProps {
  selectedItemId: string | null;
}

export default function InspectorPanel({ selectedItemId }: InspectorPanelProps) {
  const selectedItem = useEditorStore((state) => state.canvasItems.find((item) => item.id === selectedItemId));
  const updateCanvasItem = useEditorStore((state) => state.updateCanvasItem);
  const addTextLayer = useEditorStore((state) => state.addTextLayer);

  const content = useMemo(() => {
    if (!selectedItem) return null;
    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-slate-950/80 p-4">
          <h3 className="mb-2 text-lg font-semibold text-white">Layer details</h3>
          <div className="grid gap-4 text-sm text-slate-300">
            <div>
              <label className="mb-1 block uppercase tracking-[0.32em] text-slate-500">Position</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={selectedItem.x}
                  onChange={(e) => updateCanvasItem(selectedItem.id, { x: Number(e.target.value) })}
                  className="rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400"
                />
                <input
                  type="number"
                  value={selectedItem.y}
                  onChange={(e) => updateCanvasItem(selectedItem.id, { y: Number(e.target.value) })}
                  className="rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block uppercase tracking-[0.32em] text-slate-500">Size</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={selectedItem.width}
                  onChange={(e) => updateCanvasItem(selectedItem.id, { width: Number(e.target.value) })}
                  className="rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400"
                />
                <input
                  type="number"
                  value={selectedItem.height}
                  onChange={(e) => updateCanvasItem(selectedItem.id, { height: Number(e.target.value) })}
                  className="rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400"
                />
              </div>
            </div>
            {selectedItem.type === "text" && (
              <>
                <div>
                  <label className="mb-1 block uppercase tracking-[0.32em] text-slate-500">Text</label>
                  <textarea
                    value={selectedItem.text}
                    onChange={(e) => updateCanvasItem(selectedItem.id, { text: e.target.value })}
                    className="min-h-[100px] w-full rounded-3xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block uppercase tracking-[0.32em] text-slate-500">Font size</label>
                  <input
                    type="range"
                    min={16}
                    max={72}
                    value={selectedItem.fontSize}
                    onChange={(e) => updateCanvasItem(selectedItem.id, { fontSize: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block uppercase tracking-[0.32em] text-slate-500">Font color</label>
                  <input
                    type="color"
                    value={selectedItem.color}
                    onChange={(e) => updateCanvasItem(selectedItem.id, { color: e.target.value })}
                    className="h-11 w-full appearance-none rounded-3xl border border-slate-700 bg-slate-900 p-1"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }, [selectedItem, updateCanvasItem]);

  return (
    <aside className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-4 shadow-xl shadow-slate-950/20">
      <div className="mb-4">
        <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Inspector</p>
        <h2 className="text-xl font-semibold text-white">Details</h2>
      </div>

      {content ?? (
        <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-950/70 p-6 text-center text-slate-400">
          <p className="mb-3 font-medium text-white">No item selected</p>
          <p className="text-sm text-slate-500">Select a canvas layer to edit positioning, size, or text properties.</p>
          <button onClick={addTextLayer} className="mt-4 rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400">
            Add text layer
          </button>
        </div>
      )}
    </aside>
  );
}
