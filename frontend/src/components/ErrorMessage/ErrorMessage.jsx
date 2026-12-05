import styles from "./ErrorMessage.module.css";

export function ErrorMessage({ children }) {
  if (!children) return null;
  return <div className={styles.error} role="alert">{children}</div>;
}
