import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/Button/Button.jsx";
import { Modal } from "../../components/Modal/Modal.jsx";
import { deleteBeneficiary } from "./beneficiariesSlice.js";
import styles from "./Beneficiaries.module.css";

export function BeneficiariesList() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const beneficiaries = useSelector((state) => state.beneficiaries.items);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return beneficiaries;
    return beneficiaries.filter((item) =>
      [item.nickname, item.name, item.bankName, item.accountNumber, item.ifsc]
        .some((value) => String(value || "").toLowerCase().includes(term))
    );
  }, [beneficiaries, search]);

  const confirmDelete = () => {
    if (selected) dispatch(deleteBeneficiary(selected.id));
    setSelected(null);
  };

  return (
    <main className={styles.page} id="main-content">
      <div className={styles.headingRow}>
        <div>
          <p className={styles.eyebrow}>Saved recipients</p>
          <h1>Beneficiaries</h1>
        </div>
        <Button type="button" onClick={() => navigate("/beneficiaries/new")}>+ Add beneficiary</Button>
      </div>

      <section className={styles.panel} aria-label="Beneficiary list">
        <div className={styles.toolbar}>
          <label htmlFor="beneficiarySearch">Search beneficiaries</label>
          <input id="beneficiarySearch" type="search" placeholder="Name, bank or account number" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>

        {filtered.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon} aria-hidden="true">₹</div>
            <h2>{beneficiaries.length ? "No matches found" : "No beneficiaries yet"}</h2>
            <p>{beneficiaries.length ? "Try a different search term." : "Add someone to make future transfers quicker."}</p>
            {!beneficiaries.length && <Button type="button" onClick={() => navigate("/beneficiaries/new")}>Add your first beneficiary</Button>}
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr><th>Beneficiary</th><th>Bank</th><th>Account</th><th>IFSC</th><th><span className={styles.srOnly}>Actions</span></th></tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Beneficiary"><strong>{item.nickname || item.name}</strong>{item.nickname && <small>{item.name}</small>}</td>
                    <td data-label="Bank">{item.bankName}</td>
                    <td data-label="Account">•••• {item.accountNumber.slice(-4)}</td>
                    <td data-label="IFSC"><code>{item.ifsc}</code></td>
                    <td className={styles.actions}>
                      <button type="button" onClick={() => navigate(`/beneficiaries/${item.id}/edit`)}>Edit</button>
                      <button className={styles.deleteButton} type="button" onClick={() => setSelected(item)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal open={Boolean(selected)} title="Delete beneficiary?" onClose={() => setSelected(null)}>
        <p className={styles.modalText}>Are you sure you want to remove <strong>{selected?.nickname || selected?.name}</strong>?</p>
        <div className={styles.modalActions}>
          <button className={styles.secondaryButton} type="button" onClick={() => setSelected(null)}>Cancel</button>
          <button className={styles.dangerButton} type="button" onClick={confirmDelete}>Delete beneficiary</button>
        </div>
      </Modal>
    </main>
  );
}
