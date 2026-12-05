import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { transferService } from "./transferService.js";

export const fetchTransferHistory = createAsyncThunk(
  "transfers/fetchHistory",
  async (params, { rejectWithValue }) => {
    try {
      const response = await transferService.getTransfers(params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Unable to load transfer history");
    }
  }
);

const transfersSlice = createSlice({
  name: "transfers",
  initialState: { items: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransferHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTransferHistory.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
      })
      .addCase(fetchTransferHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export default transfersSlice.reducer;
