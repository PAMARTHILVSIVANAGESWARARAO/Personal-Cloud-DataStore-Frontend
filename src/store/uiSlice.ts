import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  THEME_COLORS,
  type ActiveSection,
  type PublicPage,
  type SortDir,
  type SortField,
  type ThemeColor,
  type ThemeMode,
  type ToastItem,
  type ViewMode,
} from '../types/cloud.ts';

const THEME_COLOR_STORAGE_KEY = 'pcd_theme_color';
const THEME_MODE_STORAGE_KEY = 'pcd_theme_mode';

function loadInitialThemeColor(): ThemeColor {
  try {
    const saved = window.localStorage.getItem(THEME_COLOR_STORAGE_KEY);
    if (saved && THEME_COLORS.some((c) => c.id === saved)) {
      return saved as ThemeColor;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'blue';
}

function loadInitialThemeMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_MODE_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

interface UiState {
  publicPage: PublicPage;
  activeSection: ActiveSection;
  themeColor: ThemeColor;
  themeMode: ThemeMode;
  viewMode: ViewMode;
  sortField: SortField;
  sortDir: SortDir;
  sidebarOpen: boolean;
  toasts: ToastItem[];
}

const initialState: UiState = {
  publicPage: 'home',
  activeSection: 'drive',
  themeColor: loadInitialThemeColor(),
  themeMode: loadInitialThemeMode(),
  viewMode: 'grid',
  sortField: 'fileName',
  sortDir: 'asc',
  sidebarOpen: false,
  toasts: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setPublicPage(state, action: PayloadAction<PublicPage>) {
      state.publicPage = action.payload;
    },
    setActiveSection(state, action: PayloadAction<ActiveSection>) {
      state.activeSection = action.payload;
      state.sidebarOpen = false;
    },
    setThemeColor(state, action: PayloadAction<ThemeColor>) {
      state.themeColor = action.payload;
      try {
        window.localStorage.setItem(THEME_COLOR_STORAGE_KEY, action.payload);
      } catch {
        // Ignore storage write errors
      }
    },
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      state.themeMode = action.payload;
      try {
        window.localStorage.setItem(THEME_MODE_STORAGE_KEY, action.payload);
      } catch {
        // Ignore storage write errors
      }
    },
    toggleThemeMode(state) {
      const next: ThemeMode = state.themeMode === 'dark' ? 'light' : 'dark';
      state.themeMode = next;
      try {
        window.localStorage.setItem(THEME_MODE_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
    },
    setViewMode(state, action: PayloadAction<ViewMode>) {
      state.viewMode = action.payload;
    },
    setSort(state, action: PayloadAction<{ field: SortField; dir: SortDir }>) {
      state.sortField = action.payload.field;
      state.sortDir = action.payload.dir;
    },
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
    },
    pushToast(state, action: PayloadAction<Omit<ToastItem, 'id'>>) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      state.toasts.push({ id, ...action.payload });
      if (state.toasts.length > 4) {
        state.toasts.shift();
      }
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const {
  setPublicPage,
  setActiveSection,
  setThemeColor,
  setThemeMode,
  toggleThemeMode,
  setViewMode,
  setSort,
  setSidebarOpen,
  pushToast,
  dismissToast,
} = uiSlice.actions;
export default uiSlice.reducer;

