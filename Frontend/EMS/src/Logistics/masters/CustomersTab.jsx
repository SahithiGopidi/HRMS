import React, { useMemo, useState } from "react";
import { FaEdit, FaMapPin, FaPlus, FaSearch, FaTrash } from "react-icons/fa";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import ConfirmActionModal from "../components/ConfirmActionModal";
import LogisticsModal from "../components/LogisticsModal";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import { LogisticsInput, LogisticsSelect, LogisticsTextarea } from "../components/LogisticsFormControls";
import logisticsMastersService from "../services/logisticsMastersService";
import CustomerAddressesModal from "./CustomerAddressesModal";
import { validateCustomerForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

const EMPTY_CUST = {
  customerCode: "",
  customerName: "",
  customerType: "CORPORATE",
  contactPerson: "",
  phone: "",
  email: "",
  taxNumber: "",
  creditLimit: 0,
  paymentTermsDays: 30,
  billingAddress: "",
  notes: "",
  isActive: true,
};

function CustomersTab({ items, perms, onReload }) {
  const [search, setSearch] = useState("");
  const [custModal, setCustModal] = useState(false);
  const [editingCust, setEditingCust] = useState(null);
  const [custForm, setCustForm] = useState(EMPTY_CUST);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [addressCustomerId, setAddressCustomerId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((c) =>
      `${c.customerCode || ""} ${c.customerName || ""} ${c.contactPerson || ""}`.toLowerCase().includes(q)
    );
  }, [items, search]);

  const activeAddressCustomer = useMemo(
    () => items.find((c) => c.id === addressCustomerId) || null,
    [items, addressCustomerId]
  );

  const openCustModal = (cust = null) => {
    setEditingCust(cust);
    setErrors({});
    setCustForm(cust ? { ...EMPTY_CUST, ...cust } : EMPTY_CUST);
    setCustModal(true);
  };

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setCustForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveCust = async (e) => {
    e.preventDefault();
    const validation = validateCustomerForm(custForm);
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const payload = {
        ...custForm,
        customerCode: custForm.customerCode ? custForm.customerCode.trim().toUpperCase() : "",
        customerName: custForm.customerName.trim(),
        creditLimit: Number(custForm.creditLimit || 0),
        paymentTermsDays: Number(custForm.paymentTermsDays ?? 30),
      };
      if (editingCust) {
        await logisticsMastersService.updateCustomer(editingCust.id, payload);
        toastSuccess("Customer updated.");
      } else {
        await logisticsMastersService.createCustomer(payload);
        toastSuccess("Customer created.");
      }
      setCustModal(false);
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to save customer."));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await logisticsMastersService.deleteCustomer(deleteTarget.id);
      toastSuccess("Customer deleted.");
      setDeleteTarget(null);
      await onReload();
    } catch (err) {
      toastError(err?.response?.data?.message || "Failed to delete customer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="logistics-card">
      <div className="logistics-toolbar">
        <div className="logistics-toolbar-group">
          <h2 className="logistics-card-title">Customers & Addresses</h2>
          <div style={{ position: "relative" }}>
            <input
              className="logistics-input"
              style={{ width: "240px", paddingLeft: "30px" }}
              placeholder="Search customer code or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <FaSearch style={{ position: "absolute", left: "10px", top: "11px", color: "#94a3b8", fontSize: "12px" }} />
          </div>
        </div>
        {perms.canAdd && (
          <button type="button" className="logistics-btn logistics-btn-primary" onClick={() => openCustModal(null)}>
            <FaPlus /> Add Customer
          </button>
        )}
      </div>

      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Customer Name</th>
              <th>Type</th>
              <th>Contact</th>
              <th>Terms (Days)</th>
              <th>Addresses</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8}><EmptyState message="No logistics customers found." /></td></tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.customerCode}</strong></td>
                  <td>{c.customerName}</td>
                  <td>{c.customerType}</td>
                  <td>{c.contactPerson || "—"} {c.phone ? `(${c.phone})` : ""}</td>
                  <td>{c.paymentTermsDays}</td>
                  <td>
                    <button type="button" className="logistics-btn logistics-btn-sm" onClick={() => setAddressCustomerId(c.id)}>
                      <FaMapPin /> Manage ({(c.addresses || []).length})
                    </button>
                  </td>
                  <td><LogisticsStatusBadge status={c.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {perms.canEdit && <button type="button" className="logistics-btn logistics-btn-sm" onClick={() => openCustModal(c)}><FaEdit /></button>}
                      {perms.canDelete && <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" onClick={() => setDeleteTarget(c)}><FaTrash /></button>}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <LogisticsModal open={custModal} busy={saving} onClose={() => setCustModal(false)}>
        {({ requestClose }) => (
          <form noValidate onSubmit={handleSaveCust}>
            <div className="logistics-modal-header">
              <h3 className="logistics-card-title">{editingCust ? "Edit Customer" : "Add Customer"}</h3>
              <button type="button" className="logistics-btn logistics-btn-sm" onClick={requestClose} disabled={saving}>Close</button>
            </div>
            <div className="logistics-modal-body">
              <div className="logistics-grid-2">
                <LogisticsInput label="Customer Code (blank = auto CUST)" maxLength={64} error={errors.customerCode} value={custForm.customerCode} onChange={(e) => updateField("customerCode", e.target.value)} />
                <LogisticsInput label="Customer Name" required maxLength={200} error={errors.customerName} value={custForm.customerName} onChange={(e) => updateField("customerName", e.target.value)} />
                <LogisticsSelect label="Customer Type" error={errors.customerType} value={custForm.customerType} onChange={(e) => updateField("customerType", e.target.value)} options={[{ value: "CORPORATE", label: "CORPORATE" }, { value: "BROKER", label: "BROKER" }, { value: "RETAIL", label: "RETAIL" }]} />
                <LogisticsInput label="Contact Person" maxLength={150} value={custForm.contactPerson} onChange={(e) => updateField("contactPerson", e.target.value)} />
                <LogisticsInput label="Phone" type="tel" maxLength={20} error={errors.phone} value={custForm.phone} onChange={(e) => updateField("phone", e.target.value)} />
                <LogisticsInput label="Email" type="email" maxLength={150} error={errors.email} value={custForm.email} onChange={(e) => updateField("email", e.target.value)} />
                <LogisticsInput label="Tax / GST #" maxLength={30} error={errors.taxNumber} value={custForm.taxNumber} onChange={(e) => updateField("taxNumber", e.target.value)} />
                <LogisticsInput label="Credit Limit" type="number" min={0} step="0.01" error={errors.creditLimit} value={custForm.creditLimit ?? 0} onChange={(e) => updateField("creditLimit", e.target.value)} />
                <LogisticsInput label="Payment Terms (Days)" type="number" min={0} max={3650} error={errors.paymentTermsDays} value={custForm.paymentTermsDays} onChange={(e) => updateField("paymentTermsDays", e.target.value)} />
                <div className="logistics-field" style={{ justifyContent: "flex-end" }}><label className="logistics-checkbox-row"><input type="checkbox" checked={Boolean(custForm.isActive)} onChange={(e) => updateField("isActive", e.target.checked)} /> Active</label></div>
              </div>
              <div style={{ marginTop: "12px" }}>
                <LogisticsTextarea label="Billing Address" rows={2} maxLength={500} value={custForm.billingAddress} onChange={(e) => updateField("billingAddress", e.target.value)} />
              </div>
            </div>
            <div className="logistics-modal-footer">
              <button type="button" className="logistics-btn" onClick={requestClose} disabled={saving}>Cancel</button>
              <button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Customer"}</button>
            </div>
          </form>
        )}
      </LogisticsModal>

      <CustomerAddressesModal
        customer={activeAddressCustomer}
        perms={perms}
        onClose={() => setAddressCustomerId(null)}
        onReload={onReload}
      />

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Customer"
        message={`Delete customer "${deleteTarget?.customerName}"?`}
        confirmLabel="Delete"
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default CustomersTab;
