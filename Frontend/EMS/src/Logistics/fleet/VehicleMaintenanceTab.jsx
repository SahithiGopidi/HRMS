import React, { useState } from "react";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import LogisticsFieldError from "../components/LogisticsFieldError";
import fleetService from "../services/fleetService";
import { validateMaintenanceForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

function VehicleMaintenanceTab({ vehicleId, maintenance, perms, onReload }) {
  const [form, setForm] = useState({
    maintenanceType: "PREVENTIVE",
    serviceProvider: "",
    description: "",
    estimatedCost: "",
    nextServiceDueDate: "",
    nextServiceDueOdometerKm: "",
    startImmediately: true,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const validation = validateMaintenanceForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await fleetService.startMaintenance(vehicleId, {
        ...form,
        description: form.description.trim(),
        estimatedCost: form.estimatedCost === "" ? null : Number(form.estimatedCost),
        nextServiceDueDate: form.nextServiceDueDate || null,
        nextServiceDueOdometerKm: form.nextServiceDueOdometerKm === "" ? null : Number(form.nextServiceDueOdometerKm),
      });
      toastSuccess("Maintenance logged.");
      setForm({ maintenanceType: "PREVENTIVE", serviceProvider: "", description: "", estimatedCost: "", nextServiceDueDate: "", nextServiceDueOdometerKm: "", startImmediately: true });
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to log maintenance."));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    setBusyId(id);
    try {
      await fleetService.updateMaintenanceStatus(id, { status });
      toastSuccess(`Maintenance marked ${status}.`);
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to update maintenance status."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      {perms.canAdd && (
        <form noValidate onSubmit={handleCreate} className="logistics-grid-3" style={{ marginBottom: "16px", padding: "12px", background: "var(--bg-subtle, #f8fafc)", borderRadius: "10px" }}>
          <div className="logistics-field">
            <label>Type</label>
            <select className="logistics-select" aria-invalid={Boolean(errors.maintenanceType)} value={form.maintenanceType} onChange={(e) => updateField("maintenanceType", e.target.value)}>
              <option value="PREVENTIVE">PREVENTIVE</option>
              <option value="BREAKDOWN">BREAKDOWN</option>
              <option value="TYRE">TYRE</option>
              <option value="SERVICE">SERVICE</option>
              <option value="REPAIR">REPAIR</option>
            </select>
            <LogisticsFieldError message={errors.maintenanceType} />
          </div>
          <div className="logistics-field"><label>Description *</label><input required maxLength={1000} className="logistics-input" aria-invalid={Boolean(errors.description)} value={form.description} onChange={(e) => updateField("description", e.target.value)} /><LogisticsFieldError message={errors.description} /></div>
          <div className="logistics-field"><label>Service Provider</label><input maxLength={150} className="logistics-input" value={form.serviceProvider} onChange={(e) => updateField("serviceProvider", e.target.value)} /></div>
          <div className="logistics-field"><label>Next Service Due Date</label><input type="date" className="logistics-input" value={form.nextServiceDueDate} onChange={(e) => updateField("nextServiceDueDate", e.target.value)} /></div>
          <div className="logistics-field"><label>Next Service Due KM</label><input type="number" min={0} step="0.1" className="logistics-input" aria-invalid={Boolean(errors.nextServiceDueOdometerKm)} value={form.nextServiceDueOdometerKm} onChange={(e) => updateField("nextServiceDueOdometerKm", e.target.value)} /><LogisticsFieldError message={errors.nextServiceDueOdometerKm} /></div>
          <div className="logistics-field" style={{ justifyContent: "space-between" }}>
            <label className="logistics-checkbox-row"><input type="checkbox" checked={form.startImmediately} onChange={(e) => updateField("startImmediately", e.target.checked)} /> Start Immediately</label>
            <button type="submit" className="logistics-btn logistics-btn-primary logistics-btn-sm" disabled={saving}>{saving ? "Saving..." : "Schedule / Log"}</button>
          </div>
        </form>
      )}

      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead>
            <tr><th>Code</th><th>Type</th><th>Description</th><th>Next Due</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {maintenance.length === 0 ? (
              <tr><td colSpan={6}><EmptyState message="No maintenance records for this vehicle." /></td></tr>
            ) : (
              maintenance.map((m) => (
                <tr key={m.id}>
                  <td><strong>{m.maintenanceCode || `#${m.id}`}</strong></td>
                  <td>{m.maintenanceType}</td>
                  <td>{m.description}</td>
                  <td style={{ fontSize: "12px" }}>{m.nextServiceDueDate ? String(m.nextServiceDueDate).slice(0, 10) : "—"} {m.nextServiceDueOdometerKm ? `/ ${m.nextServiceDueOdometerKm} km` : ""}</td>
                  <td><LogisticsStatusBadge status={m.status} /></td>
                  <td>
                    {perms.canEdit && m.status !== "COMPLETED" && m.status !== "CANCELLED" && (
                      <div style={{ display: "flex", gap: "6px" }}>
                        {m.status === "SCHEDULED" && (
                          <button type="button" className="logistics-btn logistics-btn-sm" disabled={busyId === m.id} onClick={() => handleStatusChange(m.id, "IN_PROGRESS")}>Start</button>
                        )}
                        <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-success" disabled={busyId === m.id} onClick={() => handleStatusChange(m.id, "COMPLETED")}>Complete</button>
                        <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" disabled={busyId === m.id} onClick={() => handleStatusChange(m.id, "CANCELLED")}>Cancel</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default VehicleMaintenanceTab;
