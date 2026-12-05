import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { Button } from "../../components/Button/Button.jsx";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";
import { Input } from "../../components/Input/Input.jsx";
import { Loader } from "../../components/Loader/Loader.jsx";
import { AccountMoneyActions } from "./AccountMoneyActions.jsx";
import { accountService } from "./accountService.js";

const moneyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR"
});

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric"
});

function formatMoney(amountPaise) {
  return moneyFormatter.format(amountPaise / 100);
}

function parsePaise(value) {
  const normalized = value.trim();
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [rupees, paise = ""] = normalized.split(".");
  const amount = Number(rupees) * 100 + Number((paise + "00").slice(0, 2));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : dateFormatter.format(date);
}

function maskAccountNumber(value) {
  return value.length > 4 ? `•••• ${value.slice(-4)}` : value;
}

function AccountSummaryCard({ account, selected, canOperate, onBalanceChanged }) {
  return (
    <article className={`grid gap-5 rounded-2xl border p-5 transition sm:p-6 ${selected ? "border-[#174d38] bg-[#f2f7f4] shadow-sm" : "border-[#d7dfda] bg-white hover:border-[#9bb5a6]"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-[#617168]">{account.accountType} account</p>
          <p className="mt-2 text-sm text-[#45554c]">{maskAccountNumber(account.accountNumber)} <span aria-hidden="true">·</span> {account.sortCode}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${account.status === "ACTIVE" ? "bg-[#e2f2e8] text-[#17613c]" : "bg-[#f1f3f2] text-[#526158]"}`}>
          {account.status.toLowerCase()}
        </span>
      </div>
      <div>
        <p className="m-0 text-sm text-[#617168]">Current balance</p>
        <p className="mt-1 text-3xl font-semibold tracking-tight text-[#173226]">{formatMoney(account.balancePaise)}</p>
      </div>
      <Link
        className={`inline-flex min-h-10 items-center justify-center rounded-lg border px-4 text-sm font-semibold no-underline transition ${selected ? "border-[#174d38] bg-[#174d38] text-white hover:bg-[#0d3d2b]" : "border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]"}`}
        aria-current={selected ? "page" : undefined}
        to={`/accounts/${encodeURIComponent(account.id)}`}
      >
        {selected ? "Viewing activity" : "View activity"}
      </Link>
      {canOperate && <AccountMoneyActions account={account} onComplete={onBalanceChanged} />}
    </article>
  );
}

