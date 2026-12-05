import { useDispatch, useSelector } from "react-redux";
import { logout } from "../features/auth/authThunk.js";
import styles from "./MainLayout.module.css";

export function Header() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  return (
    <header className={styles.header}>
      <strong>MY BANK</strong>
      <div className={styles.headerActions}>
        {user && <span>{user.firstName} {user.lastName}</span>}
        <button type="button" onClick={() => dispatch(logout())}>Logout</button>
      </div>
    </header>
  );
}
