import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authAPI, getStoredSession, setStoredSession } from '../../services/api';

const initialSession = getStoredSession();

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const data = await authAPI.login(credentials);
      const session = { token: data.token, user: data.user };
      setStoredSession(session);
      return session;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/register',
  async (payload, { rejectWithValue }) => {
    try {
      await authAPI.register(payload);
      const loginData = await authAPI.login({
        email: payload.email,
        password: payload.password,
      });
      const session = { token: loginData.token, user: loginData.user };
      setStoredSession(session);
      return session;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const verifySession = createAsyncThunk(
  'auth/verifySession',
  async (_, { rejectWithValue }) => {
    try {
      const data = await authAPI.getProfile();
      return data.user;
    } catch (error) {
      setStoredSession(null);
      return rejectWithValue(error.message);
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: initialSession?.user || null,
    token: initialSession?.token || null,
    loading: false,
    verifying: false,
    error: null,
  },
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.error = null;
      setStoredSession(null);
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(verifySession.pending, (state) => {
        state.verifying = true;
      })
      .addCase(verifySession.fulfilled, (state, action) => {
        state.verifying = false;
        if (state.user && action.payload) {
          state.user = { ...state.user, role: action.payload.role || state.user.role };
        }
      })
      .addCase(verifySession.rejected, (state) => {
        state.verifying = false;
        state.user = null;
        state.token = null;
      });
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
