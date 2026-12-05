import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/Button/Button.jsx";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";
import { Input } from "../../components/Input/Input.jsx";
import { Loader } from "../../components/Loader/Loader.jsx";
import { beneficiaryService } from "./beneficiaryService.js";
import { clearBeneficiaryError, createBeneficiary, fetchBeneficiaries, updateBeneficiary } from "./beneficiariesSlice.js";

const emptyValues = { accountId: "", name: "", beneficiaryAccountNumber: "", beneficiarySortCode: "" };

export function BeneficiaryForm() {
  const { beneficiaryId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { items, initialized, loading, mutationLoading, error } = useSelector((state) => state.beneficiaries);
  const beneficiary = items.find((item) => item.id === beneficiaryId);
  const [values, setValues] = useState(emptyValues);
  const [recipientType, setRecipientType] = useState("MY_BANK");
  const [availableAccounts, setAvailableAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState("");
  const [accountsRetry, setAccountsRetry] = useState(0);
  const [validation, setValidation] = useState({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!initialized) dispatch(fetchBeneficiaries());
  }, [dispatch, initialized]);

  useEffect(() => {
    if (beneficiary) {
      setValues({
        accountId: beneficiary.accountId || "",
        name: beneficiary.name,
        beneficiaryAccountNumber: beneficiary.beneficiaryAccountNumber,
        beneficiarySortCode: beneficiary.beneficiarySortCode
      });
      setRecipientType(beneficiary.accountId ? "MY_BANK" : "EXTERNAL_DEMO");
    } else if (!beneficiaryId) {
      setValues(emptyValues);
      setRecipientType("MY_BANK");
    }
  }, [beneficiary, beneficiaryId]);

  useEffect(() => {
    let active = true;
    setAccountsLoading(true);
    setAccountsError("");
    beneficiaryService.getAvailableAccounts()
      .then((response) => {
        if (active) setAvailableAccounts(response.data.data);
      })
      .catch((requestError) => {
        if (active) setAccountsError(requestError.message || "Unable to load available My Bank accounts.");
      })
      .finally(() => {
        if (active) setAccountsLoading(false);
      });
    return () => { active = false; };
  }, [accountsRetry]);

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setSubmitError("");
    dispatch(clearBeneficiaryError());
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextValidation = {};
    let payload;
    if (recipientType === "MY_BANK") {
      if (!availableAccounts.some((account) => account.id === values.accountId)) {
        nextValidation.accountId = "Choose an available My Bank account";
      } else {
        payload = { accountId: values.accountId };
      }
    } else {
      const accountNumber = values.beneficiaryAccountNumber.trim();
      const sortCode = values.beneficiarySortCode.trim();
      if (!values.name.trim()) nextValidation.name = "Beneficiary name is required";
      if (!/^\d{6,10}$/.test(accountNumber)) nextValidation.beneficiaryAccountNumber = "Enter an account number with 6 to 10 digits";
      if (!/^\d{2}-?\d{2}-?\d{2}$/.test(sortCode)) nextValidation.beneficiarySortCode = "Enter a valid six-digit sort code";
      payload = {
        name: values.name.trim(),
        beneficiaryAccountNumber: accountNumber,
        beneficiarySortCode: sortCode.replace(/\D/g, "").replace(/^(\d{2})(\d{2})(\d{2})$/, "$1-$2-$3")
      };
    }
    setValidation(nextValidation);
    if (Object.keys(nextValidation).length) return;

    setSubmitError("");
    try {
      if (beneficiaryId) {
        await dispatch(updateBeneficiary({ id: beneficiaryId, ...payload })).unwrap();
      } else {
        await dispatch(createBeneficiary(payload)).unwrap();
      }
      navigate("/beneficiaries");
    } catch (requestError) {
      setSubmitError(requestError || "Unable to save this beneficiary.");
    }
  };

  if (loading && !initialized) return <Loader label="Loading beneficiary details" />;

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <header className="grid gap-2">
        <p className="m-0 text-sm font-bold uppercase tracking-[0.14em] text-[#47745b]">Beneficiary management</p>
        <h1 className="m-0 text-3xl font-semibold tracking-tight text-[#173226]">{beneficiaryId ? "Edit beneficiary" : "Add beneficiary"}</h1>
        <p className="m-0 text-[#617168]">Choose an active My Bank account from the list, or enter another bank’s details for a demo simulation. External simulations do not send real money.</p>
      </header>

      {beneficiaryId && !beneficiary ? (
        <section className="grid justify-items-start gap-3 rounded-2xl border border-[#d7dfda] bg-white p-6">
          {loading || !initialized ? <Loader label="Loading beneficiary details" /> : error ? (
            <>
              <ErrorMessage>{error}</ErrorMessage>
              <button className="min-h-10 rounded-lg border border-[#174d38] px-4 font-semibold text-[#174d38]" type="button" onClick={() => dispatch(fetchBeneficiaries())}>Try again</button>
            </>
          ) : (
            <>
              <ErrorMessage>That beneficiary could not be found.</ErrorMessage>
              <Link className="font-semibold text-[#174d38] underline" to="/beneficiaries">Return to beneficiaries</Link>
            </>
          )}
        </section>
      ) : (
        <section className="grid gap-5 rounded-2xl border border-[#d7dfda] bg-white p-5 sm:p-7" aria-label={beneficiaryId ? "Edit beneficiary form" : "Add beneficiary form"}>
          <form className="grid gap-5" onSubmit={submit} noValidate>
            <label className="grid gap-2 font-bold text-[#26332d]" htmlFor="recipientType">
              Recipient bank
              <select
                className="min-h-11 rounded-lg border border-[#9da7a1] bg-white px-3 font-normal"
                id="recipientType"
                value={recipientType}
                onChange={(event) => {
                  setRecipientType(event.target.value);
                  setSubmitError("");
                  setValidation({});
                }}
              >
                <option value="MY_BANK">My Bank</option>
                <option value="EXTERNAL_DEMO">Another bank (demo only)</option>
              </select>
            </label>
            {recipientType === "MY_BANK" ? (
              <>
                {accountsLoading ? <Loader label="Loading available My Bank accounts" /> : accountsError ? (
                  <div className="grid justify-items-start gap-3">
                    <ErrorMessage>{accountsError}</ErrorMessage>
                    <button className="min-h-10 rounded-lg border border-[#174d38] px-4 font-semibold text-[#174d38]" type="button" onClick={() => setAccountsRetry((current) => current + 1)}>Try again</button>
                  </div>
                ) : availableAccounts.length === 0 ? (
                  <p className="m-0 rounded-lg bg-[#f6f8f6] p-4 text-sm text-[#617168]">No other active My Bank accounts are available to add.</p>
                ) : (
                  <label className="grid gap-2 font-bold text-[#26332d]" htmlFor="beneficiaryAccount">
                    Available accounts
                    <select
                      className="min-h-11 rounded-lg border border-[#9da7a1] bg-white px-3 font-normal"
                      id="beneficiaryAccount"
                      value={values.accountId}
                      onChange={(event) => {
                        setValues((current) => ({ ...current, accountId: event.target.value }));
                        setSubmitError("");
                        setValidation({});
                      }}
                    >
                      <option value="">Select an account</option>
                      {availableAccounts.map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.name} · {account.accountType} · {account.maskedAccountNumber}
                        </option>
                      ))}
                    </select>
                    {validation.accountId && <span className="text-sm font-normal text-[#b42318]">{validation.accountId}</span>}
                  </label>
                )}
              </>
            ) : (
              <>
                <p className="m-0 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                  Demo only: these details are not verified with another bank. Adding this beneficiary will not enable a real external payment.
                </p>
                <Input
                  id="beneficiaryName"
                  label="Beneficiary name"
                  autoComplete="name"
                  maxLength={100}
                  value={values.name}
                  error={validation.name}
                  onChange={update("name")}
                />
                <Input
                  id="beneficiaryAccountNumber"
                  label="Account number"
                  inputMode="numeric"
                  maxLength={10}
                  value={values.beneficiaryAccountNumber}
                  error={validation.beneficiaryAccountNumber}
                  onChange={update("beneficiaryAccountNumber")}
                />
                <Input
                  id="beneficiarySortCode"
                  label="Sort code"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="12-34-56"
                  value={values.beneficiarySortCode}
                  error={validation.beneficiarySortCode}
                  onChange={update("beneficiarySortCode")}
                />
              </>
            )}
            {submitError && <ErrorMessage>{submitError}</ErrorMessage>}
            {!submitError && error && <ErrorMessage>{error}</ErrorMessage>}
            <div className="flex flex-wrap justify-end gap-3">
              <Button type="button" className="border border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]" onClick={() => navigate("/beneficiaries")}>Cancel</Button>
              <Button type="submit" loading={mutationLoading}>{beneficiaryId ? "Save changes" : "Add beneficiary"}</Button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
