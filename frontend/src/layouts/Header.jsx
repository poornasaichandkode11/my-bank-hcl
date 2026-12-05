import { useDispatch, useSelector } from "react-redux";
import { logout } from "../features/auth/authThunk.js";

export function Header() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  return (
    <header className="col-span-full flex items-center justify-between bg-[#174d38] px-6 text-white">
      <strong>MY BANK</strong>
      <div className="flex min-w-0 items-center justify-end gap-3">
        {user && <span className="max-w-[220px] truncate whitespace-nowrap text-right max-[500px]:hidden">{user.firstName} {user.lastName}</span>}
        <button
          className="min-h-9 cursor-pointer rounded-md border border-white bg-transparent px-3 text-white hover:bg-white/10"
          type="button"
          onClick={() => dispatch(logout())}
        >
          Logout
        </button>
      </div>
    </header>
  );
}
