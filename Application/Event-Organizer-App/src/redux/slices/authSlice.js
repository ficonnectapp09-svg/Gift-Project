import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authService } from '../../services/authService';
import { secureStorage } from '../../storage/secureStorage';

export const restoreSession = createAsyncThunk(
  'auth/restoreSession',
  async (_, { rejectWithValue }) => {
    try {
      const tokens = await secureStorage.getTokens();
      if (!tokens?.accessToken) {
        return { authenticated: false, organizer: null };
      }
      const data = await authService.restoreSession();
      return {
        authenticated: true,
        organizer: data?.organizer || data?.user || data || null,
      };
    } catch (error) {
      await secureStorage.clearTokens();
      return rejectWithValue(error?.message || 'Session could not be restored.');
    }
  },
);

export const loginOrganizer = createAsyncThunk(
  'auth/loginOrganizer',
  async ({ identifier, password }, { rejectWithValue }) => {
    try {
      const data = await authService.login({ identifier, password });
      const accessToken = data?.accessToken || data?.token;
      const refreshToken = data?.refreshToken || null;

      if (!accessToken) {
        return rejectWithValue('Authentication response did not include an access token.');
      }

      await secureStorage.saveTokens({ accessToken, refreshToken });
      return {
        organizer: data?.organizer || data?.user || null,
      };
    } catch (error) {
      return rejectWithValue(error?.message || 'Invalid credentials. Please try again.');
    }
  },
);

export const logoutOrganizer = createAsyncThunk(
  'auth/logoutOrganizer',
  async () => {
    try {
      await authService.logout();
    } catch {
      // Proceed with local token cleanup even if backend session already expired
    } finally {
      await secureStorage.clearTokens();
    }
    return true;
  },
);

const initialState = {
  isAuthenticated: false,
  isBootstrapping: true,
  isLoading: false,
  organizer: null,
  error: null,
  sessionExpiredNotice: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    markSessionExpired(state) {
      state.isAuthenticated = false;
      state.organizer = null;
      state.sessionExpiredNotice = true;
      state.error = 'Your session has expired. Please sign in again.';
    },
    clearSessionExpiredNotice(state) {
      state.sessionExpiredNotice = false;
    },
    updateOrganizerSummary(state, action) {
      state.organizer = { ...(state.organizer || {}), ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.isBootstrapping = true;
        state.error = null;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.isBootstrapping = false;
        state.isAuthenticated = Boolean(action.payload?.authenticated);
        state.organizer = action.payload?.organizer || null;
      })
      .addCase(restoreSession.rejected, (state) => {
        state.isBootstrapping = false;
        state.isAuthenticated = false;
        state.organizer = null;
      })
      .addCase(loginOrganizer.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.sessionExpiredNotice = false;
      })
      .addCase(loginOrganizer.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.organizer = action.payload?.organizer || null;
      })
      .addCase(loginOrganizer.rejected, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.error = action.payload || 'Sign in failed.';
      })
      .addCase(logoutOrganizer.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logoutOrganizer.fulfilled, (state) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.organizer = null;
        state.error = null;
        state.sessionExpiredNotice = false;
      })
      .addCase(logoutOrganizer.rejected, (state) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.organizer = null;
      });
  },
});

export const {
  clearAuthError,
  markSessionExpired,
  clearSessionExpiredNotice,
  updateOrganizerSummary,
} = authSlice.actions;

export default authSlice.reducer;
