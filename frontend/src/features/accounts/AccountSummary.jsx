import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";
import { Loader } from "../../components/Loader/Loader.jsx";
import { accountService } from "./accountService.js";

const moneyFormatter = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP"
});

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric"
});

function formatMoney(amountPence) {
  return moneyFormatter.format(amountPence / 100);
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : dateFormatter.format(date);
}

function maskAccountNumber(value) {
  return value.length > 4 ? `•••• ${value.slice(-4)}` : value;
}

function AccountSummaryCard({ account, selected }) {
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
        <p className="mt-1 text-3xl font-semibold tracking-tight text-[#173226]">{formatMoney(account.balancePence)}</p>
      </div>
      <Link
        className={`inline-flex min-h-10 items-center justify-center rounded-lg border px-4 text-sm font-semibold no-underline transition ${selected ? "border-[#174d38] bg-[#174d38] text-white hover:bg-[#0d3d2b]" : "border-[#b8c8bf] bg-white text-[#174d38] hover:bg-[#edf4ef]"}`}
        aria-current={selected ? "page" : undefined}
        to={`/accounts/${encodeURIComponent(account.id)}`}
      >
        {selected ? "Viewing activity" : "View activity"}
      </Link>
    </article>
  );
}

export function AccountSummary() {
  const { accountId } = useParams();
  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState("");
  const [accountsRetry, setAccountsRetry] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState("");
  const [transactionsRetry, setTransactionsRetry] = useState(0);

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

  const combinedBalance = accounts.reduce((total, account) => total + account.balancePence, 0);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <p className="m-0 text-sm font-bold uppercase tracking-[0.14em] text-[#47745b]">Your banking</p>
          <h1 className="m-0 text-3xl font-semibold tracking-tight text-[#173226] sm:text-4xl">Account summary</h1>
          <p className="m-0 max-w-2xl text-[#617168]">A clear view of your accounts and the latest activity.</p>
        </div>
        {accountId && (
          <Link className="text-sm font-semibold text-[#174d38] underline underline-offset-4 hover:text-[#0d3d2b]" to="/accounts">
            Back to account summary
          </Link>
        )}
      </header>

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
              <AccountSummaryCard key={account.id} account={account} selected={account.id === selectedAccount?.id} />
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
                          {isCredit ? "+" : "−"}{formatMoney(transaction.amountPence)}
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
