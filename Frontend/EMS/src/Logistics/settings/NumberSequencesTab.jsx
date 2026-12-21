import React, { useMemo, useState } from "react";
import { FaEdit, FaEye, FaPlus } from "react-icons/fa";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import LogisticsModal from "../components/LogisticsModal";
import LogisticsFieldError from "../components/LogisticsFieldError";
import logisticsSettingsService from "../services/logisticsSettingsService";
import { validateNumberSequenceForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

const STANDARD_KEYS = ["VEH", "DRV", "LOC", "RTE", "CUST", "RATE", "MNT", "INSP", "INC", "CLM", "VIOL", "BKG", "TRP", "INV"];

const EMPTY_SEQUENCE = {
  sequenceKey: "",
  prefix: "",
  dateFormat: "NONE",
  paddingLength: 4,
  currentNumber: 0,
  resetPeriod: "NEVER",
  isActive: true,
};

function NumberSequencesTab({ sequences, canAdd, canEdit, onReload }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSeq, setEditingSeq] = useState(null);
  const [seqForm, setSeqForm] = useState(EMPTY_SEQUENCE);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [previewMap, setPreviewMap] = useState({});

  const mergedRows = useMemo(() => {
    const byKey = new Map(
      (sequences || []).map((s) => [String(s.sequenceKey || "").toUpperCase(), s])
    );
    const ordered = STANDARD_KEYS.map((key) => {
      const existing = byKey.get(key);
      if (existing) {
        byKey.delete(key);
        return existing;
      }
      return {
        id: null,
        sequenceKey: key,
        prefix: `${key}-`,
        dateFormat: "NONE",
        paddingLength: 4,
        currentNumber: 0,
        resetPeriod: "NEVER",
        isActive: true,
        previewCode: `${key}-0001`,
        uninitialized: true,
      };
    });
    return [...ordered, ...Array.from(byKey.values())];
  }, [sequences]);

  const openModal = (seq = null) => {
    setEditingSeq(seq?.id ? seq : null);
    setErrors({});
    setSeqForm(
      seq
        ? {
            sequenceKey: seq.sequenceKey,
            prefix: seq.prefix,
            dateFormat: seq.dateFormat || "NONE",
            paddingLength: seq.paddingLength ?? 4,
            currentNumber: seq.currentNumber ?? 0,
            resetPeriod: seq.resetPeriod || "NEVER",
            isActive: seq.isActive !== false,
          }
        : EMPTY_SEQUENCE
    );
    setModalOpen(true);
  };

  const updateSeqField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setSeqForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateNumberSequenceForm(seqForm);
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const payload = {
        ...seqForm,
        sequenceKey: seqForm.sequenceKey.trim().toUpperCase(),
        prefix: seqForm.prefix.trim(),
        paddingLength: Number(seqForm.paddingLength),
        currentNumber: Number(seqForm.currentNumber),
      };
      if (editingSeq?.id) {
        await logisticsSettingsService.updateNumberSequence(editingSeq.id, payload);
        toastSuccess("Number sequence updated.");
      } else {
        await logisticsSettingsService.createNumberSequence(payload);
        toastSuccess("Number sequence saved.");
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to save number sequence."));
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = async (key) => {
    try {
      const data = await logisticsSettingsService.previewNumberSequence(key);
      setPreviewMap((prev) => ({ ...prev, [key]: data?.previewCode || "" }));
      toastSuccess(`Next ${key} preview: ${data?.previewCode || ""}`);
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, `Failed to preview ${key}`));
    }
  };

  return (
    <div className="logistics-card">
      <div className="logistics-toolbar">
        <div>
          <h2 className="logistics-card-title">Document Number Sequences</h2>
          <div style={{ fontSize: "12.5px", color: "#64748b" }}>
            Standard keys across Group 1–3 (`VEH`, `DRV`, `LOC`, `RTE`, `CUST`, `RATE`, `MNT`, `INSP`, `INC`, `CLM`, `VIOL`, `BKG`, `TRP`, `INV`).
          </div>
        </div>
        {canAdd && (
          <button type="button" className="logistics-btn logistics-btn-primary" onClick={() => openModal(null)}>
            <FaPlus /> Add Custom Sequence
          </button>
        )}
      </div>

      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead>
            <tr>
              <th>Key</th>
              <th>Prefix</th>
              <th>Date Format</th>
              <th>Padding</th>
              <th>Current #</th>
              <th>Reset</th>
              <th>Next Preview</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {mergedRows.length === 0 ? (
              <tr><td colSpan={9}><EmptyState message="No number sequences found." /></td></tr>
            ) : (
              mergedRows.map((seq) => (
                <tr key={seq.sequenceKey}>
                  <td><strong>{seq.sequenceKey}</strong></td>
                  <td>{seq.prefix}</td>
                  <td>{seq.dateFormat}</td>
                  <td>{seq.paddingLength}</td>
                  <td>{seq.currentNumber}</td>
                  <td>{seq.resetPeriod}</td>
                  <td><code>{previewMap[seq.sequenceKey] || seq.previewCode}</code></td>
                  <td>
                    <LogisticsStatusBadge
                      status={seq.uninitialized ? "PENDING" : seq.isActive ? "ACTIVE" : "INACTIVE"}
                      label={seq.uninitialized ? "DEFAULT" : seq.isActive ? "ACTIVE" : "INACTIVE"}
                    />
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="logistics-btn logistics-btn-sm"
                        onClick={() => handlePreview(seq.sequenceKey)}
                      >
                        <FaEye /> Preview Next Code
                      </button>
                      {(seq.id ? canEdit : canAdd) && (
                        <button
                          type="button"
                          className="logistics-btn logistics-btn-sm"
                          onClick={() => openModal(seq)}
                        >
                          <FaEdit /> {seq.id ? "Edit" : "Configure"}
                        </button>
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
              <h3 className="logistics-card-title">{editingSeq ? "Edit Number Sequence" : "Configure Number Sequence"}</h3>
              <button type="button" className="logistics-btn logistics-btn-sm" onClick={requestClose} disabled={saving}>Close</button>
            </div>
            <div className="logistics-modal-body">
              <div className="logistics-grid-2">
                <div className="logistics-field">
                  <label>Sequence Key *</label>
                  <input
                    required
                    maxLength={32}
                    className="logistics-input"
                    aria-invalid={Boolean(errors.sequenceKey)}
                    value={seqForm.sequenceKey}
                    disabled={Boolean(editingSeq)}
                    onChange={(e) => updateSeqField("sequenceKey", e.target.value)}
                  />
                  <LogisticsFieldError message={errors.sequenceKey} />
                </div>
                <div className="logistics-field">
                  <label>Prefix *</label>
                  <input
                    required
                    maxLength={32}
                    className="logistics-input"
                    aria-invalid={Boolean(errors.prefix)}
                    value={seqForm.prefix}
                    onChange={(e) => updateSeqField("prefix", e.target.value)}
                  />
                  <LogisticsFieldError message={errors.prefix} />
                </div>
                <div className="logistics-field">
                  <label>Date Format</label>
                  <select className="logistics-select" aria-invalid={Boolean(errors.dateFormat)} value={seqForm.dateFormat} onChange={(e) => updateSeqField("dateFormat", e.target.value)}>
                    <option value="NONE">NONE</option>
                    <option value="YYYYMM">YYYYMM</option>
                    <option value="YYYYMMDD">YYYYMMDD</option>
                  </select>
                  <LogisticsFieldError message={errors.dateFormat} />
                </div>
                <div className="logistics-field">
                  <label>Reset Period</label>
                  <select className="logistics-select" aria-invalid={Boolean(errors.resetPeriod)} value={seqForm.resetPeriod} onChange={(e) => updateSeqField("resetPeriod", e.target.value)}>
                    <option value="NEVER">NEVER</option>
                    <option value="MONTHLY">MONTHLY</option>
                    <option value="YEARLY">YEARLY</option>
                  </select>
                  <LogisticsFieldError message={errors.resetPeriod} />
                </div>
                <div className="logistics-field">
                  <label>Padding Length *</label>
                  <input type="number" min={1} max={12} required className="logistics-input" aria-invalid={Boolean(errors.paddingLength)} value={seqForm.paddingLength} onChange={(e) => updateSeqField("paddingLength", e.target.value)} />
                  <LogisticsFieldError message={errors.paddingLength} />
                </div>
                <div className="logistics-field">
                  <label>Current Number *</label>
                  <input type="number" min={0} max={999999999} required className="logistics-input" aria-invalid={Boolean(errors.currentNumber)} value={seqForm.currentNumber} onChange={(e) => updateSeqField("currentNumber", e.target.value)} />
                  <LogisticsFieldError message={errors.currentNumber} />
                </div>
              </div>
              <div style={{ marginTop: "12px" }}>
                <label className="logistics-checkbox-row">
                  <input type="checkbox" checked={Boolean(seqForm.isActive)} onChange={(e) => setSeqForm({ ...seqForm, isActive: e.target.checked })} />
                  Active Sequence
                </label>
              </div>
            </div>
            <div className="logistics-modal-footer">
              <button type="button" className="logistics-btn" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
              <button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Save Sequence"}
              </button>
            </div>
          </form>
        )}
      </LogisticsModal>
    </div>
  );
}

export default NumberSequencesTab;
