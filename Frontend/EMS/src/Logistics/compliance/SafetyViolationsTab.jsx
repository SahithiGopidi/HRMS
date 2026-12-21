import React, { useState } from "react";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import LogisticsFieldError from "../components/LogisticsFieldError";
import complianceService from "../services/complianceService";
import { validateSafetyViolationForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

function SafetyViolationsTab({ items, drivers, vehicles, perms, onReload }) {
  const [form, setForm] = useState({ driverProfileId: "", vehicleId: "", violationType: "SPEEDING", severity: "MINOR", penaltyAmount: "0", demeritPoints: 2, description: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const validation = validateSafetyViolationForm({
      ...form,
      penaltyAmount: form.penaltyAmount === "" ? 0 : form.penaltyAmount,
    });
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await complianceService.createViolation({
        driverProfileId: form.driverProfileId === "" ? null : Number(form.driverProfileId),
        vehicleId: form.vehicleId === "" ? null : Number(form.vehicleId),
        violationType: form.violationType,
        severity: form.severity,
        penaltyAmount: form.penaltyAmount === "" ? 0 : Number(form.penaltyAmount),
        demeritPoints: Number(form.demeritPoints || 0),
        description: form.description.trim(),
      });
      toastSuccess("Safety violation recorded.");
      setForm({ driverProfileId: "", vehicleId: "", violationType: "SPEEDING", severity: "MINOR", penaltyAmount: "0", demeritPoints: 2, description: "" });
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to log violation."));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    setBusyId(id);
    try {
      await complianceService.updateViolationStatus(id, { status });
      toastSuccess(status === "CLOSED" ? "Violation closed." : "Violation acknowledged.");
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to update violation status."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="logistics-card">
      <div className="logistics-card-header"><h2 className="logistics-card-title">Safety Violations</h2></div>
      {perms.canAdd && (
        <form noValidate onSubmit={handleCreate} className="logistics-grid-3" style={{ marginBottom: "16px", padding: "12px", background: "var(--bg-subtle, #f8fafc)", borderRadius: "10px" }}>
          <div className="logistics-field"><label>Driver</label><select className="logistics-select" aria-invalid={Boolean(errors.driverProfileId)} value={form.driverProfileId} onChange={(e) => updateField("driverProfileId", e.target.value)}><option value="">-- Optional --</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.employeeName}</option>)}</select><LogisticsFieldError message={errors.driverProfileId} /></div>
          <div className="logistics-field"><label>Vehicle</label><select className="logistics-select" value={form.vehicleId} onChange={(e) => { setErrors((p) => ({ ...p, driverProfileId: undefined })); setForm({ ...form, vehicleId: e.target.value }); }}><option value="">-- Optional --</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.registrationNumber}</option>)}</select></div>
          <div className="logistics-field"><label>Type / Severity</label><div style={{ display: "flex", gap: "6px" }}><select className="logistics-select" value={form.violationType} onChange={(e) => updateField("violationType", e.target.value)}><option value="SPEEDING">SPEEDING</option><option value="HARSH_BRAKING">HARSH_BRAKING</option><option value="DOC_LAPSE">DOC_LAPSE</option><option value="PPE_MISSING">PPE_MISSING</option><option value="OTHER">OTHER</option></select><select className="logistics-select" value={form.severity} onChange={(e) => updateField("severity", e.target.value)}><option value="MINOR">MINOR</option><option value="MAJOR">MAJOR</option><option value="CRITICAL">CRITICAL</option></select></div></div>
          <div className="logistics-field"><label>Fine Amount / Demerit Points</label><div style={{ display: "flex", gap: "6px" }}><input type="number" min={0} step="0.01" className="logistics-input" aria-invalid={Boolean(errors.penaltyAmount)} placeholder="Fine" value={form.penaltyAmount} onChange={(e) => updateField("penaltyAmount", e.target.value)} /><input type="number" min={0} max={100} className="logistics-input" aria-invalid={Boolean(errors.demeritPoints)} placeholder="Pts" value={form.demeritPoints} onChange={(e) => updateField("demeritPoints", e.target.value)} /></div><LogisticsFieldError message={errors.penaltyAmount || errors.demeritPoints} /></div>
          <div className="logistics-field"><label>Description *</label><input required maxLength={2000} className="logistics-input" aria-invalid={Boolean(errors.description)} value={form.description} onChange={(e) => updateField("description", e.target.value)} /><LogisticsFieldError message={errors.description} /></div>
          <div className="logistics-field" style={{ justifyContent: "flex-end" }}><button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Saving..." : "Log Violation"}</button></div>
        </form>
      )}
      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead><tr><th>Code</th><th>Type</th><th>Severity</th><th>Driver / Vehicle</th><th>Fine / Points</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={7}><EmptyState message="No safety violations recorded." /></td></tr>
            ) : (
              items.map((v) => (
                <tr key={v.id}>
                  <td><strong>{v.violationCode}</strong></td>
                  <td>{v.violationType}</td>
                  <td><LogisticsStatusBadge status={v.severity} /></td>
                  <td>{v.driverName || "—"} / {v.vehicleRegistrationNumber || "—"}</td>
                  <td>{v.penaltyAmount ?? 0} / {v.demeritPoints ?? 0} pts</td>
                  <td><LogisticsStatusBadge status={v.status} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {perms.canEdit && v.status === "OPEN" && (
                        <button type="button" className="logistics-btn logistics-btn-sm" disabled={busyId === v.id} onClick={() => handleStatusChange(v.id, "ACKNOWLEDGED")}>Acknowledge</button>
                      )}
                      {perms.canClose && v.status !== "CLOSED" && (
                        <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-success" disabled={busyId === v.id} onClick={() => handleStatusChange(v.id, "CLOSED")}>Close</button>
                      )}
                    </div>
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

export default SafetyViolationsTab;
