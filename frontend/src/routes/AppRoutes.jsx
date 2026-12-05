import { Navigate, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";
import { Login } from "../features/auth/Login.jsx";
import { Registration } from "../features/auth/Registration.jsx";
import { AdminDashboard } from "../features/admin/AdminDashboard.jsx";
import { AccountSummary } from "../features/accounts/AccountSummary.jsx";
import { AdminRoute } from "./AdminRoute.jsx";
import { ProtectedRoute } from "./ProtectedRoute.jsx";
import { MainLayout } from "../layouts/MainLayout.jsx";
import { BeneficiariesList } from "../features/beneficiaries/BeneficiariesList.jsx";
import { BeneficiaryForm } from "../features/beneficiaries/BeneficiaryForm.jsx";
import { FundTransfer } from "../features/transfers/FundTransfer.jsx";

function Placeholder({ title }) {
  return <><h1>{title}</h1><p>This feature is prepared for the next implementation phase.</p></>;
}

export function AppRoutes() {
  const { initialized, isAuthenticated } = useSelector((state) => state.auth);
  return (
    <Routes>
      <Route path="/login" element={
        initialized && isAuthenticated ? <Navigate to="/accounts" replace /> : <Login />
      } />
      <Route path="/register" element={
        initialized && isAuthenticated ? <Navigate to="/accounts" replace /> : <Registration />
      } />
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/accounts" element={<AccountSummary />} />
          <Route path="/accounts/:accountId" element={<AccountSummary />} />
          <Route path="/beneficiaries" element={<BeneficiariesList />} />
          <Route path="/beneficiaries/new" element={<BeneficiaryForm />} />
          <Route path="/beneficiaries/:beneficiaryId/edit" element={<BeneficiaryForm />} />
          <Route path="/transfers" element={<FundTransfer />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
        </Route>
      </Route>
      <Route path="/" element={<Navigate to="/accounts" replace />} />
      <Route path="*" element={<Placeholder title="Page not found" />} />
    </Routes>
  );
}
