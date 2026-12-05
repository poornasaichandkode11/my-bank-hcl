export function Loader({ label = "Loading" }) {
  return (
    <div className="flex items-center gap-2" role="status">
      <span className="size-[18px] animate-spin rounded-full border-[3px] border-[#d9e1dd] border-t-[#174d38]" aria-hidden="true" />
      {label}
    </div>
  );
}
