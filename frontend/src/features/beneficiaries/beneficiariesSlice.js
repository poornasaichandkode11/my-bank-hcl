import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "my-bank-beneficiaries";

const loadItems = () => {
  if (typeof window === "undefined") return [];
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const beneficiariesSlice = createSlice({
  name: "beneficiaries",
  initialState: { items: loadItems(), loading: false, error: null },
  reducers: {
    addBeneficiary(state, action) {
      state.items.push({ ...action.payload, id: crypto.randomUUID?.() || String(Date.now()) });
      window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state.items));
    },
    updateBeneficiary(state, action) {
      const index = state.items.findIndex((item) => item.id === action.payload.id);
      if (index !== -1) state.items[index] = { ...state.items[index], ...action.payload };
      window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state.items));
    },
    deleteBeneficiary(state, action) {
      state.items = state.items.filter((item) => item.id !== action.payload);
      window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state.items));
    }
  }
});

export const { addBeneficiary, updateBeneficiary, deleteBeneficiary } = beneficiariesSlice.actions;
export default beneficiariesSlice.reducer;
