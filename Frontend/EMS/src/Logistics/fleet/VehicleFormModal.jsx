import React, { useEffect, useState } from "react";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import { LogisticsInput, LogisticsSelect } from "../components/LogisticsFormControls";
import LogisticsModal from "../components/LogisticsModal";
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
    <LogisticsModal
      open={open}
      busy={saving}
      onClose={onClose}
      discardTitle="Discard unsaved changes?"
      discardMessage="You have unsaved edits in the vehicle form. Closing now will discard them."
    >
      {({ requestClose }) => (
        <form noValidate onSubmit={handleSubmit}>
          <div className="logistics-modal-header">
            <h3 className="logistics-card-title">{editing ? "Edit Vehicle" : "Add Vehicle"}</h3>
            <button type="button" className="logistics-btn logistics-btn-sm" onClick={requestClose} disabled={saving}>Close</button>
          </div>
          <div className="logistics-modal-body">
            <div className="logistics-grid-2">
              <LogisticsInput
                label="Registration Number"
                required
                maxLength={24}
                error={errors.registrationNumber}
                value={form.registrationNumber}
                onChange={(e) => updateField("registrationNumber", e.target.value)}
              />
              <LogisticsInput
                label="Vehicle Code (blank = auto VEH)"
                maxLength={64}
                error={errors.vehicleCode}
                value={form.vehicleCode}
                onChange={(e) => updateField("vehicleCode", e.target.value)}
              />
              <LogisticsSelect
                label="Vehicle Type"
                placeholder="-- Select Type --"
                value={form.vehicleTypeId}
                onChange={(e) => updateField("vehicleTypeId", e.target.value)}
                options={vehicleTypes.map((vt) => ({ value: vt.id, label: vt.name }))}
              />
              <LogisticsSelect
                label="Home Location"
                placeholder="-- Select Location --"
                value={form.homeLocationId}
                onChange={(e) => updateField("homeLocationId", e.target.value)}
                options={locations.map((l) => ({ value: l.id, label: l.locationName }))}
              />
              <LogisticsSelect
                label="Ownership Type"
                value={form.ownershipType}
                onChange={(e) => updateField("ownershipType", e.target.value)}
                options={[
                  { value: "OWNED", label: "OWNED" },
                  { value: "LEASED", label: "LEASED" },
                  { value: "MARKET", label: "MARKET" },
                ]}
              />
              <LogisticsSelect
                label="Fuel Type"
                value={form.fuelType}
                onChange={(e) => updateField("fuelType", e.target.value)}
                options={[
                  { value: "DIESEL", label: "DIESEL" },
                  { value: "PETROL", label: "PETROL" },
                  { value: "CNG", label: "CNG" },
                  { value: "ELECTRIC", label: "ELECTRIC" },
                ]}
              />
              <LogisticsInput
                label="Make"
                maxLength={100}
                value={form.make}
                onChange={(e) => updateField("make", e.target.value)}
              />
              <LogisticsInput
                label="Model"
                maxLength={100}
                value={form.model}
                onChange={(e) => updateField("model", e.target.value)}
              />
              <LogisticsInput
                label="Manufacture Year"
                type="number"
                min={1950}
                max={new Date().getFullYear() + 1}
                error={errors.modelYear}
                value={form.modelYear}
                onChange={(e) => updateField("modelYear", e.target.value)}
              />
              <LogisticsInput
                label="Odometer (KM)"
                required
                type="number"
                min={0}
                max={10000000}
                step="0.1"
                error={errors.odometerKm}
                value={form.odometerKm}
                onChange={(e) => updateField("odometerKm", e.target.value)}
              />
              <div className="logistics-field" style={{ justifyContent: "flex-end" }}><label className="logistics-checkbox-row"><input type="checkbox" checked={Boolean(form.isActive)} onChange={(e) => updateField("isActive", e.target.checked)} /> Active Vehicle</label></div>
              <LogisticsInput
                label="Chassis / VIN #"
                maxLength={32}
                error={errors.vinChassisNumber}
                value={form.vinChassisNumber}
                onChange={(e) => updateField("vinChassisNumber", e.target.value)}
              />
              <LogisticsInput
                label="Engine #"
                maxLength={64}
                value={form.engineNumber}
                onChange={(e) => updateField("engineNumber", e.target.value)}
              />
            </div>
          </div>
          <div className="logistics-modal-footer">
            <button type="button" className="logistics-btn" onClick={requestClose} disabled={saving}>Cancel</button>
            <button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Vehicle"}</button>
          </div>
        </form>
      )}
    </LogisticsModal>
  );
}

export default VehicleFormModal;
