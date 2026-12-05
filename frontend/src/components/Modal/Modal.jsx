import { useEffect, useRef } from "react";

export function Modal({ open, title, children, onClose }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    if (open) dialogRef.current?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-[rgba(17,24,20,0.55)]" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="w-[calc(100%-2rem)] max-w-[480px] rounded-xl bg-white p-6" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex="-1" ref={dialogRef}>
        <h2 id="modal-title" className="mb-2 text-2xl font-bold text-[#173226]">{title}</h2>
        {children}
        <button className="mt-4 min-h-9 cursor-pointer rounded-md border border-[#174d38] bg-transparent px-3 text-[#174d38] hover:bg-[#eef3f0]" type="button" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
