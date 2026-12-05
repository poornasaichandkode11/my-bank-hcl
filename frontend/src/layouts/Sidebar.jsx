import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";

export function Sidebar() {
  const role = useSelector((state) => state.auth.user?.role);
  return (
    <aside className="border-r border-[#d7dfda] bg-[#f3f6f4] max-[700px]:border-r-0 max-[700px]:border-b">
      <nav aria-label="Main navigation">
        <div className="grid gap-1 p-3 max-[700px]:grid-flow-col max-[700px]:overflow-x-auto">
          <NavLink className="whitespace-nowrap rounded-md p-3 text-[#26332d] no-underline hover:bg-[#e8eeea] aria-[current=page]:bg-[#dce9e2] aria-[current=page]:font-bold aria-[current=page]:text-[#174d38]" to="/accounts">Account Summary</NavLink>
          <NavLink className="whitespace-nowrap rounded-md p-3 text-[#26332d] no-underline hover:bg-[#e8eeea] aria-[current=page]:bg-[#dce9e2] aria-[current=page]:font-bold aria-[current=page]:text-[#174d38]" to="/beneficiaries">Beneficiaries</NavLink>
          <NavLink className="whitespace-nowrap rounded-md p-3 text-[#26332d] no-underline hover:bg-[#e8eeea] aria-[current=page]:bg-[#dce9e2] aria-[current=page]:font-bold aria-[current=page]:text-[#174d38]" to="/transfers">Fund Transfer</NavLink>
          {role === "ADMIN" && <NavLink className="whitespace-nowrap rounded-md p-3 text-[#26332d] no-underline hover:bg-[#e8eeea] aria-[current=page]:bg-[#dce9e2] aria-[current=page]:font-bold aria-[current=page]:text-[#174d38]" to="/admin">Admin</NavLink>}
        </div>
      </nav>
    </aside>
  );
}
