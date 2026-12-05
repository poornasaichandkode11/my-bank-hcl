import styles from "./Input.module.css";

export function Input({ id, label, error, hint, ...props }) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input id={id} className={error ? styles.invalid : ""} aria-invalid={Boolean(error)} aria-describedby={describedBy} {...props} />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {error && <span id={`${id}-error`} className={styles.error}>{error}</span>}
    </div>
  );
}
