import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { cloudApi, isSafeDataUrl } from '../services/api.ts';
import type {
  AssetDetail,
  AssetFileType,
  AssetMetadata,
  AssetPatchPayload,
} from '../types/cloud.ts';
import { fetchProjects, fetchStats } from './projectsSlice.ts';

interface AssetsState {
  items: AssetMetadata[];
  filterType: AssetFileType | '';
  loading: boolean;
  mutating: boolean;
  error: string | null;
  searchQuery: string;
  searchResults: AssetMetadata[];
  searchLoading: boolean;
  searchError: string | null;
  hasSearched: boolean;
  previewAsset: AssetDetail | null;
  previewLoading: boolean;
  previewError: string | null;
  // Base64 dataUrl cache keyed by assetId so dashboard cards render decoded previews
  thumbnails: Record<string, string>;
  thumbnailLoading: Record<string, boolean>;
  thumbnailErrors: Record<string, boolean>;
}

const initialState: AssetsState = {
  items: [],
  filterType: '',
  loading: false,
  mutating: false,
  error: null,
  searchQuery: '',
  searchResults: [],
  searchLoading: false,
  searchError: null,
  hasSearched: false,
  previewAsset: null,
  previewLoading: false,
  previewError: null,
  thumbnails: {},
  thumbnailLoading: {},
  thumbnailErrors: {},
};

export const fetchProjectAssets = createAsyncThunk(
  'assets/fetchByProject',
  async (payload: { projectId: string; fileType?: AssetFileType | '' }, { rejectWithValue }) => {
    try {
      return await cloudApi.listAssets(payload.projectId, payload.fileType);
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed to load assets.');
    }
  }
);

export const fetchAssetDetail = createAsyncThunk(
  'assets/fetchDetail',
  async (payload: { projectId: string; assetId: string }, { rejectWithValue }) => {
    try {
      return await cloudApi.getAsset(payload.projectId, payload.assetId);
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed to load asset preview.');
    }
  }
);

export const fetchAssetThumbnail = createAsyncThunk(
  'assets/fetchThumbnail',
  async (payload: { projectId: string; assetId: string }, { rejectWithValue }) => {
    try {
      const detail = await cloudApi.getAsset(payload.projectId, payload.assetId);
      if (!isSafeDataUrl(detail.dataUrl)) {
        return rejectWithValue('Invalid Base64 data URI');
      }
      return { assetId: payload.assetId, dataUrl: detail.dataUrl };
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Preview unavailable');
    }
  },
  {
    condition: (payload, { getState }) => {
      const state = getState() as { assets: AssetsState };
      if (state.assets.thumbnails[payload.assetId]) return false;
      if (state.assets.thumbnailLoading[payload.assetId]) return false;
      if (state.assets.thumbnailErrors[payload.assetId]) return false;
      return true;
    },
  }
);

export const uploadAsset = createAsyncThunk(
  'assets/upload',
  async (
    payload: {
      projectId: string;
      file: File;
      fileType: AssetFileType;
      feature?: string;
      activeFilter?: AssetFileType | '';
    },
    { dispatch, rejectWithValue }
  ) => {
    try {
      const res = await cloudApi.uploadAsset(
        payload.projectId,
        payload.file,
        payload.fileType,
        payload.feature
      );
      await Promise.all([
        dispatch(
          fetchProjectAssets({ projectId: payload.projectId, fileType: payload.activeFilter })
        ),
        dispatch(fetchProjects()),
        dispatch(fetchStats()),
      ]);
      return res;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Upload failed.');
    }
  }
);

export const replaceAsset = createAsyncThunk(
  'assets/replace',
  async (
    payload: {
      projectId: string;
      assetId: string;
      file: File;
      fileType: AssetFileType;
      feature?: string;
      activeFilter?: AssetFileType | '';
    },
    { dispatch, rejectWithValue }
  ) => {
    try {
      const res = await cloudApi.replaceAsset(
        payload.projectId,
        payload.assetId,
        payload.file,
        payload.fileType,
        payload.feature
      );
      await Promise.all([
        dispatch(
          fetchProjectAssets({ projectId: payload.projectId, fileType: payload.activeFilter })
        ),
        dispatch(fetchStats()),
      ]);
      return res;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Replacement failed.');
    }
  }
);

export const patchAsset = createAsyncThunk(
  'assets/patch',
  async (
    payload: {
      projectId: string;
      assetId: string;
      patch: AssetPatchPayload;
      activeFilter?: AssetFileType | '';
    },
    { dispatch, rejectWithValue }
  ) => {
    try {
      const res = await cloudApi.patchAsset(payload.projectId, payload.assetId, payload.patch);
      await Promise.all([
        dispatch(
          fetchProjectAssets({ projectId: payload.projectId, fileType: payload.activeFilter })
        ),
        dispatch(fetchStats()),
      ]);
      return res;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Metadata update failed.');
    }
  }
);

export const deleteAsset = createAsyncThunk(
  'assets/delete',
  async (
    payload: { projectId: string; assetId: string; activeFilter?: AssetFileType | '' },
    { dispatch, rejectWithValue }
  ) => {
    try {
      const res = await cloudApi.deleteAsset(payload.projectId, payload.assetId);
      await Promise.all([
        dispatch(
          fetchProjectAssets({ projectId: payload.projectId, fileType: payload.activeFilter })
        ),
        dispatch(fetchProjects()),
        dispatch(fetchStats()),
      ]);
      return res;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Delete failed.');
    }
  }
);

