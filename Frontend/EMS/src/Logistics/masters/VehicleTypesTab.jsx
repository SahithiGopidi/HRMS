import React, { useMemo, useState } from "react";
import { FaEdit, FaPlus, FaSearch, FaTrash } from "react-icons/fa";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import ConfirmActionModal from "../components/ConfirmActionModal";
import LogisticsModal from "../components/LogisticsModal";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import LogisticsFieldError from "../components/LogisticsFieldError";
import logisticsMastersService from "../services/logisticsMastersService";
import { validateVehicleTypeForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

const EMPTY_VT = {
  typeCode: "",
  name: "",
  capacityKg: 1000,
  capacityVolumeCbm: "",
  axleCount: 2,
  fuelType: "DIESEL",
  requiresSpecialLicenseClass: "",
  description: "",
  isActive: true,
};

function VehicleTypesTab({ items, perms, onReload }) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_VT);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((vt) =>
      `${vt.typeCode || vt.code || ""} ${vt.name || ""} ${vt.fuelType || ""}`.toLowerCase().includes(q)
    );
  }, [items, search]);

  const openModal = (row = null) => {
    setEditing(row);
    setErrors({});
    setForm(
      row
        ? {
            ...EMPTY_VT,
            ...row,
            typeCode: row.typeCode || row.code || "",
            capacityVolumeCbm: row.capacityVolumeCbm ?? "",
            axleCount: row.axleCount ?? "",
          }
        : EMPTY_VT
    );
    setModalOpen(true);
  };

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateVehicleTypeForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const payload = {
        ...form,
        typeCode: form.typeCode.trim().toUpperCase(),
        code: form.typeCode.trim().toUpperCase(),
        name: form.name.trim(),
        capacityKg: Number(form.capacityKg),
        capacityVolumeCbm: form.capacityVolumeCbm === "" ? null : Number(form.capacityVolumeCbm),
        axleCount: form.axleCount === "" ? null : Number(form.axleCount),
      };
      if (editing) {
        await logisticsMastersService.updateVehicleType(editing.id, payload);
        toastSuccess("Vehicle type updated.");
      } else {
        await logisticsMastersService.createVehicleType(payload);
        toastSuccess("Vehicle type created.");
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to save vehicle type."));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await logisticsMastersService.deleteVehicleType(deleteTarget.id);
      toastSuccess("Vehicle type deleted.");
      setDeleteTarget(null);
      await onReload();
    } catch (err) {
      toastError(err?.response?.data?.message || "Failed to delete vehicle type.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="logistics-card">
      <div className="logistics-toolbar">
        <div className="logistics-toolbar-group">
          <h2 className="logistics-card-title">Vehicle Types</h2>
          <div style={{ position: "relative" }}>
            <input
              className="logistics-input"
              style={{ width: "240px", paddingLeft: "30px" }}
              placeholder="Search code or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <FaSearch style={{ position: "absolute", left: "10px", top: "11px", color: "#94a3b8", fontSize: "12px" }} />
          </div>
        </div>
        {perms.canAdd && (
          <button type="button" className="logistics-btn logistics-btn-primary" onClick={() => openModal(null)}>
            <FaPlus /> Add Vehicle Type
          </button>
        )}
      </div>

      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead>
            <tr>
              <th>Type Code</th>
              <th>Name</th>
              <th>Capacity (KG)</th>
              <th>Volume (CBM)</th>
              <th>Axles</th>
              <th>Fuel</th>
              <th>Licence Class</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={9}><EmptyState message="No vehicle types found." /></td></tr>
            ) : (
              filtered.map((vt) => (
                <tr key={vt.id}>
                  <td><strong>{vt.typeCode || vt.code}</strong></td>
                  <td>{vt.name}</td>
                  <td>{vt.capacityKg}</td>
                  <td>{vt.capacityVolumeCbm ?? "—"}</td>
                  <td>{vt.axleCount ?? "—"}</td>
                  <td>{vt.fuelType || "—"}</td>
                  <td>{vt.requiresSpecialLicenseClass || "Standard"}</td>
                  <td><LogisticsStatusBadge status={vt.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {perms.canEdit && (
                        <button type="button" className="logistics-btn logistics-btn-sm" onClick={() => openModal(vt)}><FaEdit /></button>
                      )}
                      {perms.canDelete && (
                        <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" onClick={() => setDeleteTarget(vt)}><FaTrash /></button>
                      )}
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
              <h3 className="logistics-card-title">{editing ? "Edit Vehicle Type" : "Add Vehicle Type"}</h3>
              <button type="button" className="logistics-btn logistics-btn-sm" onClick={requestClose} disabled={saving}>Close</button>
            </div>
            <div className="logistics-modal-body">
              <div className="logistics-grid-2">
                <div className="logistics-field"><label>Type Code *</label><input required maxLength={64} className="logistics-input" aria-invalid={Boolean(errors.typeCode)} value={form.typeCode} onChange={(e) => updateField("typeCode", e.target.value)} /><LogisticsFieldError message={errors.typeCode} /></div>
                <div className="logistics-field"><label>Type Name *</label><input required maxLength={150} className="logistics-input" aria-invalid={Boolean(errors.name)} value={form.name} onChange={(e) => updateField("name", e.target.value)} /><LogisticsFieldError message={errors.name} /></div>
                <div className="logistics-field"><label>Capacity (KG) *</label><input type="number" min={0.01} max={500000} step="0.01" required className="logistics-input" aria-invalid={Boolean(errors.capacityKg)} value={form.capacityKg} onChange={(e) => updateField("capacityKg", e.target.value)} /><LogisticsFieldError message={errors.capacityKg} /></div>
                <div className="logistics-field"><label>Volume (CBM)</label><input type="number" min={0} max={100000} step="0.01" className="logistics-input" aria-invalid={Boolean(errors.capacityVolumeCbm)} value={form.capacityVolumeCbm} onChange={(e) => updateField("capacityVolumeCbm", e.target.value)} /><LogisticsFieldError message={errors.capacityVolumeCbm} /></div>
                <div className="logistics-field"><label>Axle Count</label><input type="number" min={1} max={32} className="logistics-input" aria-invalid={Boolean(errors.axleCount)} value={form.axleCount} onChange={(e) => updateField("axleCount", e.target.value)} /><LogisticsFieldError message={errors.axleCount} /></div>
                <div className="logistics-field">
                  <label>Default Fuel Type</label>
                  <select className="logistics-select" value={form.fuelType} onChange={(e) => updateField("fuelType", e.target.value)}>
                    <option value="DIESEL">DIESEL</option>
                    <option value="PETROL">PETROL</option>
                    <option value="CNG">CNG</option>
                    <option value="ELECTRIC">ELECTRIC</option>
                  </select>
                </div>
                <div className="logistics-field"><label>Special Licence Class (Optional)</label><input maxLength={64} className="logistics-input" aria-invalid={Boolean(errors.requiresSpecialLicenseClass)} placeholder="e.g. HMV, HAZMAT" value={form.requiresSpecialLicenseClass || ""} onChange={(e) => updateField("requiresSpecialLicenseClass", e.target.value)} /><LogisticsFieldError message={errors.requiresSpecialLicenseClass} /></div>
                <div className="logistics-field" style={{ justifyContent: "flex-end" }}>
                  <label className="logistics-checkbox-row"><input type="checkbox" checked={Boolean(form.isActive)} onChange={(e) => updateField("isActive", e.target.checked)} /> Active</label>
                </div>
              </div>
              <div className="logistics-field" style={{ marginTop: "12px" }}>
                <label>Description</label>
                <textarea rows={2} maxLength={500} className="logistics-textarea" value={form.description || ""} onChange={(e) => updateField("description", e.target.value)} />
              </div>
            </div>
            <div className="logistics-modal-footer">
              <button type="button" className="logistics-btn" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
              <button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            </div>
          </form>
        )}
      </LogisticsModal>

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Vehicle Type"
        message={`Delete vehicle type "${deleteTarget?.name}" (${deleteTarget?.typeCode || deleteTarget?.code})?`}
        confirmLabel="Delete"
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default VehicleTypesTab;
