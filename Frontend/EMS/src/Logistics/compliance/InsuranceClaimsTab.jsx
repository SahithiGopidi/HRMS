import React, { useState } from "react";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import LogisticsFieldError from "../components/LogisticsFieldError";
import complianceService from "../services/complianceService";
import { validateInsuranceClaimForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

function InsuranceClaimsTab({ items, vehicles, incidents, perms, onReload }) {
  const [form, setForm] = useState({ vehicleId: "", incidentId: "", policyNumber: "", insurerName: "", claimAmount: "", notes: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const validation = validateInsuranceClaimForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await complianceService.createClaim({
        vehicleId: Number(form.vehicleId),
        incidentId: form.incidentId === "" ? null : Number(form.incidentId),
        policyNumber: form.policyNumber.trim(),
        insurerName: form.insurerName.trim(),
        claimAmount: Number(form.claimAmount),
        notes: form.notes,
      });
      toastSuccess("Insurance claim submitted.");
      setForm({ vehicleId: "", incidentId: "", policyNumber: "", insurerName: "", claimAmount: "", notes: "" });
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to submit claim."));
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (claim) => {
    setBusyId(claim.id);
    try {
      await complianceService.approveClaim(claim.id, claim.claimAmount);
      toastSuccess("Claim approved.");
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to approve claim."));
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkSettled = async (claimId) => {
    setBusyId(claimId);
    try {
      await complianceService.updateClaimStatus(claimId, { status: "SETTLED" });
      toastSuccess("Claim marked settled.");
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to settle claim."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="logistics-card">
      <div className="logistics-card-header"><h2 className="logistics-card-title">Insurance Claims</h2></div>
      {perms.canAdd && (
        <form noValidate onSubmit={handleCreate} className="logistics-grid-3" style={{ marginBottom: "16px", padding: "12px", background: "var(--bg-subtle, #f8fafc)", borderRadius: "10px" }}>
          <div className="logistics-field"><label>Vehicle *</label><select required className="logistics-select" aria-invalid={Boolean(errors.vehicleId)} value={form.vehicleId} onChange={(e) => updateField("vehicleId", e.target.value)}><option value="">-- Select Vehicle --</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.registrationNumber}</option>)}</select><LogisticsFieldError message={errors.vehicleId} /></div>
          <div className="logistics-field"><label>Linked Incident</label><select className="logistics-select" value={form.incidentId} onChange={(e) => updateField("incidentId", e.target.value)}><option value="">-- Optional --</option>{incidents.map((i) => <option key={i.id} value={i.id}>{i.incidentCode}</option>)}</select></div>
          <div className="logistics-field"><label>Claim Amount *</label><input required type="number" min={0.01} step="0.01" className="logistics-input" aria-invalid={Boolean(errors.claimAmount)} value={form.claimAmount} onChange={(e) => updateField("claimAmount", e.target.value)} /><LogisticsFieldError message={errors.claimAmount} /></div>
          <div className="logistics-field"><label>Policy # *</label><input required maxLength={100} className="logistics-input" aria-invalid={Boolean(errors.policyNumber)} value={form.policyNumber} onChange={(e) => updateField("policyNumber", e.target.value)} /><LogisticsFieldError message={errors.policyNumber} /></div>
          <div className="logistics-field"><label>Insurer Name *</label><input required maxLength={150} className="logistics-input" aria-invalid={Boolean(errors.insurerName)} value={form.insurerName} onChange={(e) => updateField("insurerName", e.target.value)} /><LogisticsFieldError message={errors.insurerName} /></div>
          <div className="logistics-field" style={{ justifyContent: "flex-end" }}><button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Submitting..." : "Submit Claim"}</button></div>
        </form>
      )}
      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead><tr><th>Code</th><th>Vehicle</th><th>Insurer / Policy</th><th>Claim Amount</th><th>Approved</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={7}><EmptyState message="No insurance claims submitted." /></td></tr>
            ) : (
              items.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.claimCode}</strong></td>
                  <td>{c.vehicleRegistrationNumber || c.vehicleId}</td>
                  <td>{c.insurerName || "—"} ({c.policyNumber || "—"})</td>
                  <td>{c.claimAmount}</td>
                  <td>{c.approvedAmount ?? "—"}</td>
                  <td><LogisticsStatusBadge status={c.status} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {perms.canApprove && c.status !== "APPROVED" && c.status !== "SETTLED" && (
                        <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-success" disabled={busyId === c.id} onClick={() => handleApprove(c)}>Approve</button>
                      )}
                      {perms.canEdit && c.status === "APPROVED" && (
                        <button type="button" className="logistics-btn logistics-btn-sm" disabled={busyId === c.id} onClick={() => handleMarkSettled(c.id)}>Mark Settled</button>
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

export default InsuranceClaimsTab;
