import React, { useState } from "react";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import LogisticsFieldError from "../components/LogisticsFieldError";
import complianceService from "../services/complianceService";
import { validateIncidentForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

function IncidentsTab({ items, vehicles, drivers, perms, onReload }) {
  const [form, setForm] = useState({ vehicleId: "", driverProfileId: "", incidentType: "BREAKDOWN", severity: "MEDIUM", locationDescription: "", description: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const validation = validateIncidentForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await complianceService.createIncident({
        vehicleId: form.vehicleId === "" ? null : Number(form.vehicleId),
        driverProfileId: form.driverProfileId === "" ? null : Number(form.driverProfileId),
        incidentType: form.incidentType,
        severity: form.severity,
        locationDescription: form.locationDescription.trim(),
        description: form.description.trim(),
      });
      toastSuccess("Incident reported.");
      setForm({ vehicleId: "", driverProfileId: "", incidentType: "BREAKDOWN", severity: "MEDIUM", locationDescription: "", description: "" });
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to report incident."));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status, notes) => {
    setBusyId(id);
    try {
      await complianceService.updateIncidentStatus(id, { status, ...(notes ? { notes } : {}) });
      toastSuccess(status === "CLOSED" ? "Incident closed." : "Marked under investigation.");
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to update incident status."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="logistics-card">
      <div className="logistics-card-header"><h2 className="logistics-card-title">Incidents</h2></div>
      {perms.canAdd && (
        <form noValidate onSubmit={handleCreate} className="logistics-grid-3" style={{ marginBottom: "16px", padding: "12px", background: "var(--bg-subtle, #f8fafc)", borderRadius: "10px" }}>
          <div className="logistics-field"><label>Vehicle</label><select className="logistics-select" aria-invalid={Boolean(errors.vehicleId)} value={form.vehicleId} onChange={(e) => updateField("vehicleId", e.target.value)}><option value="">-- Optional --</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.registrationNumber}</option>)}</select><LogisticsFieldError message={errors.vehicleId} /></div>
          <div className="logistics-field"><label>Driver</label><select className="logistics-select" value={form.driverProfileId} onChange={(e) => { setErrors((p) => ({ ...p, vehicleId: undefined })); setForm({ ...form, driverProfileId: e.target.value }); }}><option value="">-- Optional --</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.employeeName}</option>)}</select></div>
          <div className="logistics-field"><label>Type / Severity</label><div style={{ display: "flex", gap: "6px" }}><select className="logistics-select" value={form.incidentType} onChange={(e) => updateField("incidentType", e.target.value)}><option value="BREAKDOWN">BREAKDOWN</option><option value="ACCIDENT">ACCIDENT</option><option value="CARGO_DAMAGE">CARGO_DAMAGE</option><option value="THEFT">THEFT</option><option value="NEAR_MISS">NEAR_MISS</option></select><select className="logistics-select" value={form.severity} onChange={(e) => updateField("severity", e.target.value)}><option value="LOW">LOW</option><option value="MEDIUM">MEDIUM</option><option value="HIGH">HIGH</option><option value="CRITICAL">CRITICAL</option></select></div></div>
          <div className="logistics-field"><label>Location</label><input maxLength={250} className="logistics-input" value={form.locationDescription} onChange={(e) => updateField("locationDescription", e.target.value)} /></div>
          <div className="logistics-field"><label>Description *</label><input required maxLength={2000} className="logistics-input" aria-invalid={Boolean(errors.description)} value={form.description} onChange={(e) => updateField("description", e.target.value)} /><LogisticsFieldError message={errors.description} /></div>
          <div className="logistics-field" style={{ justifyContent: "flex-end" }}><button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Reporting..." : "Report Incident"}</button></div>
        </form>
      )}
      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead><tr><th>Code</th><th>Type</th><th>Severity</th><th>Vehicle / Driver</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={7}><EmptyState message="No incidents recorded." /></td></tr>
            ) : (
              items.map((inc) => (
                <tr key={inc.id}>
                  <td><strong>{inc.incidentCode}</strong></td>
                  <td>{inc.incidentType}</td>
                  <td><LogisticsStatusBadge status={inc.severity} /></td>
                  <td>{inc.vehicleRegistrationNumber || "—"} / {inc.driverName || "—"}</td>
                  <td>{inc.description}</td>
                  <td><LogisticsStatusBadge status={inc.status} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {perms.canEdit && inc.status === "OPEN" && (
                        <button type="button" className="logistics-btn logistics-btn-sm" disabled={busyId === inc.id} onClick={() => handleStatusChange(inc.id, "UNDER_INVESTIGATION")}>Investigate</button>
                      )}
                      {perms.canClose && inc.status !== "CLOSED" && (
                        <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-success" disabled={busyId === inc.id} onClick={() => handleStatusChange(inc.id, "CLOSED", "Resolved")}>Close</button>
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

export default IncidentsTab;
