import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice.js";
import accountsReducer from "../features/accounts/accountsSlice.js";
import beneficiariesReducer from "../features/beneficiaries/beneficiariesSlice.js";
import transfersReducer from "../features/transfers/transfersSlice.js";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    accounts: accountsReducer,
    beneficiaries: beneficiariesReducer,
    transfers: transfersReducer
  }
});
