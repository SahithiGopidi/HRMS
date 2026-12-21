import React, { useState } from "react";
import { FaCheck, FaDownload, FaTimes, FaTrash } from "react-icons/fa";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import LogisticsFieldError from "../components/LogisticsFieldError";
import fleetService from "../services/fleetService";
import { validateVehicleDocumentForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

function getExpiryCountdown(expiryDate) {
  if (!expiryDate) return null;
  const days = Math.ceil((new Date(expiryDate).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
  if (days < 0) return { label: `Expired (${Math.abs(days)}d ago)`, tone: "EXPIRED" };
  if (days <= 30) return { label: `${days}d left`, tone: "EXPIRING_SOON" };
  return { label: `${days}d left`, tone: "ACTIVE" };
}

function VehicleDocumentsTab({ vehicleId, documents, perms, onReload }) {
  const [docForm, setDocForm] = useState({ documentType: "RC", documentNumber: "", issueDate: "", expiryDate: "", isMandatory: true, file: null });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [busyActionId, setBusyActionId] = useState(null);

  const updateDocField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setDocForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const validation = validateVehicleDocumentForm(docForm);
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("documentType", docForm.documentType);
      if (docForm.documentNumber) fd.append("documentNumber", docForm.documentNumber.trim());
      if (docForm.issueDate) fd.append("issueDate", docForm.issueDate);
      if (docForm.expiryDate) fd.append("expiryDate", docForm.expiryDate);
      fd.append("isMandatory", String(docForm.isMandatory));
      if (docForm.file) fd.append("file", docForm.file);
      await fleetService.uploadDocument(vehicleId, fd);
      toastSuccess("Vehicle document uploaded.");
      setDocForm({ documentType: "RC", documentNumber: "", issueDate: "", expiryDate: "", isMandatory: true, file: null });
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to upload document."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (docId, verificationStatus) => {
    setBusyActionId(docId);
    try {
      await fleetService.verifyDocument(docId, { verificationStatus });
      toastSuccess(verificationStatus === "VERIFIED" ? "Document verified." : "Document rejected.");
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to update document verification."));
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDelete = async (docId) => {
    setBusyActionId(docId);
    try {
      await fleetService.deleteDocument(docId);
      toastSuccess("Document deleted.");
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to delete document."));
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDownload = async (doc) => {
    try {
      const blob = await fleetService.downloadDocumentBlob(doc.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.originalFileName || `${doc.documentType}-${doc.id}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toastError(err?.response?.data?.message || "Failed to download file.");
    }
  };

  return (
    <div>
      {perms.canAdd && (
        <form noValidate onSubmit={handleUpload} className="logistics-grid-3" style={{ marginBottom: "16px", padding: "12px", background: "var(--bg-subtle, #f8fafc)", borderRadius: "10px" }}>
          <div className="logistics-field">
            <label>Document Type</label>
            <select className="logistics-select" aria-invalid={Boolean(errors.documentType)} value={docForm.documentType} onChange={(e) => updateDocField("documentType", e.target.value)}>
              <option value="RC">RC</option>
              <option value="INSURANCE">INSURANCE</option>
              <option value="FITNESS">FITNESS</option>
              <option value="PERMIT">PERMIT</option>
              <option value="PUC">PUC</option>
              <option value="NATIONAL_PERMIT">NATIONAL_PERMIT</option>
            </select>
            <LogisticsFieldError message={errors.documentType} />
          </div>
          <div className="logistics-field"><label>Document Number</label><input maxLength={100} className="logistics-input" aria-invalid={Boolean(errors.documentNumber)} value={docForm.documentNumber} onChange={(e) => updateDocField("documentNumber", e.target.value)} /><LogisticsFieldError message={errors.documentNumber} /></div>
          <div className="logistics-field"><label>Issue Date</label><input type="date" className="logistics-input" aria-invalid={Boolean(errors.issueDate)} value={docForm.issueDate} onChange={(e) => updateDocField("issueDate", e.target.value)} /><LogisticsFieldError message={errors.issueDate} /></div>
          <div className="logistics-field"><label>Expiry Date</label><input type="date" className="logistics-input" aria-invalid={Boolean(errors.expiryDate)} value={docForm.expiryDate} onChange={(e) => updateDocField("expiryDate", e.target.value)} /><LogisticsFieldError message={errors.expiryDate} /></div>
          <div className="logistics-field"><label>Attachment (PDF/JPG/PNG/WEBP, ≤10MB)</label><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="logistics-input" aria-invalid={Boolean(errors.file)} onChange={(e) => updateDocField("file", e.target.files?.[0] || null)} /><LogisticsFieldError message={errors.file} /></div>
          <div className="logistics-field" style={{ justifyContent: "space-between" }}>
            <label className="logistics-checkbox-row"><input type="checkbox" checked={docForm.isMandatory} onChange={(e) => updateDocField("isMandatory", e.target.checked)} /> Mandatory</label>
            <button type="submit" className="logistics-btn logistics-btn-primary logistics-btn-sm" disabled={submitting}>
              {submitting ? "Uploading..." : "Upload Document"}
            </button>
          </div>
        </form>
      )}

      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead>
            <tr><th>Type</th><th>Number</th><th>Expiry</th><th>Countdown</th><th>Verification</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {documents.length === 0 ? (
              <tr><td colSpan={6}><EmptyState message="No documents uploaded for this vehicle." /></td></tr>
            ) : (
              documents.map((d) => {
                const cd = getExpiryCountdown(d.expiryDate);
                return (
                  <tr key={d.id}>
                    <td><strong>{d.documentType}</strong> {d.isMandatory ? "*" : ""}</td>
                    <td>{d.documentNumber || "—"}</td>
                    <td>{d.expiryDate ? String(d.expiryDate).slice(0, 10) : "—"}</td>
                    <td>{cd ? <LogisticsStatusBadge status={cd.tone} label={cd.label} /> : "—"}</td>
                    <td><LogisticsStatusBadge status={d.verificationStatus} /></td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {perms.canDownload && d.filePath && (
                          <button type="button" className="logistics-btn logistics-btn-sm" onClick={() => handleDownload(d)} title="Download"><FaDownload /></button>
                        )}
                        {perms.canApprove && d.verificationStatus !== "VERIFIED" && (
                          <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-success" disabled={busyActionId === d.id} onClick={() => handleVerify(d.id, "VERIFIED")} title="Verify"><FaCheck /></button>
                        )}
                        {perms.canReject && d.verificationStatus !== "REJECTED" && (
                          <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" disabled={busyActionId === d.id} onClick={() => handleVerify(d.id, "REJECTED")} title="Reject"><FaTimes /></button>
                        )}
                        {perms.canDelete && (
                          <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" disabled={busyActionId === d.id} onClick={() => handleDelete(d.id)} title="Delete"><FaTrash /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default VehicleDocumentsTab;
