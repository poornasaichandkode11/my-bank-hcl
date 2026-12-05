import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Button } from "../../components/Button/Button.jsx";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";
import { Input } from "../../components/Input/Input.jsx";
import { Loader } from "../../components/Loader/Loader.jsx";
import { accountService } from "../accounts/accountService.js";
import { fetchBeneficiaries } from "../beneficiaries/beneficiariesSlice.js";
import { fetchTransferHistory } from "./transfersSlice.js";
import { transferService } from "./transferService.js";

const moneyFormatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const dateFormatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

function formatMoney(amountPaise) {
  return moneyFormatter.format(amountPaise / 100);
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : dateFormatter.format(date);
}

function parsePaise(value) {
  const normalized = value.trim();
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [rupees, paise = ""] = normalized.split(".");
  const amount = Number(rupees) * 100 + Number((paise + "00").slice(0, 2));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

function newIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function countdown(value) {
  const remaining = Math.max(0, Math.ceil((new Date(value).getTime() - Date.now()) / 1000));
  return `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
}

function formatSeconds(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function TransferHistory({ items, loading, error, onRetry, onContinue }) {
  return (
    <section className="grid gap-4 rounded-2xl border border-[#d7dfda] bg-white p-5 sm:p-6" aria-labelledby="transfer-history-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-xl font-semibold text-[#173226]" id="transfer-history-title">Recent transfers</h2>
        <span className="text-sm text-[#617168]">Latest 10</span>
      </div>
      {loading ? <Loader label="Loading transfers" /> : error ? (
        <div className="grid justify-items-start gap-3">
          <ErrorMessage>{error}</ErrorMessage>
          <button className="min-h-10 rounded-lg border border-[#174d38] px-4 font-semibold text-[#174d38]" type="button" onClick={onRetry}>Try again</button>
        </div>
      ) : items.length === 0 ? (
        <p className="m-0 rounded-lg bg-[#f6f8f6] p-5 text-sm text-[#617168]">Your transfer history will appear here.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#e4eae6] text-[#617168]">
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Recipient</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">Amount</th>
                <th className="px-3 py-3"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr className="border-b border-[#edf1ee] last:border-0" key={item.id}>
                  <td className="whitespace-nowrap px-3 py-4 text-[#617168]">{formatDate(item.createdAt)}</td>
                  <td className="px-3 py-4 font-medium text-[#26332d]">{item.recipient.name}<small className="block text-[#617168]">{item.recipient.accountNumber}</small></td>
                  <td className="px-3 py-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "COMPLETED" ? "bg-[#e2f2e8] text-[#17613c]" : item.status === "PENDING_OTP" ? "bg-[#fff4d6] text-[#765500]" : "bg-[#f1f3f2] text-[#526158]"}`}>
                      {item.status.replaceAll("_", " ").toLowerCase()}
                    </span>
                    {item.simulated && <small className="mt-1 block font-semibold text-amber-800">Demo only · no payment sent</small>}
                    {item.failureCode && <small className="mt-1 block text-[#617168]">{item.failureCode.replaceAll("_", " ").toLowerCase()}</small>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-right font-semibold text-[#26332d]">{formatMoney(item.amountPaise)}</td>
                  <td className="whitespace-nowrap px-3 py-4 text-right">
                    {item.status === "PENDING_OTP" && (
                      <button className="font-semibold text-[#174d38] underline underline-offset-2" type="button" onClick={() => onContinue(item)}>Continue</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function FundTransfer() {
  const dispatch = useDispatch();
  const { items: beneficiaries, loading: beneficiariesLoading, error: beneficiariesError, initialized } =
    useSelector((state) => state.beneficiaries);
  const { items: history, loading: historyLoading, error: historyError } = useSelector((state) => state.transfers);
  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState("");
  const [accountsRetry, setAccountsRetry] = useState(0);
  const [step, setStep] = useState("form");
  const [sourceAccountId, setSourceAccountId] = useState("");
  const [beneficiaryId, setBeneficiaryId] = useState("");
  const [transferType, setTransferType] = useState("INTERNAL");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [activeTransfer, setActiveTransfer] = useState(null);
  const [otp, setOtp] = useState("");
  const [otpRemaining, setOtpRemaining] = useState(0);
  const [resendRemaining, setResendRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [historyRetry, setHistoryRetry] = useState(0);
  const [successTransfer, setSuccessTransfer] = useState(null);

  const selectedAccount = useMemo(
    () => accounts.find((account) => account.id === sourceAccountId),
    [accounts, sourceAccountId]
  );
  const selectedBeneficiary = useMemo(
    () => beneficiaries.find((beneficiary) => beneficiary.id === beneficiaryId),
    [beneficiaries, beneficiaryId]
  );
  const amountPaise = parsePaise(amount);

  useEffect(() => {
    if (!initialized) dispatch(fetchBeneficiaries());
  }, [dispatch, initialized]);

  useEffect(() => {
    let active = true;
    setAccountsLoading(true);
    setAccountsError("");
    accountService.getAccounts()
      .then((response) => {
        if (active) {
          const nextAccounts = response.data.data;
          setAccounts(nextAccounts);
          setSourceAccountId((current) => current || nextAccounts.find((account) => account.status === "ACTIVE")?.id || "");
        }
      })
      .catch((requestError) => {
        if (active) setAccountsError(requestError.message || "Unable to load your accounts.");
      })
      .finally(() => {
        if (active) setAccountsLoading(false);
      });
    return () => { active = false; };
  }, [accountsRetry]);

  useEffect(() => {
    dispatch(fetchTransferHistory({ page: 1, limit: 10 }));
  }, [dispatch, historyRetry]);

  useEffect(() => {
    if (step !== "otp" || !activeTransfer) return undefined;
    const updateCountdowns = () => {
      const expiresAt = new Date(activeTransfer.otpExpiresAt).getTime();
      const canResendAt = new Date(activeTransfer.otpSentAt).getTime() + 60000;
      setOtpRemaining(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
      setResendRemaining(Math.max(0, Math.ceil((canResendAt - Date.now()) / 1000)));
    };
    updateCountdowns();
    const timer = window.setInterval(updateCountdowns, 1000);
    return () => window.clearInterval(timer);
  }, [activeTransfer, step]);

  const updateForm = (setter) => (value) => {
    setter(value);
    setIdempotencyKey("");
    setError("");
  };

  const review = (event) => {
    event.preventDefault();
    if (!selectedAccount || selectedAccount.status !== "ACTIVE") {
      setError("Choose an active source account.");
      return;
    }
    if (!selectedBeneficiary) {
      setError("Choose one of your saved beneficiaries.");
      return;
    }
    if (amountPaise === null) {
      setError("Enter an amount greater than ₹0.00 with no more than two decimal places.");
      return;
    }
    setError("");
    setStep("review");
  };

  const startTransfer = async () => {
    if (!selectedAccount || !selectedBeneficiary || amountPaise === null) return;
    const key = idempotencyKey || newIdempotencyKey();
    setIdempotencyKey(key);
    setBusy(true);
    setError("");
    try {
      const response = await transferService.createTransfer({
        sourceAccountId: selectedAccount.id,
        beneficiaryId: selectedBeneficiary.id,
        transferType,
        amountPaise,
        ...(reference.trim() ? { reference: reference.trim() } : {})
      }, key);
      const transfer = response.data.data;
      setActiveTransfer(transfer);
      setOtp("");
      setIdempotencyKey("");
      if (transfer.status === "COMPLETED") {
        setSuccessTransfer(transfer);
        setStep("complete");
        dispatch(fetchTransferHistory({ page: 1, limit: 10 }));
      } else {
        setStep("otp");
      }
    } catch (requestError) {
      setError(requestError.message || "Unable to start this transfer.");
      if (requestError.status === 409 || requestError.status === 503) setIdempotencyKey("");
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async (event) => {
    event.preventDefault();
    if (!activeTransfer) return;
    setBusy(true);
    setError("");
    try {
      const response = await transferService.verifyOtp(activeTransfer.id, otp);
      const completed = response.data.data;
      setActiveTransfer(completed);
      setSuccessTransfer(completed);
      setStep("complete");
      dispatch(fetchTransferHistory({ page: 1, limit: 10 }));
      setAccountsRetry((current) => current + 1);
    } catch (requestError) {
      setError(requestError.message || "Unable to verify this code.");
      if (requestError.status === 409 || requestError.status === 429 || requestError.status === 410) {
        dispatch(fetchTransferHistory({ page: 1, limit: 10 }));
        try {
          const response = await transferService.getTransfer(activeTransfer.id);
          setActiveTransfer(response.data.data);
          if (response.data.data.status !== "PENDING_OTP") setStep("form");
        } catch (refreshError) {
          setError(`${requestError.message || "Transfer verification failed."} ${refreshError.message || "Could not refresh the transfer status."}`);
          setStep("form");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const resendOtp = async () => {
    if (!activeTransfer) return;
    setBusy(true);
    setError("");
    try {
      const response = await transferService.resendOtp(activeTransfer.id);
      setActiveTransfer(response.data.data);
      setOtp("");
    } catch (requestError) {
      setError(requestError.message || "Unable to resend the verification code.");
    } finally {
      setBusy(false);
    }
  };

  const continueTransfer = (transfer) => {
    setActiveTransfer(transfer);
    setTransferType(transfer.transferType || "INTERNAL");
    setOtp("");
    setError("");
    setStep("otp");
  };

  const newTransfer = () => {
    setStep("form");
    setActiveTransfer(null);
    setSuccessTransfer(null);
    setAmount("");
    setReference("");
    setTransferType("INTERNAL");
    setOtp("");
    setIdempotencyKey("");
    setError("");
  };

  const activeAccounts = accounts.filter((account) => account.status === "ACTIVE");
  const transferRecipient = activeTransfer?.recipient || selectedBeneficiary;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8">
      <header className="grid gap-2">
        <p className="m-0 text-sm font-bold uppercase tracking-[0.14em] text-[#47745b]">Payments</p>
        <h1 className="m-0 text-3xl font-semibold tracking-tight text-[#173226] sm:text-4xl">Fund transfer</h1>
        <p className="m-0 max-w-3xl text-[#617168]">Transfers between My Bank accounts credit the recipient. External transfers are demo simulations only and do not send money outside this application. We email a one-time verification code before processing either type.</p>
      </header>

      {step === "complete" && successTransfer ? (
        <section className="grid justify-items-start gap-4 rounded-2xl border border-[#bad9c6] bg-[#f2f8f4] p-6 sm:p-8" aria-labelledby="transfer-complete-title">
          <span className="grid size-12 place-items-center rounded-full bg-[#dcefe2] text-2xl font-bold text-[#17613c]" aria-hidden="true">✓</span>
          <h2 className="m-0 text-2xl font-semibold text-[#173226]" id="transfer-complete-title">{successTransfer.simulated ? "Demo transfer recorded" : "Transfer complete"}</h2>
          <p className="m-0 text-[#45554c]">{successTransfer.simulated
            ? `${formatMoney(successTransfer.amountPaise)} was deducted from your demo balance and recorded for ${successTransfer.recipient.name}. No real money moved; the recipient received nothing.`
            : `${formatMoney(successTransfer.amountPaise)} was sent to ${successTransfer.recipient.name}.`}</p>
          <p className="m-0 text-sm text-[#617168]">Transfer reference: {successTransfer.id}</p>
          {successTransfer.reference && <p className="m-0 text-sm text-[#617168]">Your reference: {successTransfer.reference}</p>}
          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={newTransfer}>Make another transfer</Button>
            <Link className="inline-flex min-h-11 items-center rounded-lg border border-[#174d38] px-4 font-semibold text-[#174d38] no-underline hover:bg-[#edf4ef]" to="/accounts">View accounts</Link>
          </div>
        </section>
      ) : step === "otp" && activeTransfer ? (
        <section className="grid gap-5 rounded-2xl border border-[#d7dfda] bg-white p-5 sm:p-7" aria-labelledby="verify-transfer-title">
          <div className="grid gap-2">
            <p className="m-0 text-sm font-bold uppercase tracking-[0.12em] text-[#47745b]">Step 2 of 2</p>
            <h2 className="m-0 text-2xl font-semibold text-[#173226]" id="verify-transfer-title">Verify your transfer</h2>
            <p className="m-0 text-[#617168]">{activeTransfer.message || `We sent a verification code to ${activeTransfer.otpSentTo || "your registered email address"}.`}</p>
          </div>
          <dl className="grid gap-2 rounded-xl bg-[#f6f8f6] p-4 text-sm sm:grid-cols-2">
            <div><dt className="text-[#617168]">Recipient</dt><dd className="m-0 font-semibold text-[#26332d]">{transferRecipient?.name} · {transferRecipient?.accountNumber}</dd></div>
            <div><dt className="text-[#617168]">Amount</dt><dd className="m-0 font-semibold text-[#26332d]">{formatMoney(activeTransfer.amountPaise)}</dd></div>
          </dl>
          {activeTransfer.mockEmail && (
            <div className="grid gap-1 rounded-lg border border-blue-300 bg-blue-50 p-4 text-sm text-blue-900" role="status">
              <span className="font-semibold">Development mock OTP</span>
              {activeTransfer.mockOtp ? (
                <code className="w-fit rounded bg-white px-3 py-1 font-mono text-lg font-bold tracking-[0.3em]">
                  {activeTransfer.mockOtp}
                </code>
              ) : (
                <span>No code is available for this request. Use “Resend code” to generate and display a fresh one.</span>
              )}
              <span>This code is visible because mock email delivery is enabled for development.</span>
            </div>
          )}
          {activeTransfer.simulated && (
            <p className="m-0 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
              Demo simulation only: no money will leave My Bank or reach the external recipient. Verifying this request will debit your demo account and record the simulated transfer.
            </p>
          )}
          <form className="grid max-w-md gap-4" onSubmit={submitOtp}>
            <Input
              id="transferOtp"
              label="6-digit verification code"
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={6}
              pattern="[0-9]{6}"
              value={otp}
              onChange={(event) => { setOtp(event.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
            />
            <p className="m-0 text-sm text-[#617168]">
              {otpRemaining > 0 ? `Code expires in ${countdown(activeTransfer.otpExpiresAt)}.` : "This code has expired. Start a new transfer to receive another code."}
            </p>
            {error && <ErrorMessage>{error}</ErrorMessage>}
            <div className="flex flex-wrap gap-3">
              <Button type="submit" loading={busy} disabled={otp.length !== 6 || otpRemaining === 0}>Verify and transfer</Button>
              {otpRemaining > 0 && (
                <Button type="button" className="border border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]" loading={busy} disabled={resendRemaining > 0 || activeTransfer.otpResendCount >= 3} onClick={resendOtp}>
                  {activeTransfer.otpResendCount >= 3 ? "Resend limit reached" : resendRemaining > 0 ? `Resend in ${formatSeconds(resendRemaining)}` : "Resend code"}
                </Button>
              )}
              {otpRemaining === 0 && <Button type="button" className="border border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]" onClick={newTransfer}>Start a new transfer</Button>}
            </div>
          </form>
          <p className="m-0 text-sm text-[#617168]">Never share your verification code with anyone, including My Bank staff.</p>
        </section>
      ) : (
        <section className="grid gap-5 rounded-2xl border border-[#d7dfda] bg-white p-5 sm:p-7" aria-labelledby="transfer-form-title">
          {step === "form" ? (
            <>
              <div className="grid gap-2">
                <p className="m-0 text-sm font-bold uppercase tracking-[0.12em] text-[#47745b]">Step 1 of 2</p>
                <h2 className="m-0 text-2xl font-semibold text-[#173226]" id="transfer-form-title">Choose where to send money</h2>
              </div>
              {accountsLoading ? <Loader label="Loading your accounts" /> : accountsError ? (
                <div className="grid justify-items-start gap-3">
                  <ErrorMessage>{accountsError}</ErrorMessage>
                  <button className="min-h-10 rounded-lg border border-[#174d38] px-4 font-semibold text-[#174d38]" type="button" onClick={() => setAccountsRetry((current) => current + 1)}>Try again</button>
                </div>
              ) : activeAccounts.length === 0 ? (
                <ErrorMessage>You need an active My Bank account to make a transfer.</ErrorMessage>
              ) : beneficiariesLoading && !initialized ? <Loader label="Loading beneficiaries" /> : beneficiariesError && beneficiaries.length === 0 ? (
                <div className="grid justify-items-start gap-3">
                  <ErrorMessage>{beneficiariesError}</ErrorMessage>
                  <button className="min-h-10 rounded-lg border border-[#174d38] px-4 font-semibold text-[#174d38]" type="button" onClick={() => dispatch(fetchBeneficiaries())}>Try again</button>
                </div>
              ) : beneficiaries.length === 0 ? (
                <div className="grid justify-items-start gap-3">
                  <p className="m-0 text-[#617168]">Add a beneficiary before starting a transfer.</p>
                  <Link className="font-semibold text-[#174d38] underline" to="/beneficiaries/new">Add beneficiary</Link>
                </div>
              ) : (
                <form className="grid max-w-2xl gap-5" onSubmit={review}>
                  <label className="grid gap-2 font-bold text-[#26332d]" htmlFor="sourceAccount">
                    From account
                    <select className="min-h-11 rounded-lg border border-[#9da7a1] bg-white px-3 font-normal" id="sourceAccount" value={sourceAccountId} onChange={(event) => updateForm(setSourceAccountId)(event.target.value)}>
                      <option value="">Select an account</option>
                      {activeAccounts.map((account) => <option value={account.id} key={account.id}>{account.accountType} · •••• {account.accountNumber.slice(-4)} · {formatMoney(account.balancePaise)} available</option>)}
                    </select>
                  </label>
                  <label className="grid gap-2 font-bold text-[#26332d]" htmlFor="beneficiary">
                    To beneficiary
                    <select className="min-h-11 rounded-lg border border-[#9da7a1] bg-white px-3 font-normal" id="beneficiary" value={beneficiaryId} onChange={(event) => updateForm(setBeneficiaryId)(event.target.value)}>
                      <option value="">Select a beneficiary</option>
                      {beneficiaries.map((item) => <option value={item.id} key={item.id}>{item.name} · •••• {item.beneficiaryAccountNumber.slice(-4)}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-2 font-bold text-[#26332d]" htmlFor="transferType">
                    Transfer type
                    <select className="min-h-11 rounded-lg border border-[#9da7a1] bg-white px-3 font-normal" id="transferType" value={transferType} onChange={(event) => updateForm(setTransferType)(event.target.value)}>
                      <option value="INTERNAL">My Bank account</option>
                      <option value="EXTERNAL_DEMO">External bank (demo simulation only)</option>
                    </select>
                  </label>
                  {transferType === "EXTERNAL_DEMO" && (
                    <p className="m-0 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="note">
                      Demo only: this does not send money to another bank. After OTP verification, the amount is deducted from your demo balance and recorded as a simulated external transfer; the recipient receives nothing.
                    </p>
                  )}
                  <Input
                    id="transferAmount"
                    label="Amount (INR)"
                    inputMode="decimal"
                    placeholder="0.00"
                    maxLength={12}
                    value={amount}
                    onChange={(event) => updateForm(setAmount)(event.target.value)}
                    hint={selectedAccount ? `Available balance: ${formatMoney(selectedAccount.balancePaise)}` : "Enter an amount in rupees and paise"}
                  />
                  <Input
                    id="transferReference"
                    label="Payment reference (optional)"
                    maxLength={18}
                    value={reference}
                    onChange={(event) => updateForm(setReference)(event.target.value)}
                  />
                  {error && <ErrorMessage>{error}</ErrorMessage>}
                  <Button type="submit">Review transfer</Button>
                </form>
              )}
            </>
          ) : (
            <div className="grid gap-5">
              <div className="grid gap-2">
                <p className="m-0 text-sm font-bold uppercase tracking-[0.12em] text-[#47745b]">Review</p>
                <h2 className="m-0 text-2xl font-semibold text-[#173226]" id="transfer-form-title">Check the transfer details</h2>
                <p className="m-0 text-[#617168]">We will email a one-time code to the email address registered to your account.</p>
              </div>
              <dl className="grid gap-4 rounded-xl bg-[#f6f8f6] p-5 sm:grid-cols-2">
                <div><dt className="text-sm text-[#617168]">From</dt><dd className="mt-1 font-semibold text-[#26332d]">{selectedAccount?.accountType} · •••• {selectedAccount?.accountNumber.slice(-4)}</dd></div>
                <div><dt className="text-sm text-[#617168]">To</dt><dd className="mt-1 font-semibold text-[#26332d]">{selectedBeneficiary?.name} · •••• {selectedBeneficiary?.beneficiaryAccountNumber.slice(-4)}</dd></div>
                <div><dt className="text-sm text-[#617168]">Amount</dt><dd className="mt-1 text-2xl font-semibold text-[#173226]">{formatMoney(amountPaise || 0)}</dd></div>
                <div><dt className="text-sm text-[#617168]">Reference</dt><dd className="mt-1 font-semibold text-[#26332d]">{reference.trim() || "None"}</dd></div>
              </dl>
              {transferType === "EXTERNAL_DEMO" && (
                <p className="m-0 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
                  Demo simulation only: no money will leave My Bank or reach the external recipient. Verifying this request will debit your demo account and record the simulated transfer.
                </p>
              )}
              {error && <ErrorMessage>{error}</ErrorMessage>}
              <div className="flex flex-wrap gap-3">
                <Button className="border border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]" type="button" disabled={busy} onClick={() => setStep("form")}>Back to edit</Button>
                <Button type="button" loading={busy} onClick={startTransfer}>Send OTP and continue</Button>
              </div>
              <p className="m-0 text-xs text-[#617168]">My Bank transfers credit an active My Bank account. External transfers are demo simulations only and do not send money outside this application.</p>
            </div>
          )}
        </section>
      )}

      <TransferHistory
        items={history}
        loading={historyLoading}
        error={historyError}
        onRetry={() => setHistoryRetry((current) => current + 1)}
        onContinue={continueTransfer}
      />
    </div>
  );
}
