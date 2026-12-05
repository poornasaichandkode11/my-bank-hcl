import { Outlet } from "react-router-dom";
import { Header } from "./Header.jsx";
import { Sidebar } from "./Sidebar.jsx";
import styles from "./MainLayout.module.css";

export function MainLayout() {
  return (
    <div className={styles.shell}>
      <Header />
      <Sidebar />
      <main className={styles.main} id="main-content">
        <Outlet />
      </main>
    </div>
  );
}
