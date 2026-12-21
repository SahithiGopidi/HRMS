import React, { useEffect, useState } from "react";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import ConfirmActionModal from "../components/ConfirmActionModal";
import LogisticsFieldError from "../components/LogisticsFieldError";
import useModalBehavior from "../hooks/useModalBehavior";
import fleetService from "../services/fleetService";
import { validateVehicleForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

const EMPTY_VEHICLE = {
  vehicleCode: "",
  registrationNumber: "",
  vehicleTypeId: "",
  homeLocationId: "",
  ownershipType: "OWNED",
  make: "",
  model: "",
  modelYear: new Date().getFullYear(),
  vinChassisNumber: "",
  engineNumber: "",
  fuelType: "DIESEL",
  odometerKm: 0,
  notes: "",
  isActive: true,
};

function VehicleFormModal({ open, editing, vehicleTypes, locations, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_VEHICLE);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const {
    backdropProps,
    containerProps,
    requestClose,
    showDiscardConfirm,
    confirmDiscard,
    cancelDiscard,
  } = useModalBehavior({
    open,
    busy: saving,
    trackFormDirty: true,
    onClose,
  });

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(
        editing
          ? {
              ...EMPTY_VEHICLE,
              ...editing,
              vehicleTypeId: editing.vehicleTypeId ?? "",
              homeLocationId: editing.homeLocationId ?? "",
              modelYear: editing.modelYear ?? new Date().getFullYear(),
            }
          : EMPTY_VEHICLE
      );
    }
  }, [open, editing]);

  if (!open) return null;

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateVehicleForm(form);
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
        registrationNumber: form.registrationNumber.trim().toUpperCase(),
        vehicleCode: form.vehicleCode ? form.vehicleCode.trim().toUpperCase() : "",
        vehicleTypeId: form.vehicleTypeId === "" ? null : Number(form.vehicleTypeId),
        homeLocationId: form.homeLocationId === "" ? null : Number(form.homeLocationId),
        modelYear: form.modelYear === "" ? null : Number(form.modelYear),
        odometerKm: Number(form.odometerKm || 0),
      };
      if (editing) {
        await fleetService.updateVehicle(editing.id, payload);
        toastSuccess("Vehicle updated.");
      } else {
        await fleetService.createVehicle(payload);
        toastSuccess("Vehicle created.");
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to save vehicle."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="logistics-modal-backdrop" role="presentation" {...backdropProps}>
        <form noValidate onSubmit={handleSubmit} {...containerProps} className="logistics-modal" role="dialog" aria-modal="true">
          <div className="logistics-modal-header">
            <h3 className="logistics-card-title">{editing ? "Edit Vehicle" : "Add Vehicle"}</h3>
            <button type="button" className="logistics-btn logistics-btn-sm" onClick={requestClose} disabled={saving}>Close</button>
          </div>
        <div className="logistics-modal-body">
          <div className="logistics-grid-2">
            <div className="logistics-field"><label>Registration Number *</label><input required maxLength={24} className="logistics-input" aria-invalid={Boolean(errors.registrationNumber)} value={form.registrationNumber} onChange={(e) => updateField("registrationNumber", e.target.value)} /><LogisticsFieldError message={errors.registrationNumber} /></div>
            <div className="logistics-field"><label>Vehicle Code (blank = auto VEH)</label><input maxLength={64} className="logistics-input" aria-invalid={Boolean(errors.vehicleCode)} value={form.vehicleCode || ""} onChange={(e) => updateField("vehicleCode", e.target.value)} /><LogisticsFieldError message={errors.vehicleCode} /></div>
            <div className="logistics-field">
              <label>Vehicle Type</label>
              <select className="logistics-select" value={form.vehicleTypeId} onChange={(e) => updateField("vehicleTypeId", e.target.value)}>
                <option value="">-- Select Type --</option>
                {vehicleTypes.map((vt) => <option key={vt.id} value={vt.id}>{vt.name}</option>)}
              </select>
            </div>
            <div className="logistics-field">
              <label>Home Location</label>
              <select className="logistics-select" value={form.homeLocationId} onChange={(e) => updateField("homeLocationId", e.target.value)}>
                <option value="">-- Select Location --</option>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.locationName}</option>)}
              </select>
            </div>
            <div className="logistics-field">
              <label>Ownership Type</label>
              <select className="logistics-select" value={form.ownershipType} onChange={(e) => updateField("ownershipType", e.target.value)}>
                <option value="OWNED">OWNED</option>
                <option value="LEASED">LEASED</option>
                <option value="MARKET">MARKET</option>
              </select>
            </div>
            <div className="logistics-field">
              <label>Fuel Type</label>
              <select className="logistics-select" value={form.fuelType} onChange={(e) => updateField("fuelType", e.target.value)}>
                <option value="DIESEL">DIESEL</option>
                <option value="PETROL">PETROL</option>
                <option value="CNG">CNG</option>
                <option value="ELECTRIC">ELECTRIC</option>
              </select>
            </div>
            <div className="logistics-field"><label>Make</label><input maxLength={100} className="logistics-input" value={form.make || ""} onChange={(e) => updateField("make", e.target.value)} /></div>
            <div className="logistics-field"><label>Model</label><input maxLength={100} className="logistics-input" value={form.model || ""} onChange={(e) => updateField("model", e.target.value)} /></div>
            <div className="logistics-field"><label>Manufacture Year</label><input type="number" min={1950} max={new Date().getFullYear() + 1} className="logistics-input" aria-invalid={Boolean(errors.modelYear)} value={form.modelYear} onChange={(e) => updateField("modelYear", e.target.value)} /><LogisticsFieldError message={errors.modelYear} /></div>
            <div className="logistics-field"><label>Odometer (KM) *</label><input type="number" min={0} max={10000000} step="0.1" className="logistics-input" aria-invalid={Boolean(errors.odometerKm)} value={form.odometerKm} onChange={(e) => updateField("odometerKm", e.target.value)} /><LogisticsFieldError message={errors.odometerKm} /></div>
            <div className="logistics-field" style={{ justifyContent: "flex-end" }}><label className="logistics-checkbox-row"><input type="checkbox" checked={Boolean(form.isActive)} onChange={(e) => updateField("isActive", e.target.checked)} /> Active Vehicle</label></div>
            <div className="logistics-field"><label>Chassis / VIN #</label><input maxLength={32} className="logistics-input" aria-invalid={Boolean(errors.vinChassisNumber)} value={form.vinChassisNumber || ""} onChange={(e) => updateField("vinChassisNumber", e.target.value)} /><LogisticsFieldError message={errors.vinChassisNumber} /></div>
            <div className="logistics-field"><label>Engine #</label><input maxLength={64} className="logistics-input" value={form.engineNumber || ""} onChange={(e) => updateField("engineNumber", e.target.value)} /></div>
          </div>
        </div>
        <div className="logistics-modal-footer">
          <button type="button" className="logistics-btn" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Vehicle"}</button>
        </div>
      </form>
    </div>

    <ConfirmActionModal
      open={showDiscardConfirm}
      title="Discard unsaved changes?"
      message="You have unsaved edits in the vehicle form. Closing now will discard them."
      confirmLabel="Discard Changes"
      onConfirm={confirmDiscard}
      onCancel={cancelDiscard}
    />
  </>
  );
}

export default VehicleFormModal;
