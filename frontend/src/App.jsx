import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { AppRoutes } from "./routes/AppRoutes.jsx";
import { getCurrentUser } from "./features/auth/authThunk.js";

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(getCurrentUser());
  }, [dispatch]);

  return (
    <>
      <a className="skipLink" href="#main-content">Skip to main content</a>
      <AppRoutes />
    </>
  );
}
