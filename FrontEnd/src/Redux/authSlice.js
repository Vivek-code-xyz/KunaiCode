import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosClient, { performClerkSignOut } from "../utils/axiosClient";

export const checkAuth = createAsyncThunk(
  "auth/check",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get("/user/check");
      return response.data.user;
    } catch (e) {
      return rejectWithValue(e.response?.data || { message: "Session check failed" });
    }
  }
);

export const logoutUser = createAsyncThunk("auth/logout", async () => {
  await performClerkSignOut();
  return null;
});

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    loading: false,
    authChecked: false,
    error: null,
    isAuthenticated: false,
  },
  reducers: {
    clearError(state) {
      state.error = null;
    },
    updateUser(state, action) {
      state.user = { ...state.user, ...action.payload };
    },
    clearAuthState(state) {
      state.user = null;
      state.isAuthenticated = false;
      state.authChecked = true;
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkAuth.pending, (state) => {
        state.loading = true;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.loading = false;
        state.authChecked = true;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(checkAuth.rejected, (state) => {
        state.loading = false;
        state.authChecked = true;
        state.user = null;
        state.isAuthenticated = false;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.authChecked = true;
        state.error = null;
      });
  },
});

export const { clearError, updateUser, clearAuthState } = authSlice.actions;
export default authSlice.reducer;
