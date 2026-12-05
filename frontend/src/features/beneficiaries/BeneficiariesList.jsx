import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../components/Button/Button.jsx";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";
import { Loader } from "../../components/Loader/Loader.jsx";
import { deleteBeneficiary, fetchBeneficiaries } from "./beneficiariesSlice.js";

export function BeneficiariesList() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { items: beneficiaries, loading, mutationLoading, error, initialized } = useSelector((state) => state.beneficiaries);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (!initialized) dispatch(fetchBeneficiaries());
  }, [dispatch, initialized]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return beneficiaries;
    return beneficiaries.filter((item) =>
      [item.name, item.beneficiaryAccountNumber, item.beneficiarySortCode]
        .some((value) => String(value || "").toLowerCase().includes(term))
    );
  }, [beneficiaries, search]);

  const confirmDelete = async () => {
    if (!selected) return;
    setActionError("");
    try {
      await dispatch(deleteBeneficiary(selected.id)).unwrap();
      setSelected(null);
    } catch (requestError) {
      setActionError(requestError || "Unable to remove this beneficiary.");
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <p className="m-0 text-sm font-bold uppercase tracking-[0.14em] text-[#47745b]">Saved recipients</p>
          <h1 className="m-0 text-3xl font-semibold tracking-tight text-[#173226] sm:text-4xl">Beneficiaries</h1>
          <p className="m-0 text-[#617168]">Manage saved INR recipients. All saved beneficiaries can be used for My Bank transfers when their account is active, or for an external demo simulation that does not send real money.</p>
        </div>
        <Button type="button" onClick={() => navigate("/beneficiaries/new")}>+ Add beneficiary</Button>
      </header>

      <section className="grid gap-5 rounded-2xl border border-[#d7dfda] bg-white p-5 sm:p-6" aria-label="Beneficiary list">
        <label className="grid gap-2 font-semibold text-[#26332d]" htmlFor="beneficiarySearch">
          Search beneficiaries
          <input
            className="min-h-11 w-full rounded-lg border border-[#9da7a1] px-3 py-2 font-normal"
            id="beneficiarySearch"
            type="search"
            placeholder="Name, account number or sort code"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        {loading && !initialized ? <Loader label="Loading beneficiaries" /> : error && beneficiaries.length === 0 ? (
          <div className="grid justify-items-start gap-3">
            <ErrorMessage>{error}</ErrorMessage>
            <button className="min-h-10 rounded-lg border border-[#174d38] px-4 font-semibold text-[#174d38]" type="button" onClick={() => dispatch(fetchBeneficiaries())}>Try again</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="grid justify-items-center gap-3 py-8 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-[#e8f1eb] text-xl font-bold text-[#174d38]" aria-hidden="true">₹</span>
            <h2 className="m-0 text-xl font-semibold text-[#173226]">{beneficiaries.length ? "No matches found" : "No beneficiaries yet"}</h2>
            <p className="m-0 text-sm text-[#617168]">{beneficiaries.length ? "Try a different search term." : "Add someone to make future transfers quicker."}</p>
            {!beneficiaries.length && <Button type="button" onClick={() => navigate("/beneficiaries/new")}>Add your first beneficiary</Button>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#e4eae6] text-[#617168]">
                  <th className="px-3 py-3 font-semibold">Beneficiary</th>
                  <th className="px-3 py-3 font-semibold">Account number</th>
                  <th className="px-3 py-3 font-semibold">Bank / sort code</th>
                  <th className="px-3 py-3 font-semibold"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr className="border-b border-[#edf1ee] last:border-0" key={item.id}>
                    <td className="px-3 py-4 font-semibold text-[#26332d]">{item.name}</td>
                    <td className="whitespace-nowrap px-3 py-4 text-[#617168]">•••• {item.beneficiaryAccountNumber.slice(-4)}</td>
                    <td className="whitespace-nowrap px-3 py-4 text-[#617168]">{item.accountId ? "My Bank" : item.beneficiarySortCode}</td>
                    <td className="px-3 py-4 text-right">
                      <div className="flex justify-end gap-3">
                        <Link className="font-semibold text-[#174d38] underline underline-offset-2" to={`/beneficiaries/${item.id}/edit`}>Edit</Link>
                        <button className="font-semibold text-[#b42318] underline underline-offset-2" type="button" onClick={() => { setSelected(item); setActionError(""); }}>Remove</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-[rgba(17,24,20,0.55)] p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
          <section className="grid w-full max-w-md gap-4 rounded-xl bg-white p-6" role="dialog" aria-modal="true" aria-labelledby="remove-beneficiary-title">
            <h2 className="m-0 text-2xl font-bold text-[#173226]" id="remove-beneficiary-title">Remove beneficiary?</h2>
            <p className="m-0 text-[#45554c]">Remove <strong>{selected.name}</strong> from your saved beneficiaries? Existing transfer records will remain unchanged.</p>
            {actionError && <ErrorMessage>{actionError}</ErrorMessage>}
            <div className="flex justify-end gap-3">
              <Button className="border border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]" type="button" onClick={() => setSelected(null)}>Cancel</Button>
              <Button className="bg-[#a3261c] hover:bg-[#801d16]" type="button" loading={mutationLoading} onClick={confirmDelete}>Remove beneficiary</Button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
