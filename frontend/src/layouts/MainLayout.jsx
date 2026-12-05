import { Outlet } from "react-router-dom";
import { Header } from "./Header.jsx";
import { Sidebar } from "./Sidebar.jsx";

export function MainLayout() {
  return (
    <div className="grid min-h-screen grid-cols-[240px_minmax(0,1fr)] grid-rows-[64px_1fr] max-[700px]:grid-cols-1 max-[700px]:grid-rows-[64px_auto_1fr]">
      <Header />
      <Sidebar />
      <main className="bg-[#fafbfa] p-[clamp(20px,4vw,40px)]" id="main-content">
        <Outlet />
      </main>
    </div>
  );
}
