import React, { useState } from "react";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import ConfirmActionModal from "../components/ConfirmActionModal";
import LogisticsModal from "../components/LogisticsModal";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import { LogisticsInput, LogisticsSelect } from "../components/LogisticsFormControls";
import logisticsMastersService from "../services/logisticsMastersService";
import { validateRateCardForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

const EMPTY_RC = {
  rateCardCode: "",
  rateCardName: "",
  customerId: "",
  routeId: "",
  vehicleTypeId: "",
  materialCategoryId: "",
  pricingModel: "PER_KM",
  baseRate: 0,
  minimumCharge: 0,
  currency: "INR",
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: "",
  priority: 1,
  notes: "",
  isActive: true,
  slabs: [],
};

function RateCardsTab({ items, customers, routes, vehicleTypes, categories, perms, onReload }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_RC);
  const [errors, setErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openModal = (row = null) => {
    setErrorMsg("");
    setErrors({});
    setEditing(row);
    setForm(
      row
        ? {
            ...EMPTY_RC,
            ...row,
            customerId: row.customerId ?? "",
            routeId: row.routeId ?? "",
            vehicleTypeId: row.vehicleTypeId ?? "",
            materialCategoryId: row.materialCategoryId ?? "",
            effectiveFrom: row.effectiveFrom ? String(row.effectiveFrom).slice(0, 10) : EMPTY_RC.effectiveFrom,
            effectiveTo: row.effectiveTo ? String(row.effectiveTo).slice(0, 10) : "",
            slabs: (row.slabs || []).map((s) => ({ ...s })),
          }
        : EMPTY_RC
    );
    setModalOpen(true);
  };

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setErrorMsg("");
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const addSlab = () => {
    setErrors((prev) => ({ ...prev, slabs: undefined }));
    setForm((p) => ({
      ...p,
      slabs: [...p.slabs, { fromValue: 0, toValue: 1000, ratePerUnit: 0, fixedCharge: 0, unitType: "KG" }],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateRateCardForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      setErrorMsg(validation.firstError);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setErrorMsg("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        rateCardCode: form.rateCardCode ? form.rateCardCode.trim().toUpperCase() : "",
        rateCardName: form.rateCardName.trim(),
        currency: String(form.currency || "INR").trim().toUpperCase(),
        customerId: form.customerId === "" ? null : Number(form.customerId),
        routeId: form.routeId === "" ? null : Number(form.routeId),
        vehicleTypeId: form.vehicleTypeId === "" ? null : Number(form.vehicleTypeId),
        materialCategoryId: form.materialCategoryId === "" ? null : Number(form.materialCategoryId),
        baseRate: Number(form.baseRate || 0),
        minimumCharge: Number(form.minimumCharge || 0),
        priority: Number(form.priority || 1),
        effectiveTo: form.effectiveTo || null,
        slabs: (form.slabs || []).map((s) => ({
          ...s,
          fromValue: Number(s.fromValue),
          toValue: Number(s.toValue),
          ratePerUnit: Number(s.ratePerUnit),
          fixedCharge: Number(s.fixedCharge || 0),
        })),
      };
      if (editing) {
        await logisticsMastersService.updateRateCard(editing.id, payload);
        toastSuccess("Rate card updated.");
      } else {
        await logisticsMastersService.createRateCard(payload);
        toastSuccess("Rate card created.");
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      const msg = getLogisticsErrorMessage(err, "Failed to save rate card.");
      setErrorMsg(msg);
      toastError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="logistics-card">
      <div className="logistics-card-header">
        <h2 className="logistics-card-title">Rate Cards & Slabs</h2>
        {perms.canAdd && (
          <button type="button" className="logistics-btn logistics-btn-primary" onClick={() => openModal(null)}>
            <FaPlus /> Add Rate Card
          </button>
        )}
      </div>

      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Model</th>
              <th>Scope (Cust / Route / Veh / Mat)</th>
              <th>Base / Min</th>
              <th>Effective Window</th>
              <th>Slabs</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={9}><EmptyState message="No rate cards configured yet." /></td></tr>
            ) : (
              items.map((rc) => (
                <tr key={rc.id}>
                  <td><strong>{rc.rateCardCode}</strong></td>
                  <td>{rc.rateCardName}</td>
                  <td>{rc.pricingModel}</td>
                  <td style={{ fontSize: "12px" }}>
                    {rc.customerName || "All"} / {rc.routeName || "All"} / {rc.vehicleTypeName || "All"} / {rc.materialCategoryName || "All"}
                  </td>
                  <td>{rc.currency} {rc.baseRate} (Min {rc.minimumCharge})</td>
                  <td style={{ fontSize: "12px" }}>{String(rc.effectiveFrom).slice(0, 10)} → {rc.effectiveTo ? String(rc.effectiveTo).slice(0, 10) : "Open"}</td>
                  <td>{(rc.slabs || []).length}</td>
                  <td><LogisticsStatusBadge status={rc.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {perms.canEdit && <button type="button" className="logistics-btn logistics-btn-sm" onClick={() => openModal(rc)}><FaEdit /></button>}
                      {perms.canDelete && <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" onClick={() => setDeleteTarget(rc)}><FaTrash /></button>}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <LogisticsModal open={modalOpen} busy={saving} onClose={() => setModalOpen(false)}>
        {({ requestClose }) => (
          <form noValidate onSubmit={handleSave}>
            <div className="logistics-modal-header">
              <h3 className="logistics-card-title">{editing ? "Edit Rate Card" : "Add Rate Card"}</h3>
              <button type="button" className="logistics-btn logistics-btn-sm" onClick={requestClose} disabled={saving}>Close</button>
            </div>
            <div className="logistics-modal-body">
              {errorMsg && <div className="logistics-error-box">{errorMsg}</div>}
              <div className="logistics-grid-2">
                <LogisticsInput label="Rate Card Code (blank = auto RC)" maxLength={64} error={errors.rateCardCode} value={form.rateCardCode} onChange={(e) => updateField("rateCardCode", e.target.value)} />
                <LogisticsInput label="Rate Card Name" required maxLength={200} error={errors.rateCardName} value={form.rateCardName} onChange={(e) => updateField("rateCardName", e.target.value)} />
                <LogisticsSelect
                  label="Pricing Model"
                  error={errors.pricingModel}
                  value={form.pricingModel}
                  onChange={(e) => updateField("pricingModel", e.target.value)}
                  options={[
                    { value: "PER_KM", label: "PER_KM" },
                    { value: "PER_KG", label: "PER_KG" },
                    { value: "FLAT", label: "FLAT" },
                    { value: "SLAB_WEIGHT", label: "SLAB_WEIGHT" },
                    { value: "SLAB_DISTANCE", label: "SLAB_DISTANCE" },
                  ]}
                />
                <LogisticsInput label={`Base Rate (${form.currency})`} required type="number" min={0} step="0.01" error={errors.baseRate} value={form.baseRate} onChange={(e) => updateField("baseRate", e.target.value)} />
                <LogisticsInput label="Minimum Charge" required type="number" min={0} step="0.01" error={errors.minimumCharge} value={form.minimumCharge} onChange={(e) => updateField("minimumCharge", e.target.value)} />
                <LogisticsInput label="Priority" required type="number" min={1} max={1000} error={errors.priority} value={form.priority} onChange={(e) => updateField("priority", e.target.value)} />
                <LogisticsSelect label="Customer (Optional)" placeholder="-- Any Customer --" value={form.customerId} onChange={(e) => updateField("customerId", e.target.value)} options={customers.map((c) => ({ value: c.id, label: c.customerName }))} />
                <LogisticsSelect label="Route (Optional)" placeholder="-- Any Route --" value={form.routeId} onChange={(e) => updateField("routeId", e.target.value)} options={routes.map((r) => ({ value: r.id, label: r.routeName }))} />
                <LogisticsSelect label="Vehicle Type (Optional)" placeholder="-- Any Vehicle Type --" value={form.vehicleTypeId} onChange={(e) => updateField("vehicleTypeId", e.target.value)} options={vehicleTypes.map((v) => ({ value: v.id, label: v.name }))} />
                <LogisticsSelect label="Material Category (Optional)" placeholder="-- Any Material --" value={form.materialCategoryId} onChange={(e) => updateField("materialCategoryId", e.target.value)} options={categories.map((m) => ({ value: m.id, label: m.name }))} />
                <LogisticsInput label="Currency (ISO)" required maxLength={3} error={errors.currency} value={form.currency} onChange={(e) => updateField("currency", e.target.value.toUpperCase())} />
                <div className="logistics-field" style={{ justifyContent: "flex-end" }}><label className="logistics-checkbox-row"><input type="checkbox" checked={Boolean(form.isActive)} onChange={(e) => updateField("isActive", e.target.checked)} /> Active Rate Card</label></div>
                <LogisticsInput label="Effective From" required type="date" error={errors.effectiveFrom} value={form.effectiveFrom} onChange={(e) => updateField("effectiveFrom", e.target.value)} />
                <LogisticsInput label="Effective To (Optional)" type="date" error={errors.effectiveTo} value={form.effectiveTo} onChange={(e) => updateField("effectiveTo", e.target.value)} />
              </div>

              <div className="logistics-toolbar" style={{ marginTop: "14px" }}>
                <strong>Rate Slabs (Non-overlapping From → To ranges)</strong>
                <button type="button" className="logistics-btn logistics-btn-sm" onClick={addSlab}><FaPlus /> Add Slab</button>
              </div>
              {errors.slabs && <div className="logistics-error-box">{errors.slabs}</div>}
              {(form.slabs || []).map((slab, idx) => (
                <div key={idx} className="logistics-grid-4" style={{ marginBottom: "8px", alignItems: "end", padding: "8px", background: "var(--bg-subtle, #f8fafc)", borderRadius: "8px" }}>
                  <div className="logistics-field"><label>From → To</label><div style={{ display: "flex", gap: "4px" }}><input type="number" step="0.01" className="logistics-input" value={slab.fromValue} onChange={(e) => setForm((p) => ({ ...p, slabs: p.slabs.map((x, i) => i === idx ? { ...x, fromValue: e.target.value } : x) }))} /><input type="number" step="0.01" className="logistics-input" value={slab.toValue} onChange={(e) => setForm((p) => ({ ...p, slabs: p.slabs.map((x, i) => i === idx ? { ...x, toValue: e.target.value } : x) }))} /></div></div>
                  <div className="logistics-field"><label>Unit Rate</label><input type="number" step="0.01" className="logistics-input" value={slab.ratePerUnit} onChange={(e) => setForm((p) => ({ ...p, slabs: p.slabs.map((x, i) => i === idx ? { ...x, ratePerUnit: e.target.value } : x) }))} /></div>
                  <div className="logistics-field"><label>Flat / Fixed Charge</label><input type="number" step="0.01" className="logistics-input" value={slab.fixedCharge} onChange={(e) => setForm((p) => ({ ...p, slabs: p.slabs.map((x, i) => i === idx ? { ...x, fixedCharge: e.target.value } : x) }))} /></div>
                  <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" onClick={() => setForm((p) => ({ ...p, slabs: p.slabs.filter((_, i) => i !== idx) }))}>Remove</button>
                </div>
              ))}

            </div>
            <div className="logistics-modal-footer">
              <button type="button" className="logistics-btn" onClick={requestClose} disabled={saving}>Cancel</button>
              <button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Rate Card"}</button>
            </div>
          </form>
        )}
      </LogisticsModal>

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Rate Card"
        message={`Delete rate card "${deleteTarget?.rateCardName}"?`}
        confirmLabel="Delete"
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          setSaving(true);
          try {
            await logisticsMastersService.deleteRateCard(deleteTarget.id);
            toastSuccess("Rate card deleted.");
            setDeleteTarget(null);
            await onReload();
          } catch (err) {
            toastError(err?.response?.data?.message || "Failed to delete rate card.");
          } finally {
            setSaving(false);
          }
        }}
      />
    </div>
  );
}

export default RateCardsTab;
