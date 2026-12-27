import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authApi, setAuthToken } from '../services/api.ts';

// Only store non-sensitive login state hint in localStorage (never the bearer token itself).
const LOGIN_STATE_KEY = 'pcd_is_logged_in';

function setStoredLoginFlag(loggedIn: boolean): void {
  try {
    window.localStorage.setItem(LOGIN_STATE_KEY, loggedIn ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

function getStoredLoginFlag(): boolean {
  try {
    return window.localStorage.getItem(LOGIN_STATE_KEY) === 'true';
  } catch {
    return false;
  }
}

interface AuthState {
  statusLoading: boolean;
  configured: boolean;
  authenticated: boolean;
  storedLoginFlag: boolean;
  username: string | null;
  apiTimeoutMs: number;
  submitting: boolean;
  error: string | null;
}

const initialState: AuthState = {
  statusLoading: true,
  configured: true,
  authenticated: false,
  storedLoginFlag: getStoredLoginFlag(),
  username: null,
  apiTimeoutMs: 30000,
  submitting: false,
  error: null,
};

export const checkAuthStatus = createAsyncThunk('auth/checkStatus', async () => {
  return await authApi.getStatus();
});

export const loginAdmin = createAsyncThunk(
  'auth/login',
  async (creds: { username: string; password: string }, { rejectWithValue }) => {
    try {
      const res = await authApi.login(creds.username, creds.password);
      setAuthToken(res.token);
      setStoredLoginFlag(true);
      return res;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Invalid admin credentials.');
    }
  }
);

export const logoutAdmin = createAsyncThunk('auth/logout', async () => {
  try {
    await authApi.logout();
  } catch {
    // Always clear client session state
  }
  setAuthToken(null);
  setStoredLoginFlag(false);
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    forceLogout(state) {
      setAuthToken(null);
      setStoredLoginFlag(false);
      state.authenticated = false;
      state.storedLoginFlag = false;
      state.username = null;
      state.error = 'Your session expired. Please sign in again.';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkAuthStatus.pending, (state) => {
        state.statusLoading = true;
      })
      .addCase(checkAuthStatus.fulfilled, (state, action) => {
        state.statusLoading = false;
        state.configured = action.payload.configured;
        state.authenticated = action.payload.authenticated;
        state.storedLoginFlag = action.payload.authenticated;
        setStoredLoginFlag(action.payload.authenticated);
        state.username = action.payload.username;
        state.apiTimeoutMs = action.payload.apiTimeoutMs;
      })
      .addCase(checkAuthStatus.rejected, (state) => {
        state.statusLoading = false;
        state.authenticated = false;
        state.storedLoginFlag = false;
        setStoredLoginFlag(false);
        state.error = 'Could not verify authentication status.';
      })
      .addCase(loginAdmin.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(loginAdmin.fulfilled, (state, action) => {
        state.submitting = false;
        state.authenticated = true;
        state.storedLoginFlag = true;
        state.username = action.payload.username;
        state.error = null;
      })
      .addCase(loginAdmin.rejected, (state, action) => {
        state.submitting = false;
        state.authenticated = false;
        state.storedLoginFlag = false;
        setStoredLoginFlag(false);
        state.error = (action.payload as string) || 'Invalid admin username or password.';
      })
      .addCase(logoutAdmin.fulfilled, (state) => {
        state.authenticated = false;
        state.storedLoginFlag = false;
        state.username = null;
        state.error = null;
      });
  },
});

export const { clearAuthError, forceLogout } = authSlice.actions;
export default authSlice.reducer;
