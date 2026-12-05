import { NavLink } from "react-router-dom";
import styles from "./MainLayout.module.css";

export function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <nav aria-label="Main navigation">
        <NavLink to="/accounts">Account Summary</NavLink>
        <NavLink to="/beneficiaries">Beneficiaries</NavLink>
        <NavLink to="/transfers">Fund Transfer</NavLink>
      </nav>
    </aside>
  );
}
