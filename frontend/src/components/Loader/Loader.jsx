import styles from "./Loader.module.css";

export function Loader({ label = "Loading" }) {
  return <div className={styles.loader} role="status"><span aria-hidden="true" /> {label}</div>;
}
