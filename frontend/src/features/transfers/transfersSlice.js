import { createSlice } from "@reduxjs/toolkit";

const transfersSlice = createSlice({
  name: "transfers",
  initialState: { items: [], loading: false, error: null },
  reducers: {}
});
export default transfersSlice.reducer;
