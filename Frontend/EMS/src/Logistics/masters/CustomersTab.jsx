import React, { useMemo, useState } from "react";
import { FaEdit, FaMapPin, FaPlus, FaSearch, FaTrash } from "react-icons/fa";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import ConfirmActionModal from "../components/ConfirmActionModal";
import LogisticsModal from "../components/LogisticsModal";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import LogisticsFieldError from "../components/LogisticsFieldError";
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
                <div className="logistics-field"><label>Customer Code (blank = auto CUST)</label><input maxLength={64} className="logistics-input" aria-invalid={Boolean(errors.customerCode)} value={custForm.customerCode || ""} onChange={(e) => updateField("customerCode", e.target.value)} /><LogisticsFieldError message={errors.customerCode} /></div>
                <div className="logistics-field"><label>Customer Name *</label><input required maxLength={200} className="logistics-input" aria-invalid={Boolean(errors.customerName)} value={custForm.customerName} onChange={(e) => updateField("customerName", e.target.value)} /><LogisticsFieldError message={errors.customerName} /></div>
                <div className="logistics-field"><label>Customer Type</label><select className="logistics-select" aria-invalid={Boolean(errors.customerType)} value={custForm.customerType} onChange={(e) => updateField("customerType", e.target.value)}><option value="CORPORATE">CORPORATE</option><option value="BROKER">BROKER</option><option value="RETAIL">RETAIL</option></select><LogisticsFieldError message={errors.customerType} /></div>
                <div className="logistics-field"><label>Contact Person</label><input maxLength={150} className="logistics-input" value={custForm.contactPerson || ""} onChange={(e) => updateField("contactPerson", e.target.value)} /></div>
                <div className="logistics-field"><label>Phone</label><input type="tel" maxLength={20} className="logistics-input" aria-invalid={Boolean(errors.phone)} value={custForm.phone || ""} onChange={(e) => updateField("phone", e.target.value)} /><LogisticsFieldError message={errors.phone} /></div>
                <div className="logistics-field"><label>Email</label><input type="email" maxLength={150} className="logistics-input" aria-invalid={Boolean(errors.email)} value={custForm.email || ""} onChange={(e) => updateField("email", e.target.value)} /><LogisticsFieldError message={errors.email} /></div>
                <div className="logistics-field"><label>Tax / GST #</label><input maxLength={30} className="logistics-input" aria-invalid={Boolean(errors.taxNumber)} value={custForm.taxNumber || ""} onChange={(e) => updateField("taxNumber", e.target.value)} /><LogisticsFieldError message={errors.taxNumber} /></div>
                <div className="logistics-field"><label>Credit Limit</label><input type="number" min={0} step="0.01" className="logistics-input" aria-invalid={Boolean(errors.creditLimit)} value={custForm.creditLimit ?? 0} onChange={(e) => updateField("creditLimit", e.target.value)} /><LogisticsFieldError message={errors.creditLimit} /></div>
                <div className="logistics-field"><label>Payment Terms (Days)</label><input type="number" min={0} max={3650} className="logistics-input" aria-invalid={Boolean(errors.paymentTermsDays)} value={custForm.paymentTermsDays} onChange={(e) => updateField("paymentTermsDays", e.target.value)} /><LogisticsFieldError message={errors.paymentTermsDays} /></div>
                <div className="logistics-field" style={{ justifyContent: "flex-end" }}><label className="logistics-checkbox-row"><input type="checkbox" checked={Boolean(custForm.isActive)} onChange={(e) => updateField("isActive", e.target.checked)} /> Active</label></div>
              </div>
              <div className="logistics-field" style={{ marginTop: "12px" }}><label>Billing Address</label><textarea rows={2} maxLength={500} className="logistics-textarea" value={custForm.billingAddress || ""} onChange={(e) => updateField("billingAddress", e.target.value)} /></div>
            </div>
            <div className="logistics-modal-footer">
              <button type="button" className="logistics-btn" onClick={() => setCustModal(false)} disabled={saving}>Cancel</button>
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
