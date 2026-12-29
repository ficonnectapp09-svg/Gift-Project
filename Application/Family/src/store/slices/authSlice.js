import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authService } from '../../services/authService';
import { secureStorage } from '../../storage/secureStorage';
import { extractApiError } from '../../utils/errorHandler';
import { isCompletedEventOwner, resolveUserRole } from '../../constants/roles';

export const restoreSession = createAsyncThunk('auth/restoreSession', async (_, { rejectWithValue }) => {
  try {
    const token = await secureStorage.getAccessToken();
    if (!token) {
      return { authenticated: false, user: null, role: null };
    }
    const user = await authService.getMe();
    const role = resolveUserRole(user);
    if (!role) {
      await secureStorage.clearTokens();
      return rejectWithValue('Your account role is not authorized for the Family or Collector app.');
    }
    return { authenticated: true, user, role };
  } catch (error) {
    await secureStorage.clearTokens();
    return rejectWithValue(extractApiError(error));
  }
});

export const loginUser = createAsyncThunk('auth/loginUser', async (credentials, { rejectWithValue }) => {
  try {
    const data = await authService.login(credentials);
    const user = data?.user || data?.profile || data;
    const role = resolveUserRole(user);
    if (!role) {
      if (isCompletedEventOwner(user)) {
        return rejectWithValue(
          'Your event has been completed. You can view your lifetime event and gift history through the Gift Project User Website or User Mobile Application.',
        );
      }
      return rejectWithValue(
        'No active Event Owner permissions found. Register an event in the Gift Project User app first.',
      );
    }
    await secureStorage.setTokens(data?.accessToken, data?.refreshToken);
    return { user, role };
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const logoutUser = createAsyncThunk('auth/logoutUser', async () => {
  await authService.logout();
  await secureStorage.clearTokens();
  return true;
});

const initialState = {
  user: null,
  role: null,
  isAuthenticated: false,
  isBootstrapping: true,
  isLoading: false,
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
      state.user = null;
      state.role = null;
      state.isAuthenticated = false;
      state.sessionExpiredNotice = true;
    },
    clearSessionExpiredNotice(state) {
      state.sessionExpiredNotice = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.isBootstrapping = true;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.isBootstrapping = false;
        state.isAuthenticated = action.payload.authenticated;
        state.user = action.payload.user;
        state.role = action.payload.role;
      })
      .addCase(restoreSession.rejected, (state) => {
        state.isBootstrapping = false;
        state.isAuthenticated = false;
        state.user = null;
        state.role = null;
      })
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.sessionExpiredNotice = false;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.role = action.payload.role;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Sign in failed.';
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.role = null;
        state.isAuthenticated = false;
        state.error = null;
      });
  },
});

export const { clearAuthError, markSessionExpired, clearSessionExpiredNotice } = authSlice.actions;
export default authSlice.reducer;