export function AccountSummary() {
  const { accountId } = useParams();
  const canOpenAccount = useSelector((state) => state.auth.user?.role === "CUSTOMER");
  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState("");
  const [accountsRetry, setAccountsRetry] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState("");
  const [transactionsRetry, setTransactionsRetry] = useState(0);
  const [showOpenAccountForm, setShowOpenAccountForm] = useState(false);
  const [newAccountType, setNewAccountType] = useState("CURRENT");
  const [openingDeposit, setOpeningDeposit] = useState("");
  const [openingAccount, setOpeningAccount] = useState(false);
  const [openAccountError, setOpenAccountError] = useState("");
  const [openAccountSuccess, setOpenAccountSuccess] = useState("");

  useEffect(() => {
    let active = true;
    setAccountsLoading(true);
    setAccountsError("");

    accountService.getAccounts()
      .then((response) => {
        if (active) setAccounts(response.data.data);
      })
      .catch((error) => {
        if (active) setAccountsError(error.message || "Unable to load your accounts.");
      })
      .finally(() => {
        if (active) setAccountsLoading(false);
      });

    return () => { active = false; };
  }, [accountsRetry]);

  const selectedAccount = useMemo(
    () => accounts.find((account) => account.id === accountId) || (!accountId ? accounts[0] : null),
    [accountId, accounts]
  );

  useEffect(() => {
    if (!selectedAccount) {
      setTransactions([]);
      setTransactionsLoading(false);
      setTransactionsError("");
      return undefined;
    }

    let active = true;
    setTransactions([]);
    setTransactionsLoading(true);
    setTransactionsError("");

    accountService.getTransactions(selectedAccount.id, { page: 1, limit: 5 })
      .then((response) => {
        if (active) setTransactions(response.data.data);
      })
      .catch((error) => {
        if (active) setTransactionsError(error.message || "Unable to load recent activity.");
      })
      .finally(() => {
        if (active) setTransactionsLoading(false);
      });

    return () => { active = false; };
  }, [selectedAccount, transactionsRetry]);

  const combinedBalance = accounts.reduce((total, account) => total + account.balancePaise, 0);
  const availableAccountTypes = ["CURRENT", "SAVINGS"].filter(
    (type) => !accounts.some((account) => account.accountType === type)
  );
  const openingAmountPaise = parsePaise(openingDeposit);

  const openAccount = async (event) => {
    event.preventDefault();
    if (!availableAccountTypes.includes(newAccountType)) {
      setOpenAccountError("You can have only one Current and one Savings account.");
      return;
    }
    if (openingAmountPaise === null) {
      setOpenAccountError("Enter an initial deposit greater than ₹0.00 with up to two decimal places.");
      return;
    }
    setOpeningAccount(true);
    setOpenAccountError("");
    setOpenAccountSuccess("");
    try {
      const response = await accountService.openAccount({
        accountType: newAccountType,
        openingAmountPaise
      });
      const account = response.data.data;
      setShowOpenAccountForm(false);
      setOpeningDeposit("");
      setOpenAccountSuccess(
        `Your ${account.accountType.toLowerCase()} account is open with a simulated initial deposit of ${formatMoney(account.balancePaise)}. Account ending ${account.accountNumber.slice(-4)}.`
      );
      setAccountsRetry((current) => current + 1);
    } catch (error) {
      setOpenAccountError(error.message || "Unable to open an account. Please try again.");
    } finally {
      setOpeningAccount(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <p className="m-0 text-sm font-bold uppercase tracking-[0.14em] text-[#47745b]">Your banking</p>
          <h1 className="m-0 text-3xl font-semibold tracking-tight text-[#173226] sm:text-4xl">Account summary</h1>
          <p className="m-0 max-w-2xl text-[#617168]">A clear view of your accounts and the latest activity. You can have one Current and one Savings account.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {accountId && (
            <Link className="text-sm font-semibold text-[#174d38] underline underline-offset-4 hover:text-[#0d3d2b]" to="/accounts">
              Back to account summary
            </Link>
          )}
          {canOpenAccount && availableAccountTypes.length > 0 && (
            <Button type="button" onClick={() => {
              setShowOpenAccountForm((current) => !current);
              setNewAccountType(availableAccountTypes[0]);
              setOpenAccountError("");
            }}>
              {showOpenAccountForm ? "Cancel" : "Open an account"}
            </Button>
          )}
        </div>
      </header>

      {openAccountSuccess && (
        <p className="m-0 rounded-lg border border-[#bad9c6] bg-[#f2f8f4] p-4 text-sm font-medium text-[#17613c]" role="status">
          {openAccountSuccess}
        </p>
      )}

      {canOpenAccount && showOpenAccountForm && (
        <section className="grid gap-4 rounded-2xl border border-[#d7dfda] bg-white p-5 sm:p-6" aria-labelledby="open-account-title">
          <div className="grid gap-1">
            <h2 className="m-0 text-xl font-semibold text-[#173226]" id="open-account-title">Open a new account</h2>
            <p className="m-0 text-sm text-[#617168]">You can open one Current and one Savings account. The initial deposit is simulated and recorded in your transaction history.</p>
          </div>
          <form className="grid max-w-xl gap-4" onSubmit={openAccount}>
            <label className="grid gap-2 font-semibold text-[#26332d]" htmlFor="newAccountType">
              Account type
              <select
                className="min-h-11 rounded-lg border border-[#9da7a1] bg-white px-3 font-normal"
                id="newAccountType"
                value={newAccountType}
                onChange={(event) => setNewAccountType(event.target.value)}
              >
                {availableAccountTypes.map((type) => (
                  <option value={type} key={type}>{type === "CURRENT" ? "Current account" : "Savings account"}</option>
                ))}
              </select>
            </label>
            <Input
              id="openingDeposit"
              label="Initial deposit (INR)"
              inputMode="decimal"
              placeholder="0.00"
              maxLength={12}
              value={openingDeposit}
              error={openingDeposit && openingAmountPaise === null
                ? "Enter a valid amount above ₹0.00 with up to two decimal places."
                : undefined}
              onChange={(event) => {
                setOpeningDeposit(event.target.value);
                setOpenAccountError("");
              }}
              hint="Required. Demo-only money; it will be recorded as an opening deposit."
            />
            <div className="flex flex-wrap gap-3">
              <Button type="submit" loading={openingAccount} disabled={openingAmountPaise === null}>Open account and add money</Button>
              <Button
                type="button"
                className="border border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]"
                disabled={openingAccount}
                onClick={() => { setShowOpenAccountForm(false); setOpeningDeposit(""); }}
              >
                Cancel
              </Button>
            </div>
          </form>
          {openAccountError && <ErrorMessage>{openAccountError}</ErrorMessage>}
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Account overview">
        <article className="rounded-2xl bg-[#174d38] p-5 text-white sm:p-6">
          <p className="m-0 text-sm font-medium text-white/75">Combined balances</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            {accountsLoading || accountsError ? "—" : formatMoney(combinedBalance)}
          </p>
          <p className="mt-2 text-sm text-white/75">Across all your accounts</p>
        </article>
        <article className="rounded-2xl border border-[#d7dfda] bg-white p-5 sm:p-6">
          <p className="m-0 text-sm font-medium text-[#617168]">Your accounts</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[#173226]">
            {accountsLoading || accountsError ? "—" : accounts.length}
          </p>
          <p className="mt-2 text-sm text-[#617168]">Current and savings accounts</p>
        </article>
      </section>

      <section className="grid gap-4" aria-labelledby="accounts-heading">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="m-0 text-xl font-semibold text-[#173226]" id="accounts-heading">Your accounts</h2>
          {!accountsLoading && accounts.length > 0 && (
            <span className="text-sm text-[#617168]">{accounts.length} {accounts.length === 1 ? "account" : "accounts"}</span>
          )}
        </div>

        {accountsLoading ? <Loader label="Loading your accounts" /> : accountsError ? (
          <div className="grid justify-items-start gap-3">
            <ErrorMessage>{accountsError}</ErrorMessage>
            <button className="min-h-10 rounded-lg border border-[#174d38] px-4 text-sm font-semibold text-[#174d38] hover:bg-[#edf4ef]" type="button" onClick={() => setAccountsRetry((current) => current + 1)}>
              Try again
            </button>
          </div>
        ) : accounts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#b8c8bf] bg-white p-8 text-center">
            <h3 className="m-0 text-lg font-semibold text-[#173226]">No accounts yet</h3>
            <p className="mt-2 text-sm text-[#617168]">Your accounts will appear here when they are available.</p>
          </div>
        ) : accountId && !selectedAccount ? (
          <div className="grid justify-items-start gap-3">
            <ErrorMessage>That account could not be found.</ErrorMessage>
            <Link className="font-semibold text-[#174d38] underline" to="/accounts">Return to account summary</Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {accounts.map((account) => (
              <AccountSummaryCard
                key={account.id}
                account={account}
                selected={account.id === selectedAccount?.id}
                canOperate={canOpenAccount}
                onBalanceChanged={() => setAccountsRetry((current) => current + 1)}
              />
            ))}
          </div>
        )}
      </section>

      {!accountsLoading && !accountsError && selectedAccount && (
        <section className="grid gap-4 rounded-2xl border border-[#d7dfda] bg-white p-5 sm:p-6" aria-labelledby="activity-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="m-0 text-xl font-semibold text-[#173226]" id="activity-heading">Recent activity</h2>
              <p className="mt-1 text-sm text-[#617168]">{selectedAccount.accountType} account · {maskAccountNumber(selectedAccount.accountNumber)}</p>
            </div>
            <span className="text-sm text-[#617168]">Latest 5 transactions</span>
          </div>

          {transactionsLoading ? <Loader label="Loading recent activity" /> : transactionsError ? (
            <div className="grid justify-items-start gap-3">
              <ErrorMessage>{transactionsError}</ErrorMessage>
              <button className="min-h-10 rounded-lg border border-[#174d38] px-4 text-sm font-semibold text-[#174d38] hover:bg-[#edf4ef]" type="button" onClick={() => setTransactionsRetry((current) => current + 1)}>
                Try again
              </button>
            </div>
          ) : transactions.length === 0 ? (
            <p className="m-0 rounded-lg bg-[#f6f8f6] p-5 text-sm text-[#617168]">No transactions to show yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e4eae6] text-[#617168]">
                    <th className="whitespace-nowrap px-3 py-3 font-semibold">Date</th>
                    <th className="px-3 py-3 font-semibold">Description</th>
                    <th className="hidden px-3 py-3 font-semibold sm:table-cell">Type</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => {
                    const isCredit = transaction.direction === "CREDIT";
                    return (
                      <tr className="border-b border-[#edf1ee] last:border-0" key={transaction.id}>
                        <td className="whitespace-nowrap px-3 py-4 text-[#617168]">{formatDate(transaction.transactionDate)}</td>
                        <td className="px-3 py-4 font-medium text-[#26332d]">{transaction.description}</td>
                        <td className="hidden px-3 py-4 text-[#617168] sm:table-cell">{transaction.type.replaceAll("_", " ").toLowerCase()}</td>
                        <td className={`whitespace-nowrap px-3 py-4 text-right font-semibold ${isCredit ? "text-[#17613c]" : "text-[#26332d]"}`}>
                          <span className="sr-only">{isCredit ? "Credit " : "Debit "}</span>
                          {isCredit ? "+" : "−"}{formatMoney(transaction.amountPaise)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
