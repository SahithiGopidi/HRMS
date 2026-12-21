import React, { useState } from "react";
import { FaCrosshairs, FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import ConfirmActionModal from "../components/ConfirmActionModal";
import LogisticsModal from "../components/LogisticsModal";
import LogisticsStatusBadge from "../components/LogisticsStatusBadge";
import { LogisticsInput, LogisticsSelect } from "../components/LogisticsFormControls";
import logisticsMastersService from "../services/logisticsMastersService";
import { validateGeofenceProbeForm, validateLocationForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

const EMPTY_LOC = {
  locationCode: "",
  locationName: "",
  locationType: "HUB",
  branchId: "",
  addressLine1: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  latitude: "",
  longitude: "",
  geofenceRadiusMeters: 250,
  contactPerson: "",
  contactPhone: "",
  isActive: true,
};

function LocationsTab({ items, branches, perms, onReload }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_LOC);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [geoModal, setGeoModal] = useState(null);
  const [probeCoords, setProbeCoords] = useState({ latitude: "", longitude: "" });
  const [probeErrors, setProbeErrors] = useState({});
  const [geoResult, setGeoResult] = useState(null);

  const openModal = (row = null) => {
    setEditing(row);
    setErrors({});
    setForm(row ? { ...EMPTY_LOC, ...row, branchId: row.branchId ?? "", latitude: row.latitude ?? "", longitude: row.longitude ?? "" } : EMPTY_LOC);
    setModalOpen(true);
  };

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validation = validateLocationForm(form);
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
        locationCode: form.locationCode ? form.locationCode.trim().toUpperCase() : "",
        locationName: form.locationName.trim(),
        branchId: form.branchId === "" ? null : Number(form.branchId),
        latitude: form.latitude === "" ? null : Number(form.latitude),
        longitude: form.longitude === "" ? null : Number(form.longitude),
        geofenceRadiusMeters: Number(form.geofenceRadiusMeters || 250),
      };
      if (editing) {
        await logisticsMastersService.updateLocation(editing.id, payload);
        toastSuccess("Location updated.");
      } else {
        await logisticsMastersService.createLocation(payload);
        toastSuccess("Location created.");
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to save location."));
    } finally {
      setSaving(false);
    }
  };

  const handleTestGeofence = async (e) => {
    e.preventDefault();
    if (!geoModal) return;
    const validation = validateGeofenceProbeForm({ locationId: geoModal.id, ...probeCoords });
    if (!validation.isValid) {
      setProbeErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setProbeErrors({});
    try {
      const res = await logisticsMastersService.checkGeofence(geoModal.id, {
        latitude: Number(probeCoords.latitude),
        longitude: Number(probeCoords.longitude),
      });
      setGeoResult(res);
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Geofence check failed."));
    }
  };

  return (
    <div className="logistics-card">
      <div className="logistics-card-header">
        <h2 className="logistics-card-title">Locations & Geofencing</h2>
        {perms.canAdd && (
          <button type="button" className="logistics-btn logistics-btn-primary" onClick={() => openModal(null)}>
            <FaPlus /> Add Location
          </button>
        )}
      </div>

      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Type</th>
              <th>EMS Branch</th>
              <th>Coordinates</th>
              <th>Radius (m)</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={8}><EmptyState message="No logistics locations defined yet." /></td></tr>
            ) : (
              items.map((loc) => (
                <tr key={loc.id}>
                  <td><strong>{loc.locationCode}</strong></td>
                  <td>{loc.locationName}</td>
                  <td>{loc.locationType}</td>
                  <td>{loc.branchName || "—"}</td>
                  <td>{loc.latitude != null && loc.longitude != null ? `${loc.latitude}, ${loc.longitude}` : "—"}</td>
                  <td>{loc.geofenceRadiusMeters}</td>
                  <td><LogisticsStatusBadge status={loc.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="logistics-btn logistics-btn-sm"
                        title="Test Geofence"
                        onClick={() => {
                          setGeoModal(loc);
                          setGeoResult(null);
                          setProbeCoords({ latitude: loc.latitude ?? "", longitude: loc.longitude ?? "" });
                        }}
                      >
                        <FaCrosshairs /> Test Geofence
                      </button>
                      {perms.canEdit && <button type="button" className="logistics-btn logistics-btn-sm" onClick={() => openModal(loc)}><FaEdit /></button>}
                      {perms.canDelete && <button type="button" className="logistics-btn logistics-btn-sm logistics-btn-danger" onClick={() => setDeleteTarget(loc)}><FaTrash /></button>}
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
              <h3 className="logistics-card-title">{editing ? "Edit Location" : "Add Location"}</h3>
              <button type="button" className="logistics-btn logistics-btn-sm" onClick={requestClose} disabled={saving}>Close</button>
            </div>
            <div className="logistics-modal-body">
              <div className="logistics-grid-2">
                <LogisticsInput label="Location Code (blank = auto LOC)" maxLength={64} error={errors.locationCode} value={form.locationCode} onChange={(e) => updateField("locationCode", e.target.value)} />
                <LogisticsInput label="Location Name" required maxLength={200} error={errors.locationName} value={form.locationName} onChange={(e) => updateField("locationName", e.target.value)} />
                <LogisticsSelect
                  label="Location Type"
                  error={errors.locationType}
                  value={form.locationType}
                  onChange={(e) => updateField("locationType", e.target.value)}
                  options={[
                    { value: "HUB", label: "HUB" },
                    { value: "WAREHOUSE", label: "WAREHOUSE" },
                    { value: "BRANCH", label: "BRANCH" },
                    { value: "YARD", label: "YARD" },
                    { value: "PORT", label: "PORT" },
                    { value: "CUSTOMER_SITE", label: "CUSTOMER_SITE" },
                  ]}
                />
                <LogisticsSelect
                  label="Link EMS Branch (Optional)"
                  placeholder="-- None --"
                  value={form.branchId}
                  onChange={(e) => updateField("branchId", e.target.value)}
                  options={branches.map((b) => ({ value: b.id, label: b.branchName }))}
                />
                <LogisticsInput label="City" maxLength={100} value={form.city} onChange={(e) => updateField("city", e.target.value)} />
                <LogisticsInput label="Geofence Radius (m)" required type="number" min={10} max={100000} error={errors.geofenceRadiusMeters} value={form.geofenceRadiusMeters} onChange={(e) => updateField("geofenceRadiusMeters", e.target.value)} />
                <LogisticsInput label="Contact Phone" type="tel" maxLength={20} error={errors.contactPhone} value={form.contactPhone} onChange={(e) => updateField("contactPhone", e.target.value)} />
                <div className="logistics-field" style={{ justifyContent: "flex-end" }}><label className="logistics-checkbox-row"><input type="checkbox" checked={Boolean(form.isActive)} onChange={(e) => updateField("isActive", e.target.checked)} /> Active</label></div>
                <LogisticsInput label="Latitude" type="number" min={-90} max={90} step="0.000001" error={errors.latitude} value={form.latitude} onChange={(e) => updateField("latitude", e.target.value)} />
                <LogisticsInput label="Longitude" type="number" min={-180} max={180} step="0.000001" error={errors.longitude} value={form.longitude} onChange={(e) => updateField("longitude", e.target.value)} />
              </div>
            </div>
            <div className="logistics-modal-footer">
              <button type="button" className="logistics-btn" onClick={requestClose} disabled={saving}>Cancel</button>
              <button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Location"}</button>
            </div>
          </form>
        )}
      </LogisticsModal>

      <LogisticsModal open={Boolean(geoModal)} onClose={() => setGeoModal(null)} modalStyle={{ maxWidth: "480px" }} trackFormDirty={false}>
        {({ requestClose }) => geoModal && (
          <form noValidate onSubmit={handleTestGeofence}>
            <div className="logistics-modal-header">
              <h3 className="logistics-card-title">Test Geofence: {geoModal.locationName}</h3>
              <button type="button" className="logistics-btn logistics-btn-sm" onClick={requestClose}>Close</button>
            </div>
            <div className="logistics-modal-body">
              <div className="logistics-grid-2">
                <LogisticsInput label="Probe Latitude" required type="number" min={-90} max={90} step="0.000001" error={probeErrors.latitude} value={probeCoords.latitude} onChange={(e) => { setProbeErrors((p) => ({ ...p, latitude: undefined })); setProbeCoords({ ...probeCoords, latitude: e.target.value }); }} />
                <LogisticsInput label="Probe Longitude" required type="number" min={-180} max={180} step="0.000001" error={probeErrors.longitude} value={probeCoords.longitude} onChange={(e) => { setProbeErrors((p) => ({ ...p, longitude: undefined })); setProbeCoords({ ...probeCoords, longitude: e.target.value }); }} />
              </div>
              {geoResult && (
                <div style={{ marginTop: "14px", padding: "12px", borderRadius: "10px", background: "var(--bg-subtle, #f8fafc)", border: "1px solid var(--border-soft, #e2e8f0)" }}>
                  <div>Distance: <strong>{geoResult.distanceMeters} m</strong> (Allowed: {geoResult.geofenceRadiusMeters} m)</div>
                  <div style={{ marginTop: "6px" }}>
                    <LogisticsStatusBadge status={geoResult.isWithinGeofence ? "PASSED" : "FAILED"} label={geoResult.isWithinGeofence ? "INSIDE GEOFENCE" : "OUTSIDE GEOFENCE"} />
                  </div>
                </div>
              )}
            </div>
            <div className="logistics-modal-footer">
              <button type="button" className="logistics-btn" onClick={() => setGeoModal(null)}>Close</button>
              <button type="submit" className="logistics-btn logistics-btn-primary">Check Distance</button>
            </div>
          </form>
        )}
      </LogisticsModal>

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Location"
        message={`Delete location "${deleteTarget?.locationName}"?`}
        confirmLabel="Delete"
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          setSaving(true);
          try {
            await logisticsMastersService.deleteLocation(deleteTarget.id);
            toastSuccess("Location deleted.");
            setDeleteTarget(null);
            await onReload();
          } catch (err) {
            toastError(err?.response?.data?.message || "Failed to delete location.");
          } finally {
            setSaving(false);
          }
        }}
      />
    </div>
  );
}

export default LocationsTab;
