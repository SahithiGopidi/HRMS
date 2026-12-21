import React, { useState } from "react";
import { FaCheck, FaTimes, FaTrash } from "react-icons/fa";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import { buildServerUrl } from "../../api/endpoints";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import LogisticsFieldError from "../components/LogisticsFieldError";
import driverService from "../services/driverService";
import { validateDriverLicenceForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

function DriverLicencesTab({ driverProfileId, licences, perms, onReload }) {
  const [form, setForm] = useState({
    licenceNumber: "",
    licenceClass: "HMV",
    issuingAuthority: "",
    issueDate: "",
    expiryDate: "",
    hazmatEndorsementExpiry: "",
    file: null,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const validation = validateDriverLicenceForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("licenceNumber", form.licenceNumber.trim());
      fd.append("licenceClass", form.licenceClass);
      if (form.issuingAuthority) fd.append("issuingAuthority", form.issuingAuthority.trim());
      if (form.issueDate) fd.append("issueDate", form.issueDate);
      fd.append("expiryDate", form.expiryDate);
      if (form.hazmatEndorsementExpiry) fd.append("hazmatEndorsementExpiry", form.hazmatEndorsementExpiry);
      if (form.file) fd.append("file", form.file);

      await driverService.addLicence(driverProfileId, fd);
      toastSuccess("Driver licence added.");
      setForm({ licenceNumber: "", licenceClass: "HMV", issuingAuthority: "", issueDate: "", expiryDate: "", hazmatEndorsementExpiry: "", file: null });
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to add licence."));
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (licenceId, verificationStatus) => {
    setBusyId(licenceId);
    try {
      await driverService.verifyLicence(licenceId, { verificationStatus });
      toastSuccess(verificationStatus === "VERIFIED" ? "Licence verified." : "Licence rejected.");
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to update licence verification."));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (licenceId) => {
    setBusyId(licenceId);
    try {
      await driverService.deleteLicence(licenceId);
      toastSuccess("Licence deleted.");
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to delete licence."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      {perms.canAdd && (
        <form noValidate onSubmit={handleAdd} className="logistics-grid-3" style={{ marginBottom: "16px", padding: "12px", background: "var(--bg-subtle, #f8fafc)", borderRadius: "10px" }}>
          <div className="logistics-field"><label>Licence Number *</label><input required maxLength={64} className="logistics-input" aria-invalid={Boolean(errors.licenceNumber)} value={form.licenceNumber} onChange={(e) => updateField("licenceNumber", e.target.value)} /><LogisticsFieldError message={errors.licenceNumber} /></div>
          <div className="logistics-field"><label>Licence Class *</label><select className="logistics-select" aria-invalid={Boolean(errors.licenceClass)} value={form.licenceClass} onChange={(e) => updateField("licenceClass", e.target.value)}><option value="HMV">HMV</option><option value="TRANS">TRANS</option><option value="LMV">LMV</option><option value="HAZMAT">HAZMAT</option></select><LogisticsFieldError message={errors.licenceClass} /></div>
          <div className="logistics-field"><label>Issuing Authority</label><input maxLength={150} className="logistics-input" value={form.issuingAuthority} onChange={(e) => updateField("issuingAuthority", e.target.value)} /></div>
          <div className="logistics-field"><label>Issue Date</label><input type="date" className="logistics-input" aria-invalid={Boolean(errors.issueDate)} value={form.issueDate} onChange={(e) => updateField("issueDate", e.target.value)} /><LogisticsFieldError message={errors.issueDate} /></div>
          <div className="logistics-field"><label>Expiry Date *</label><input required type="date" className="logistics-input" aria-invalid={Boolean(errors.expiryDate)} value={form.expiryDate} onChange={(e) => updateField("expiryDate", e.target.value)} /><LogisticsFieldError message={errors.expiryDate} /></div>
          <div className="logistics-field"><label>Hazmat Endorsement Expiry</label><input type="date" className="logistics-input" aria-invalid={Boolean(errors.hazmatEndorsementExpiry)} value={form.hazmatEndorsementExpiry} onChange={(e) => updateField("hazmatEndorsementExpiry", e.target.value)} /><LogisticsFieldError message={errors.hazmatEndorsementExpiry} /></div>
          <div className="logistics-field"><label>Scan Copy (PDF/JPG/PNG/WEBP, ≤10MB)</label><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="logistics-input" aria-invalid={Boolean(errors.file)} onChange={(e) => updateField("file", e.target.files?.[0] || null)} /><LogisticsFieldError message={errors.file} /></div>
          <div className="logistics-field" style={{ justifyContent: "flex-end" }}>
            <button type="submit" className="logistics-btn logistics-btn-primary logistics-btn-sm" disabled={saving}>{saving ? "Saving..." : "Add Licence"}</button>
          </div>
        </form>
      )}

      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead><tr><th>Number</th><th>Class</th><th>Expiry</th><th>Hazmat Exp.</th><th>File</th><th>Verification</th><th>Actions</th></tr></thead>
          <tbody>
            {licences.length === 0 ? (
              <tr><td colSpan={7}><EmptyState message="No licences recorded for this driver." /></td></tr>
            ) : (
              licences.map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.licenceNumber}</strong></td>
                  <td>{l.licenceClass}</td>
                  <td>{String(l.expiryDate).slice(0, 10)}</td>
                  <td>{l.hazmatEndorsementExpiry ? String(l.hazmatEndorsementExpiry).slice(0, 10) : "—"}</td>
                  <td>{l.filePath ? <a href={buildServerUrl(l.filePath)} target="_blank" rel="noreferrer">{l.originalFileName || "View"}</a> : "—"}</td>
                  <td><LogisticsStatusBadge status={l.verificationStatus} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {perms.canApprove && l.verificationStatus !== "VERIFIED" && (
                        <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-success" disabled={busyId === l.id} onClick={() => handleVerify(l.id, "VERIFIED")} title="Verify"><FaCheck /></button>
                      )}
                      {perms.canReject && l.verificationStatus !== "REJECTED" && (
                        <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" disabled={busyId === l.id} onClick={() => handleVerify(l.id, "REJECTED")} title="Reject"><FaTimes /></button>
                      )}
                      {perms.canDelete && (
                        <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" disabled={busyId === l.id} onClick={() => handleDelete(l.id)} title="Delete"><FaTrash /></button>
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

export default DriverLicencesTab;
