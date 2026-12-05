import { useState } from "react";
import { Button } from "../../components/Button/Button.jsx";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";
import { Input } from "../../components/Input/Input.jsx";
import { accountService } from "./accountService.js";

const moneyFormatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

function parsePaise(value) {
  const normalized = value.trim();
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [rupees, paise = ""] = normalized.split(".");
  const amount = Number(rupees) * 100 + Number((paise + "00").slice(0, 2));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

function createIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function AccountMoneyActions({ account, onComplete }) {
  const [action, setAction] = useState("");
  const [amount, setAmount] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const amountPaise = parsePaise(amount);

  const selectAction = (nextAction) => {
    setAction((current) => current === nextAction ? "" : nextAction);
    setAmount("");
    setIdempotencyKey("");
    setError("");
    setNotice("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!action || amountPaise === null) {
      setError("Enter an amount greater than ₹0.00 with no more than two decimal places.");
      return;
    }

    const key = idempotencyKey || createIdempotencyKey();
    setIdempotencyKey(key);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const request = action === "deposit"
        ? accountService.deposit(account.id, amountPaise, key)
        : accountService.withdraw(account.id, amountPaise, key);
      const response = await request;
      const result = response.data.data;
      const verb = action === "deposit" ? "added" : "withdrawn";
      setNotice(`${moneyFormatter.format(amountPaise / 100)} ${verb}. New balance: ${moneyFormatter.format(result.account.balancePaise / 100)}.`);
      setAction("");
      setAmount("");
      setIdempotencyKey("");
      onComplete();
    } catch (requestError) {
      setError(requestError.message || "Unable to update this account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-3 border-t border-[#e4eae6] pt-4">
      {account.status === "ACTIVE" && (
        <div className="flex flex-wrap gap-2">
          <button
            className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${action === "deposit" ? "border-[#174d38] bg-[#edf4ef] text-[#174d38]" : "border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]"}`}
            type="button"
            disabled={busy}
            aria-expanded={action === "deposit"}
            onClick={() => selectAction("deposit")}
          >
            Add money
          </button>
          <button
            className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${action === "withdraw" ? "border-[#174d38] bg-[#edf4ef] text-[#174d38]" : "border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]"}`}
            type="button"
            disabled={busy}
            aria-expanded={action === "withdraw"}
            onClick={() => selectAction("withdraw")}
          >
            Withdraw
          </button>
        </div>
      )}
      {account.status === "ACTIVE" && action === "deposit" && (
        <p className="m-0 text-xs text-[#617168]">Demo-only cash deposit. No real money or external payment method is used.</p>
      )}
      {account.status === "ACTIVE" && action && (
        <form className="grid gap-3" onSubmit={submit}>
          <Input
            id={`accountAmount-${account.id}`}
            label={`Amount to ${action === "deposit" ? "add" : "withdraw"} (INR)`}
            inputMode="decimal"
            placeholder="0.00"
            maxLength={12}
            disabled={busy}
            value={amount}
            error={amount && amountPaise === null ? "Enter a valid amount above ₹0.00 with up to two decimal places." : undefined}
            hint={action === "withdraw" ? `Available balance: ${moneyFormatter.format(account.balancePaise / 100)}` : undefined}
            onChange={(event) => {
              setAmount(event.target.value);
              setIdempotencyKey("");
              setError("");
              setNotice("");
            }}
          />
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={busy} disabled={amountPaise === null}>
              {action === "deposit" ? "Add money" : "Withdraw"}
            </Button>
            <Button
              className="border border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]"
              type="button"
              disabled={busy}
              onClick={() => selectAction(action)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
      {notice && <p className="m-0 text-sm font-medium text-[#17613c]" role="status">{notice}</p>}
    </div>
  );
}
