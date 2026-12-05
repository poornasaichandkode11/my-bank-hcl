export function Input({ id, label, error, hint, ...props }) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid gap-[7px]">
      <label className="block font-bold leading-5 text-[#26332d]" htmlFor={id}>{label}</label>
      <input
        id={id}
        className="box-border min-h-[46px] w-full rounded-lg border border-[#9da7a1] bg-white px-3 py-2.5 leading-6 aria-invalid:border-[#b42318]"
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
      />
      {hint && <small id={`${id}-hint`} className="text-sm text-[#45554c]">{hint}</small>}
      {error && <span id={`${id}-error`} className="text-sm text-[#b42318]">{error}</span>}
    </div>
  );
}
