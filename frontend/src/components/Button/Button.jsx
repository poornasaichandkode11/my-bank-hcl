export function Button({ children, loading = false, disabled = false, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`min-h-11 cursor-pointer rounded-lg border-0 bg-[#174d38] px-[18px] py-2.5 font-bold text-white hover:bg-[#0d3d2b] disabled:cursor-wait disabled:opacity-[0.65] ${className}`}
      disabled={loading || disabled}
    >
      {loading ? "Please wait..." : children}
    </button>
  );
}
