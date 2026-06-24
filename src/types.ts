export type AssetType = "video" | "image" | "audio" | "text";

export interface Asset {
  id: string;
  type: AssetType;
  name: string;
  src: string;
  duration?: number;
  width?: number;
  height?: number;
}

export interface CanvasItem {
  id: string;
  assetId: string;
  type: AssetType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  text?: string;
  fontSize?: number;
  color?: string;
}

export interface TimelineClip {
  id: string;
  assetId: string;
  type: AssetType;
  track: number;
  start: number;
  duration: number;
}

export interface ProjectState {
  assets: Asset[];
  canvasItems: CanvasItem[];
  timelineClips: TimelineClip[];
  selectedItemId: string | null;
}

export interface EditorState extends ProjectState {
  selectedClipIds: string[];
  playhead: number;
  isPlaying: boolean;
  timelineZoom: number;
  snapGrid: number;
  history: ProjectState[];
  future: ProjectState[];
  canUndo: boolean;
  canRedo: boolean;
  addAssets: (files: FileList) => Promise<void>;
  removeAsset: (assetId: string) => void;
  addCanvasItem: (asset: Asset) => void;
  updateCanvasItem: (id: string, changes: Partial<CanvasItem>) => void;
  deleteCanvasItem: (id: string) => void;
  selectItem: (id: string | null) => void;
  addTextLayer: () => void;
  addTimelineClip: (asset: Asset) => void;
  updateTimelineClip: (id: string, changes: Partial<TimelineClip>) => void;
  saveProject: () => void;
  loadProject: (data: ProjectState) => void;
  resetProject: () => void;
  commitHistory: () => void;
  toggleClipSelection: (clipId: string, multi?: boolean) => void;
  clearClipSelection: () => void;
  deleteSelectedClips: () => void;
  splitClipAtPlayhead: (clipId: string) => void;
  trimClipStart: (clipId: string, delta: number) => void;
  trimClipEnd: (clipId: string, delta: number) => void;
  nudgeSelectedClips: (direction: "left" | "right", amount: number) => void;
  setPlayhead: (time: number) => void;
  advancePlayhead: (delta: number) => void;
  togglePlay: () => void;
  setZoom: (zoom: number) => void;
  undo: () => void;
  redo: () => void;
}