export const moveAsset = createAsyncThunk(
  'assets/move',
  async (
    payload: {
      assetId: string;
      sourceProjectId: string;
      targetProjectId: string;
      activeFilter?: AssetFileType | '';
    },
    { dispatch, rejectWithValue }
  ) => {
    try {
      const res = await cloudApi.moveAsset(payload.assetId, payload.targetProjectId);
      await Promise.all([
        dispatch(
          fetchProjectAssets({
            projectId: payload.sourceProjectId,
            fileType: payload.activeFilter,
          })
        ),
        dispatch(fetchProjects()),
        dispatch(fetchStats()),
      ]);
      return res;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Move failed.');
    }
  }
);

export const searchAssetsGlobal = createAsyncThunk(
  'assets/searchGlobal',
  async (query: string, { rejectWithValue }) => {
    try {
      return await cloudApi.searchAssets(query);
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Search failed.');
    }
  }
);

const assetsSlice = createSlice({
  name: 'assets',
  initialState,
  reducers: {
    setFilterType(state, action: PayloadAction<AssetFileType | ''>) {
      state.filterType = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    clearSearch(state) {
      state.searchQuery = '';
      state.searchResults = [];
      state.searchError = null;
      state.hasSearched = false;
    },
    clearPreview(state) {
      state.previewAsset = null;
      state.previewError = null;
      state.previewLoading = false;
    },
    clearAssetsError(state) {
      state.error = null;
    },
    resetAssetsState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProjectAssets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjectAssets.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.assets ?? [];
      })
      .addCase(fetchProjectAssets.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to load assets.';
      })
      .addCase(fetchAssetDetail.pending, (state) => {
        state.previewLoading = true;
        state.previewError = null;
        state.previewAsset = null;
      })
      .addCase(fetchAssetDetail.fulfilled, (state, action) => {
        state.previewLoading = false;
        state.previewAsset = action.payload;
        if (isSafeDataUrl(action.payload.dataUrl)) {
          state.thumbnails[action.payload.assetId] = action.payload.dataUrl;
          delete state.thumbnailErrors[action.payload.assetId];
        }
      })
      .addCase(fetchAssetDetail.rejected, (state, action) => {
        state.previewLoading = false;
        state.previewError = (action.payload as string) || 'Failed to load preview.';
      })
      .addCase(fetchAssetThumbnail.pending, (state, action) => {
        state.thumbnailLoading[action.meta.arg.assetId] = true;
      })
      .addCase(fetchAssetThumbnail.fulfilled, (state, action) => {
        delete state.thumbnailLoading[action.payload.assetId];
        delete state.thumbnailErrors[action.payload.assetId];
        state.thumbnails[action.payload.assetId] = action.payload.dataUrl;
      })
      .addCase(fetchAssetThumbnail.rejected, (state, action) => {
        delete state.thumbnailLoading[action.meta.arg.assetId];
        state.thumbnailErrors[action.meta.arg.assetId] = true;
      })
      .addCase(uploadAsset.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(uploadAsset.fulfilled, (state) => {
        state.mutating = false;
      })
      .addCase(uploadAsset.rejected, (state, action) => {
        state.mutating = false;
        state.error = (action.payload as string) || 'Upload failed.';
      })
      .addCase(replaceAsset.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(replaceAsset.fulfilled, (state, action) => {
        state.mutating = false;
        delete state.thumbnails[action.payload.assetId];
        delete state.thumbnailErrors[action.payload.assetId];
      })
      .addCase(replaceAsset.rejected, (state, action) => {
        state.mutating = false;
        state.error = (action.payload as string) || 'Replace failed.';
      })
      .addCase(patchAsset.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(patchAsset.fulfilled, (state) => {
        state.mutating = false;
      })
      .addCase(patchAsset.rejected, (state, action) => {
        state.mutating = false;
        state.error = (action.payload as string) || 'Update failed.';
      })
      .addCase(deleteAsset.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(deleteAsset.fulfilled, (state, action) => {
        state.mutating = false;
        delete state.thumbnails[action.payload.assetId];
        delete state.thumbnailErrors[action.payload.assetId];
        state.searchResults = state.searchResults.filter(
          (item) => item.assetId !== action.payload.assetId
        );
      })
      .addCase(deleteAsset.rejected, (state, action) => {
        state.mutating = false;
        state.error = (action.payload as string) || 'Delete failed.';
      })
      .addCase(moveAsset.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(moveAsset.fulfilled, (state, action) => {
        state.mutating = false;
        state.searchResults = state.searchResults.map((item) =>
          item.assetId === action.payload.assetId
            ? { ...item, projectId: action.payload.targetProjectId }
            : item
        );
      })
      .addCase(moveAsset.rejected, (state, action) => {
        state.mutating = false;
        state.error = (action.payload as string) || 'Move failed.';
      })
      .addCase(searchAssetsGlobal.pending, (state) => {
        state.searchLoading = true;
        state.searchError = null;
        state.hasSearched = true;
      })
      .addCase(searchAssetsGlobal.fulfilled, (state, action) => {
        state.searchLoading = false;
        state.searchResults = action.payload.results ?? [];
      })
      .addCase(searchAssetsGlobal.rejected, (state, action) => {
        state.searchLoading = false;
        state.searchError = (action.payload as string) || 'Search failed.';
      });
  },
});

export const {
  setFilterType,
  setSearchQuery,
  clearSearch,
  clearPreview,
  clearAssetsError,
  resetAssetsState,
} = assetsSlice.actions;
export default assetsSlice.reducer;
