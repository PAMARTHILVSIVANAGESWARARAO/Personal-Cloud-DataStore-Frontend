import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { cloudApi } from '../services/api.ts';
import type { CloudConfigResponse, ProjectStatsResponse, ProjectSummary } from '../types/cloud.ts';

interface ProjectsState {
  items: ProjectSummary[];
  selectedProjectId: string | null;
  stats: ProjectStatsResponse | null;
  config: CloudConfigResponse | null;
  loading: boolean;
  statsLoading: boolean;
  mutating: boolean;
  error: string | null;
  statsError: string | null;
  hasLoadedOnce: boolean;
}

const initialState: ProjectsState = {
  items: [],
  selectedProjectId: null,
  stats: null,
  config: null,
  loading: false,
  statsLoading: false,
  mutating: false,
  error: null,
  statsError: null,
  hasLoadedOnce: false,
};

export const fetchCloudConfig = createAsyncThunk('projects/fetchConfig', async () => {
  return await cloudApi.getConfig();
});

export const fetchProjects = createAsyncThunk(
  'projects/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await cloudApi.listProjects();
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed to load projects.');
    }
  }
);

export const fetchStats = createAsyncThunk(
  'projects/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      return await cloudApi.getStats();
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed to load storage stats.');
    }
  }
);

export const createProject = createAsyncThunk(
  'projects/create',
  async (projectLabel: string, { dispatch, rejectWithValue }) => {
    try {
      const res = await cloudApi.createProject(projectLabel);
      await Promise.all([dispatch(fetchProjects()), dispatch(fetchStats())]);
      return res;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed to create project.');
    }
  }
);

export const resolveProjectByLabel = createAsyncThunk(
  'projects/resolveByLabel',
  async (label: string, { rejectWithValue }) => {
    try {
      return await cloudApi.resolveProjectByLabel(label);
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Project label not found.');
    }
  }
);

export const renameProject = createAsyncThunk(
  'projects/rename',
  async (payload: { projectId: string; projectLabel: string }, { dispatch, rejectWithValue }) => {
    try {
      const res = await cloudApi.renameProject(payload.projectId, payload.projectLabel);
      await dispatch(fetchProjects());
      return res;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed to rename project.');
    }
  }
);

export const deleteProject = createAsyncThunk(
  'projects/delete',
  async (projectId: string, { dispatch, rejectWithValue }) => {
    try {
      const res = await cloudApi.deleteProject(projectId);
      await Promise.all([dispatch(fetchProjects()), dispatch(fetchStats())]);
      return res;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed to delete project.');
    }
  }
);

const projectsSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    selectProject(state, action: PayloadAction<string | null>) {
      state.selectedProjectId = action.payload;
    },
    clearProjectsError(state) {
      state.error = null;
    },
    resetProjectsState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCloudConfig.fulfilled, (state, action) => {
        state.config = action.payload;
      })
      .addCase(fetchProjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.loading = false;
        state.hasLoadedOnce = true;
        state.items = action.payload.projects ?? [];
        const stillExists =
          state.selectedProjectId &&
          state.items.some((p) => p.projectId === state.selectedProjectId);
        if (!stillExists) {
          state.selectedProjectId = state.items[0]?.projectId ?? null;
        }
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading = false;
        state.hasLoadedOnce = true;
        state.error = (action.payload as string) || 'Failed to load projects.';
      })
      .addCase(fetchStats.pending, (state) => {
        state.statsLoading = true;
        state.statsError = null;
      })
      .addCase(fetchStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchStats.rejected, (state, action) => {
        state.statsLoading = false;
        state.statsError = (action.payload as string) || 'Failed to load statistics.';
      })
      .addCase(createProject.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(createProject.fulfilled, (state, action) => {
        state.mutating = false;
        state.selectedProjectId = action.payload.projectId;
      })
      .addCase(createProject.rejected, (state, action) => {
        state.mutating = false;
        state.error = (action.payload as string) || 'Failed to create project.';
      })
      .addCase(renameProject.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(renameProject.fulfilled, (state) => {
        state.mutating = false;
      })
      .addCase(renameProject.rejected, (state, action) => {
        state.mutating = false;
        state.error = (action.payload as string) || 'Failed to rename project.';
      })
      .addCase(deleteProject.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(deleteProject.fulfilled, (state, action) => {
        state.mutating = false;
        if (state.selectedProjectId === action.payload.projectId) {
          state.selectedProjectId = state.items[0]?.projectId ?? null;
        }
      })
      .addCase(deleteProject.rejected, (state, action) => {
        state.mutating = false;
        state.error = (action.payload as string) || 'Failed to delete project.';
      })
      .addCase(resolveProjectByLabel.fulfilled, (state, action) => {
        state.selectedProjectId = action.payload.projectId;
      });
  },
});

export const { selectProject, clearProjectsError, resetProjectsState } = projectsSlice.actions;
export default projectsSlice.reducer;
