import { createSlice } from "@reduxjs/toolkit";

const beneficiariesSlice = createSlice({
  name: "beneficiaries",
  initialState: { items: [], loading: false, error: null },
  reducers: {}
});
export default beneficiariesSlice.reducer;
