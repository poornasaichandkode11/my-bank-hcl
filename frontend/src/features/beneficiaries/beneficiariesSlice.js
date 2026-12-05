import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { beneficiaryService } from "./beneficiaryService.js";

const request = async (operation, rejectWithValue) => {
  try {
    const response = await operation;
    return response.data.data;
  } catch (error) {
    return rejectWithValue(error.message || "Unable to update beneficiaries");
  }
};

export const fetchBeneficiaries = createAsyncThunk(
  "beneficiaries/fetch",
  async (_, { rejectWithValue }) => request(beneficiaryService.getBeneficiaries(), rejectWithValue)
);

export const createBeneficiary = createAsyncThunk(
  "beneficiaries/create",
  async (data, { rejectWithValue }) => request(beneficiaryService.createBeneficiary(data), rejectWithValue)
);

export const updateBeneficiary = createAsyncThunk(
  "beneficiaries/update",
  async ({ id, ...changes }, { rejectWithValue }) =>
    request(beneficiaryService.updateBeneficiary(id, changes), rejectWithValue)
);

export const deleteBeneficiary = createAsyncThunk(
  "beneficiaries/deactivate",
  async (id, { rejectWithValue }) => request(beneficiaryService.deactivateBeneficiary(id), rejectWithValue)
);

const beneficiariesSlice = createSlice({
  name: "beneficiaries",
  initialState: { items: [], loading: false, mutationLoading: false, error: null, initialized: false },
  reducers: {
    clearBeneficiaryError(state) {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBeneficiaries.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBeneficiaries.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.initialized = true;
      })
      .addCase(fetchBeneficiaries.rejected, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.error = action.payload;
      })
      .addCase(createBeneficiary.pending, (state) => {
        state.mutationLoading = true;
        state.error = null;
      })
      .addCase(createBeneficiary.fulfilled, (state, action) => {
        state.items.push(action.payload);
        state.mutationLoading = false;
      })
      .addCase(createBeneficiary.rejected, (state, action) => {
        state.mutationLoading = false;
        state.error = action.payload;
      })
      .addCase(updateBeneficiary.pending, (state) => {
        state.mutationLoading = true;
        state.error = null;
      })
      .addCase(updateBeneficiary.fulfilled, (state, action) => {
        const index = state.items.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) state.items[index] = action.payload;
        state.mutationLoading = false;
      })
      .addCase(updateBeneficiary.rejected, (state, action) => {
        state.mutationLoading = false;
        state.error = action.payload;
      })
      .addCase(deleteBeneficiary.pending, (state) => {
        state.mutationLoading = true;
        state.error = null;
      })
      .addCase(deleteBeneficiary.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload.id);
        state.mutationLoading = false;
      })
      .addCase(deleteBeneficiary.rejected, (state, action) => {
        state.mutationLoading = false;
        state.error = action.payload;
      });
  }
});

export const { clearBeneficiaryError } = beneficiariesSlice.actions;
export default beneficiariesSlice.reducer;
