import { createSlice } from "@reduxjs/toolkit";
import { getCurrentUser, logout } from "./authThunk.js";

const initialState = {
  user: null,
  isAuthenticated: false,
  initialized: false,
  loading: false,
  error: null
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginStarted(state) {
      state.loading = true;
      state.error = null;
    },
    loginSucceeded(state, action) {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.initialized = true;
      state.loading = false;
      state.error = null;
    },
    loginFailed(state, action) {
      state.loading = false;
      state.error = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(getCurrentUser.pending, (state) => { state.initialized = false; })
      .addCase(getCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.initialized = true;
      })
      .addCase(getCurrentUser.rejected, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.initialized = true;
      })
      .addCase(logout.pending, (state) => { state.loading = true; })
      .addCase(logout.fulfilled, () => initialState)
      .addCase(logout.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { loginStarted, loginSucceeded, loginFailed } = authSlice.actions;
export default authSlice.reducer;
