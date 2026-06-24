import { create } from "zustand";
import { Asset, CanvasItem, ProjectState, TimelineClip, EditorState } from "../types";

const STORAGE_KEY = "canvas-video-editor-project";

const emptyProject: ProjectState = {
  assets: [],
  canvasItems: [],
  timelineClips: [],
  selectedItemId: null,
};

function createId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

const loadFromStorage = (): ProjectState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProject;
    return JSON.parse(raw) as ProjectState;
  } catch {
    return emptyProject;
  }
};

const createProjectSnapshot = (state: EditorState): ProjectState => ({
  assets: state.assets,
  canvasItems: state.canvasItems,
  timelineClips: state.timelineClips,
  selectedItemId: state.selectedItemId,
});

const persistProject = (project: ProjectState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export const useEditorStore = create<EditorState>((set, get) => ({
  ...loadFromStorage(),
  selectedClipIds: [],
  playhead: 0,
  isPlaying: false,
  timelineZoom: 1,
  snapGrid: 1,
  history: [],
  future: [],
  canUndo: false,
  canRedo: false,
  commitHistory: () => {
    set((state) => {
      const snapshot = createProjectSnapshot(state);
      return {
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
    });
  },
  toggleClipSelection: (clipId, multi = false) => {
    set((state) => {
      if (multi) {
        const selected = state.selectedClipIds.includes(clipId)
          ? state.selectedClipIds.filter((id) => id !== clipId)
          : [...state.selectedClipIds, clipId];
        return { selectedClipIds: selected };
      }
      return { selectedClipIds: [clipId] };
    });
  },
  clearClipSelection: () => set({ selectedClipIds: [] }),
  deleteSelectedClips: () => {
    set((state) => {
      if (state.selectedClipIds.length === 0) return state;
      const snapshot = createProjectSnapshot(state);
      const next: EditorState = {
        ...state,
        timelineClips: state.timelineClips.filter((clip) => !state.selectedClipIds.includes(clip.id)),
        selectedClipIds: [],
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  splitClipAtPlayhead: (clipId) => {
    set((state) => {
      const clip = state.timelineClips.find((item) => item.id === clipId);
      if (!clip) return state;
      const splitTime = clamp(state.playhead, clip.start + 0.5, clip.start + clip.duration - 0.5);
      if (splitTime <= clip.start || splitTime >= clip.start + clip.duration) return state;

      const first: TimelineClip = {
        ...clip,
        id: createId("clip"),
        duration: splitTime - clip.start,
      };
      const second: TimelineClip = {
        ...clip,
        id: createId("clip"),
        start: splitTime,
        duration: clip.start + clip.duration - splitTime,
      };
      const snapshot = createProjectSnapshot(state);
      const next: EditorState = {
        ...state,
        timelineClips: state.timelineClips.flatMap((item) => (item.id === clipId ? [first, second] : [item])),
        selectedClipIds: [first.id, second.id],
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  trimClipStart: (clipId, delta) => {
    set((state) => {
      const clip = state.timelineClips.find((item) => item.id === clipId);
      if (!clip) return state;
      const maxDelta = Math.min(delta, clip.duration - 0.5);
      const updated: TimelineClip = {
        ...clip,
        start: clip.start + maxDelta,
        duration: clip.duration - maxDelta,
      };
      const snapshot = createProjectSnapshot(state);
      const next: EditorState = {
        ...state,
        timelineClips: state.timelineClips.map((item) => item.id === clipId ? updated : item),
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  trimClipEnd: (clipId, delta) => {
    set((state) => {
      const clip = state.timelineClips.find((item) => item.id === clipId);
      if (!clip) return state;
      const maxDelta = Math.min(delta, clip.duration - 0.5);
      const updated: TimelineClip = {
        ...clip,
        duration: clip.duration - maxDelta,
      };
      const snapshot = createProjectSnapshot(state);
      const next: EditorState = {
        ...state,
        timelineClips: state.timelineClips.map((item) => item.id === clipId ? updated : item),
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  nudgeSelectedClips: (direction, amount) => {
    set((state) => {
      if (state.selectedClipIds.length === 0) return state;
      const snapshot = createProjectSnapshot(state);
      const delta = direction === "left" ? -amount : amount;
      const clips = state.timelineClips.map((clip) => {
        if (!state.selectedClipIds.includes(clip.id)) return clip;
        return { ...clip, start: clamp(clip.start + delta, 0, 9999) };
      });
      const next: EditorState = {
        ...state,
        timelineClips: clips,
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  setPlayhead: (time) => set({ playhead: Math.max(0, time) }),
  advancePlayhead: (delta) => set((state) => ({ playhead: Math.max(0, state.playhead + delta) })),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setZoom: (zoom) => set({ timelineZoom: clamp(zoom, 0.6, 2) }),
  undo: () => {
    set((state) => {
      if (state.history.length === 0) return state;
      const previous = state.history[state.history.length - 1];
      const current = createProjectSnapshot(state);
      const nextHistory = state.history.slice(0, -1);
      const next: EditorState = {
        ...state,
        ...previous,
        selectedClipIds: [],
        history: nextHistory,
        future: [current, ...state.future],
        canUndo: nextHistory.length > 0,
        canRedo: true,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  redo: () => {
    set((state) => {
      if (state.future.length === 0) return state;
      const nextSnapshot = state.future[0];
      const current = createProjectSnapshot(state);
      const nextFuture = state.future.slice(1);
      const next: EditorState = {
        ...state,
        ...nextSnapshot,
        selectedClipIds: [],
        history: [...state.history, current],
        future: nextFuture,
        canUndo: true,
        canRedo: nextFuture.length > 0,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  addAssets: async (files) => {
    const promises = Array.from(files).map(async (file) => {
      const src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const type = file.type.startsWith("video")
        ? "video"
        : file.type.startsWith("image")
        ? "image"
        : file.type.startsWith("audio")
        ? "audio"
        : "image";
      const asset: Asset = {
        id: createId("asset"),
        type,
        name: file.name,
        src,
      };
      if (type === "video") {
        const video = document.createElement("video");
        video.src = src;
        await video.play().catch(() => Promise.resolve());
        asset.duration = video.duration || 0;
        asset.width = video.videoWidth || 640;
        asset.height = video.videoHeight || 360;
        video.pause();
      }
      return asset;
    });
    const assets = await Promise.all(promises);
    set((state) => {
      const snapshot = createProjectSnapshot(state);
      const next: EditorState = {
        ...state,
        assets: [...state.assets, ...assets],
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  removeAsset: (assetId) => {
    set((state) => {
      const snapshot = createProjectSnapshot(state);
      const next: EditorState = {
        ...state,
        assets: state.assets.filter((asset) => asset.id !== assetId),
        canvasItems: state.canvasItems.filter((item) => item.assetId !== assetId),
        timelineClips: state.timelineClips.filter((clip) => clip.assetId !== assetId),
        selectedItemId: state.selectedItemId === assetId ? null : state.selectedItemId,
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  addCanvasItem: (asset) => {
    set((state) => {
      const snapshot = createProjectSnapshot(state);
      const item: CanvasItem = {
        id: createId("item"),
        assetId: asset.id,
        type: asset.type,
        x: 50,
        y: 50,
        width: asset.width || 180,
        height: asset.height || 120,
        rotation: 0,
        text: asset.type === "text" ? "New text" : undefined,
        fontSize: asset.type === "text" ? 24 : undefined,
        color: asset.type === "text" ? "#ffffff" : undefined,
      };
      const next: EditorState = {
        ...state,
        canvasItems: [...state.canvasItems, item],
        selectedItemId: item.id,
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  updateCanvasItem: (id, changes) => {
    set((state) => {
      const snapshot = createProjectSnapshot(state);
      const next: EditorState = {
        ...state,
        canvasItems: state.canvasItems.map((item) => item.id === id ? { ...item, ...changes } : item),
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  deleteCanvasItem: (id) => {
    set((state) => {
      const snapshot = createProjectSnapshot(state);
      const next: EditorState = {
        ...state,
        canvasItems: state.canvasItems.filter((item) => item.id !== id),
        selectedItemId: state.selectedItemId === id ? null : state.selectedItemId,
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  selectItem: (id) => set({ selectedItemId: id }),
  addTextLayer: () => {
    set((state) => {
      const snapshot = createProjectSnapshot(state);
      const item: CanvasItem = {
        id: createId("item"),
        assetId: createId("text"),
        type: "text",
        x: 100,
        y: 100,
        width: 280,
        height: 80,
        rotation: 0,
        text: "Add your text",
        fontSize: 32,
        color: "#f8fafc",
      };
      const next: EditorState = {
        ...state,
        canvasItems: [...state.canvasItems, item],
        selectedItemId: item.id,
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  addTimelineClip: (asset) => {
    set((state) => {
      const snapshot = createProjectSnapshot(state);
      const clip: TimelineClip = {
        id: createId("clip"),
        assetId: asset.id,
        type: asset.type,
        track: 0,
        start: 0,
        duration: asset.duration || 5,
      };
      const next: EditorState = {
        ...state,
        timelineClips: [...state.timelineClips, clip],
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  updateTimelineClip: (id, changes) => {
    set((state) => {
      const snapshot = createProjectSnapshot(state);
      const next: EditorState = {
        ...state,
        timelineClips: state.timelineClips.map((clip) => clip.id === id ? { ...clip, ...changes } : clip),
        history: [...state.history, snapshot],
        future: [],
        canUndo: true,
        canRedo: false,
      };
      persistProject(createProjectSnapshot(next));
      return next;
    });
  },
  saveProject: () => {
    const state = get();
    const payload = JSON.stringify({
      assets: state.assets,
      canvasItems: state.canvasItems,
      timelineClips: state.timelineClips,
      selectedItemId: state.selectedItemId,
    }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "canvas-project.json";
    anchor.click();
    URL.revokeObjectURL(url);
  },
  loadProject: (data) => {
    const current = get();
    const next: EditorState = {
      ...current,
      ...data,
      selectedItemId: null,
      selectedClipIds: [],
      playhead: 0,
      isPlaying: false,
      timelineZoom: 1,
      snapGrid: 1,
      history: [],
      future: [],
      canUndo: false,
      canRedo: false,
    } as EditorState;
    persistProject(createProjectSnapshot(next));
    set(next);
  },
  resetProject: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({
      ...emptyProject,
      selectedClipIds: [],
      playhead: 0,
      isPlaying: false,
      timelineZoom: 1,
      snapGrid: 1,
      history: [],
      future: [],
      canUndo: false,
      canRedo: false,
    });
  },
}));
