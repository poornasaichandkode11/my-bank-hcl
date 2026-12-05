export function ErrorMessage({ children }) {
  if (!children) return null;
  return <div className="rounded border-l-4 border-[#b42318] bg-[#fef3f2] px-3 py-2.5 text-[#7a271a]" role="alert">{children}</div>;
}
