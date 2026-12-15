import { create } from "zustand";
import { FILE_CATEGORIES, type FileCategory, type RawUpload, type TripFile } from "@/contract";

/** "All" plus the contract's file categories, for the filter tabs. */
export const FILE_FILTERS = ["All", ...FILE_CATEGORIES] as const;
export type FileFilter = (typeof FILE_FILTERS)[number];

/** What the server files an upload under when none is chosen. */
const DEFAULT_FILE_CATEGORY: FileCategory = "General";

interface FileState {
  files: TripFile[];
  isUploading: boolean;
  // State for the "Edit Details" Dialog
  isDialogOpen: boolean;
  /** The `POST /files/upload-raw` result waiting to be finalized. */
  tempFileData: RawUpload | null;
  activeTab : FileFilter;
  selectedFile: File | null,
    isDragging: boolean,
    fileInfo: {name: string, category: FileCategory, notes: string}

  setFiles: (files: TripFile[]) => void;
  setUploading: (status: boolean) => void;
  setDialogOpen: (open: boolean) => void;
  setTempFileData: (v: RawUpload | null) => void;
  setActiveTab: (v: FileFilter) => void;
  setSelectedFile: (v: File | null) => void
  setIsDragging: (v: boolean) => void
  setFileName: (v: string) => void
  setFileCategory: (v: FileCategory) => void
  setFileNotes: (v: string) => void
  clearFileInfo: () => void
}

export const useFileStore = create<FileState>((set) => ({
  files: [],
  isUploading: false,
  isDialogOpen: false,
  tempFileData: null,
  activeTab: "All",
  selectedFile: null,
  isDragging: false,

  fileInfo: {name: "", category: DEFAULT_FILE_CATEGORY, notes: ""},
  setFiles: (files) => set({ files }),
  setUploading: (status) => set({ isUploading: status }),
  setDialogOpen: (open) => set({ 
    isDialogOpen: open,
  }),
  setTempFileData : (v) => set({tempFileData: v}),
  
  setActiveTab: (v) => set({activeTab: v}),
  setSelectedFile: (v) => set({selectedFile: v}),
  setIsDragging: (v) => set({isDragging: v}),

  setFileName: (v) => set((state) => ({fileInfo : {...state.fileInfo, name: v}})),
  setFileCategory: (v) => set((state) => ({fileInfo : {...state.fileInfo, category: v}})),
  setFileNotes: (v) => set((state) => ({fileInfo : {...state.fileInfo, notes: v}})),
  clearFileInfo: () => set({fileInfo: {name: "", category: DEFAULT_FILE_CATEGORY, notes: ""}}),
}));
