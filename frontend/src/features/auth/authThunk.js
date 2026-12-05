import { createAsyncThunk } from "@reduxjs/toolkit";
import { authService } from "./authService.js";

export const getCurrentUser = createAsyncThunk("auth/getCurrentUser", async (_, { rejectWithValue }) => {
  try {
    const response = await authService.getCurrentUser();
    return response.data.data;
  } catch (error) {
    return error.status === 401 ? rejectWithValue(null) : rejectWithValue(error.message);
  }
});

export const logout = createAsyncThunk("auth/logout", async (_, { rejectWithValue }) => {
  try {
    await authService.logout();
    return null;
  } catch (error) {
    return rejectWithValue(error.message);
  }
});
