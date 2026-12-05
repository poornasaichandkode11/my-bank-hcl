import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Button } from "../../components/Button/Button.jsx";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";
import { Input } from "../../components/Input/Input.jsx";
import { Loader } from "../../components/Loader/Loader.jsx";
import { adminService } from "./adminService.js";

const pageSize = 10;

function formatMoney(amountPence, currency = "GBP") {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(amountPence / 100);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function AdminDashboard() {
  const currentCustomerId = useSelector((state) => state.auth.user?.customerId);
  const [customers, setCustomers] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: pageSize, total: 0, pages: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerDetails, setCustomerDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [transactionPage, setTransactionPage] = useState(1);
  const [transactionPagination, setTransactionPagination] = useState({ page: 1, limit: pageSize, total: 0, pages: 0 });
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState("");
  const [roleUpdatingCustomerId, setRoleUpdatingCustomerId] = useState("");
  const [roleDrafts, setRoleDrafts] = useState({});
  const [roleUpdateError, setRoleUpdateError] = useState("");
  const [roleUpdateMessage, setRoleUpdateMessage] = useState("");

  useEffect(() => {
    let active = true;
    setListLoading(true);
    setListError("");
    adminService.listCustomers({ page, limit: pageSize, search })
      .then((response) => {
        if (!active) return;
        setCustomers(response.data.data);
        setPagination(response.data.pagination);
      })
      .catch((error) => {
        if (active) setListError(error.message);
      })
      .finally(() => {
        if (active) setListLoading(false);
      });
    return () => { active = false; };
  }, [page, search]);

  useEffect(() => {
    if (!selectedCustomerId) return undefined;
    let active = true;
    setDetailsLoading(true);
    setDetailsError("");
    adminService.getCustomer(selectedCustomerId)
      .then((response) => {
        if (active) setCustomerDetails(response.data.data);
      })
      .catch((error) => {
        if (active) setDetailsError(error.message);
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });
    return () => { active = false; };
  }, [selectedCustomerId]);

  useEffect(() => {
    if (!selectedCustomerId) return undefined;
    let active = true;
    setTransactionsLoading(true);
    setTransactionsError("");
    adminService.getCustomerTransactions(selectedCustomerId, { page: transactionPage, limit: pageSize })
      .then((response) => {
        if (!active) return;
        setTransactions(response.data.data);
        setTransactionPagination(response.data.pagination);
      })
      .catch((error) => {
        if (active) setTransactionsError(error.message);
      })
      .finally(() => {
        if (active) setTransactionsLoading(false);
      });
    return () => { active = false; };
  }, [selectedCustomerId, transactionPage]);

  const searchCustomers = (event) => {
    event.preventDefault();
    setSelectedCustomerId("");
    setCustomerDetails(null);
    setPage(1);
    setSearch(searchInput.trim());
  };

  const selectCustomer = (customerId) => {
    if (customerId === selectedCustomerId) return;
    setCustomerDetails(null);
    setTransactions([]);
    setSelectedCustomerId(customerId);
    setTransactionPage(1);
  };

  const updateCustomerRole = async (customerId, role) => {
    setRoleUpdateError("");
    setRoleUpdateMessage("");
    setRoleUpdatingCustomerId(customerId);
    try {
      const response = await adminService.updateCustomerRole(customerId, role);
      const updatedCustomer = response.data.data;
      setCustomers((current) => current.map((customer) => (
        customer.customerId === customerId ? updatedCustomer : customer
      )));
      setCustomerDetails((current) => (
        current?.customer.customerId === customerId
          ? { ...current, customer: updatedCustomer }
          : current
      ));
      setRoleDrafts((current) => {
        const next = { ...current };
        delete next[customerId];
        return next;
      });
      setRoleUpdateMessage(`Updated ${customerId} to ${role}.`);
    } catch (error) {
      setRoleUpdateError(error.response?.data?.message || error.message);
    } finally {
      setRoleUpdatingCustomerId("");
    }
  };

  const pageButtonClass = "min-h-9 rounded-md border border-[#174d38] px-3 text-[#174d38] disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <p className="m-0 text-sm font-bold uppercase tracking-wide text-[#174d38]">Administration</p>
        <h1 className="m-0 text-3xl font-bold text-[#173226]">Customers</h1>
        <p className="m-0 text-[#45554c]">Customer, account, beneficiary, and transaction overview with role management.</p>
      </header>

      <section className="grid gap-4 rounded-xl border border-[#d7dfda] bg-white p-5" aria-labelledby="customer-list-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="m-0 text-xl font-bold text-[#173226]" id="customer-list-title">All customers</h2>
            <p className="mt-1 text-sm text-[#45554c]">{pagination.total} customer records</p>
          </div>
          <form className="flex w-full max-w-xl items-end gap-3" onSubmit={searchCustomers}>
            <div className="flex-1">
              <Input id="customerSearch" label="Search customers" placeholder="Customer ID, name, or email" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </div>

        <ErrorMessage>{listError}</ErrorMessage>
        {listLoading ? <Loader label="Loading customers" /> : customers.length === 0 ? (
          <p className="m-0 py-4 text-[#45554c]">No customers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#d7dfda] text-[#45554c]">
                  <th className="px-3 py-2 font-semibold">Customer ID</th>
                  <th className="px-3 py-2 font-semibold">Name</th>
                  <th className="px-3 py-2 font-semibold">Email</th>
                  <th className="px-3 py-2 font-semibold">Role</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr className="border-b border-[#e7ece9] last:border-0" key={customer.id}>
                    <td className="whitespace-nowrap px-3 py-3 font-semibold">{customer.customerId}</td>
                    <td className="whitespace-nowrap px-3 py-3">{customer.firstName} {customer.lastName}</td>
                    <td className="px-3 py-3">{customer.email}</td>
                    <td className="px-3 py-3">
                      {customer.customerId === currentCustomerId ? (
                        <span>{customer.role} (you)</span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Role for ${customer.customerId}`}
                            className="min-h-9 rounded-md border border-[#aab8b0] bg-white px-2 text-[#173226] disabled:opacity-60"
                            disabled={Boolean(roleUpdatingCustomerId)}
                            value={roleDrafts[customer.customerId] || customer.role}
                            onChange={(event) => setRoleDrafts((current) => ({
                              ...current,
                              [customer.customerId]: event.target.value
                            }))}
                          >
                            <option value="CUSTOMER">Customer</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                          {(roleDrafts[customer.customerId] || customer.role) !== customer.role && (
                            <Button
                              type="button"
                              className="min-h-9 px-3 py-1.5"
                              disabled={Boolean(roleUpdatingCustomerId)}
                              loading={roleUpdatingCustomerId === customer.customerId}
                              onClick={() => updateCustomerRole(customer.customerId, roleDrafts[customer.customerId])}
                            >
                              Save
                            </Button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">{customer.isActive ? "Active" : "Inactive"}</td>
                    <td className="px-3 py-3 text-right">
                      <Button type="button" className="min-h-9 px-3 py-1.5" onClick={() => selectCustomer(customer.customerId)}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ErrorMessage>{roleUpdateError}</ErrorMessage>
        {roleUpdateMessage && <p className="m-0 text-sm text-[#174d38]" role="status">{roleUpdateMessage}</p>}

        <div className="flex items-center justify-end gap-3 text-sm text-[#45554c]">
          <span>Page {pagination.page} of {Math.max(pagination.pages, 1)}</span>
          <button className={pageButtonClass} type="button" disabled={page <= 1 || listLoading} onClick={() => setPage((current) => current - 1)}>Previous</button>
          <button className={pageButtonClass} type="button" disabled={page >= pagination.pages || listLoading} onClick={() => setPage((current) => current + 1)}>Next</button>
        </div>
      </section>

      {selectedCustomerId && (
        <section className="grid gap-5 rounded-xl border border-[#d7dfda] bg-white p-5" aria-labelledby="customer-details-title">
          {detailsLoading ? <Loader label="Loading customer details" /> : detailsError ? (
            <ErrorMessage>{detailsError}</ErrorMessage>
          ) : customerDetails && (
            <>
              <div>
                <h2 className="m-0 text-xl font-bold text-[#173226]" id="customer-details-title">
                  {customerDetails.customer.firstName} {customerDetails.customer.lastName}
                </h2>
                <p className="mt-1 text-sm text-[#45554c]">
                  {customerDetails.customer.customerId} | {customerDetails.customer.email} | {customerDetails.customer.isActive ? "Active" : "Inactive"}
                </p>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <section className="grid content-start gap-3" aria-labelledby="customer-accounts-title">
                  <h3 className="m-0 text-lg font-semibold text-[#173226]" id="customer-accounts-title">Accounts</h3>
                  {customerDetails.accounts.length === 0 ? <p className="m-0 text-sm text-[#45554c]">No accounts.</p> : customerDetails.accounts.map((account) => (
                    <article className="grid gap-1 rounded-lg border border-[#d7dfda] p-4 text-sm" key={account.id}>
                      <p className="m-0 font-semibold">{account.accountType} | {account.status}</p>
                      <p className="m-0">Account: {account.accountNumber} | Sort code: {account.sortCode}</p>
                      <p className="m-0 font-semibold">{formatMoney(account.balancePence, account.currency)}</p>
                    </article>
                  ))}
                </section>

                <section className="grid content-start gap-3" aria-labelledby="customer-beneficiaries-title">
                  <h3 className="m-0 text-lg font-semibold text-[#173226]" id="customer-beneficiaries-title">Beneficiaries</h3>
                  {customerDetails.beneficiaries.length === 0 ? <p className="m-0 text-sm text-[#45554c]">No beneficiaries.</p> : customerDetails.beneficiaries.map((beneficiary) => (
                    <article className="grid gap-1 rounded-lg border border-[#d7dfda] p-4 text-sm" key={beneficiary.id}>
                      <p className="m-0 font-semibold">{beneficiary.name} | {beneficiary.isActive ? "Active" : "Inactive"}</p>
                      <p className="m-0">Account: {beneficiary.beneficiaryAccountNumber} | Sort code: {beneficiary.beneficiarySortCode}</p>
                    </article>
                  ))}
                </section>
              </div>

              <section className="grid gap-3" aria-labelledby="customer-transactions-title">
                <h3 className="m-0 text-lg font-semibold text-[#173226]" id="customer-transactions-title">Transaction history</h3>
                <ErrorMessage>{transactionsError}</ErrorMessage>
                {transactionsLoading ? <Loader label="Loading transactions" /> : transactions.length === 0 ? (
                  <p className="m-0 text-sm text-[#45554c]">No transactions.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#d7dfda] text-[#45554c]">
                          <th className="px-3 py-2 font-semibold">Date</th>
                          <th className="px-3 py-2 font-semibold">Account</th>
                          <th className="px-3 py-2 font-semibold">Description</th>
                          <th className="px-3 py-2 font-semibold">Type</th>
                          <th className="px-3 py-2 text-right font-semibold">Amount</th>
                          <th className="px-3 py-2 text-right font-semibold">Balance after</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.map((transaction) => {
                          const account = customerDetails.accounts.find((item) => item.id === transaction.accountId);
                          return (
                            <tr className="border-b border-[#e7ece9] last:border-0" key={transaction.id}>
                              <td className="whitespace-nowrap px-3 py-3">{formatDate(transaction.transactionDate)}</td>
                              <td className="whitespace-nowrap px-3 py-3">{account?.accountNumber || "-"}</td>
                              <td className="px-3 py-3">{transaction.description}</td>
                              <td className="whitespace-nowrap px-3 py-3">{transaction.type}</td>
                              <td className="whitespace-nowrap px-3 py-3 text-right">{transaction.direction === "DEBIT" ? "-" : "+"}{formatMoney(transaction.amountPence, transaction.currency)}</td>
                              <td className="whitespace-nowrap px-3 py-3 text-right">{formatMoney(transaction.balanceAfterPence, transaction.currency)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className="flex items-center justify-end gap-3 text-sm text-[#45554c]">
                  <span>Page {transactionPagination.page} of {Math.max(transactionPagination.pages, 1)}</span>
                  <button className={pageButtonClass} type="button" disabled={transactionPage <= 1 || transactionsLoading} onClick={() => setTransactionPage((current) => current - 1)}>Previous</button>
                  <button className={pageButtonClass} type="button" disabled={transactionPage >= transactionPagination.pages || transactionsLoading} onClick={() => setTransactionPage((current) => current + 1)}>Next</button>
                </div>
              </section>
            </>
          )}
        </section>
      )}
    </div>
  );
}
