import styles from "./Button.module.css";

export function Button({ children, loading = false, ...props }) {
  return (
    <button className={styles.button} disabled={loading || props.disabled} {...props}>
      {loading ? "Please wait..." : children}
    </button>
  );
}
