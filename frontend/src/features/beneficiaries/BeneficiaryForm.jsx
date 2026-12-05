import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/Button/Button.jsx";
import { Input } from "../../components/Input/Input.jsx";
import { addBeneficiary, updateBeneficiary } from "./beneficiariesSlice.js";
import styles from "./Beneficiaries.module.css";

const emptyValues = { nickname: "", name: "", bankName: "", accountNumber: "", ifsc: "" };

export function BeneficiaryForm() {
  const { beneficiaryId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const beneficiary = useSelector((state) => state.beneficiaries.items.find((item) => item.id === beneficiaryId));
  const [values, setValues] = useState(beneficiary ? { ...beneficiary } : emptyValues);
  const [validation, setValidation] = useState({});

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
  };

  const submit = (event) => {
    event.preventDefault();
    const nextValidation = {};
    if (!values.name.trim()) nextValidation.name = "Beneficiary name is required";
    if (!values.accountNumber.trim()) nextValidation.accountNumber = "Account number is required";
    else if (!/^\d{6,18}$/.test(values.accountNumber.trim())) nextValidation.accountNumber = "Enter a valid account number";
    if (!values.bankName.trim()) nextValidation.bankName = "Bank name is required";
    if (!values.ifsc.trim()) nextValidation.ifsc = "IFSC code is required";
    else if (!/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(values.ifsc.trim())) nextValidation.ifsc = "Enter a valid IFSC code";
    setValidation(nextValidation);
    if (Object.keys(nextValidation).length) return;

    const payload = {
      nickname: values.nickname.trim(),
      name: values.name.trim(),
      bankName: values.bankName.trim(),
      accountNumber: values.accountNumber.trim(),
      ifsc: values.ifsc.trim().toUpperCase()
    };

    if (beneficiary) dispatch(updateBeneficiary({ id: beneficiary.id, ...payload }));
    else dispatch(addBeneficiary(payload));
    navigate("/beneficiaries");
  };

  return (
    <main className={styles.page} id="main-content">
      <div className={styles.headingRow}>
        <div>
          <p className={styles.eyebrow}>Beneficiary management</p>
          <h1>{beneficiary ? "Edit beneficiary" : "Add beneficiary"}</h1>
        </div>
        <Button type="button" onClick={() => navigate("/beneficiaries")}>Back to list</Button>
      </div>

      <section className={styles.formCard} aria-label={beneficiary ? "Edit beneficiary form" : "Add beneficiary form"}>
        <form onSubmit={submit} noValidate>
          <div className={styles.formGrid}>
            <Input id="nickname" label="Nickname (optional)" maxLength={40} value={values.nickname || ""} onChange={update("nickname")} />
            <Input id="beneficiaryName" label="Beneficiary name" maxLength={80} value={values.name || ""} error={validation.name} onChange={update("name")} />
            <Input id="bankName" label="Bank name" maxLength={80} value={values.bankName || ""} error={validation.bankName} onChange={update("bankName")} />
            <Input id="accountNumber" label="Account number" inputMode="numeric" maxLength={18} value={values.accountNumber || ""} error={validation.accountNumber} onChange={update("accountNumber")} />
            <Input id="ifsc" label="IFSC code" maxLength={11} value={values.ifsc || ""} hint="Example: HDFC0001234" error={validation.ifsc} onChange={update("ifsc")} />
          </div>
          <div className={styles.formActions}>
            <button className={styles.secondaryButton} type="button" onClick={() => navigate("/beneficiaries")}>Cancel</button>
            <Button type="submit">{beneficiary ? "Save changes" : "Add beneficiary"}</Button>
          </div>
        </form>
      </section>
    </main>
  );
}
