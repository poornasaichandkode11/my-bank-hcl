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
      <a className="fixed left-[-9999px] top-3 z-[100] bg-white px-3.5 py-2.5 text-[#174d38] focus:left-3" href="#main-content">
        Skip to main content
      </a>
      <AppRoutes />
    </>
  );
}
