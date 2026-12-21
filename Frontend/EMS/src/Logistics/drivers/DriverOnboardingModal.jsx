import React, { useEffect, useState } from "react";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import { LogisticsInput, LogisticsSelect } from "../components/LogisticsFormControls";
import LogisticsModal from "../components/LogisticsModal";
import driverService from "../services/driverService";
import { validateDriverOnboardForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

const EMPTY_ONBOARD = {
  employeeId: "",
  driverCode: "",
  homeLocationId: "",
  bloodGroup: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  experienceYears: 2,
  isHazmatCertified: false,
  notes: "",
  isActive: true,
};

function DriverOnboardingModal({ open, eligibleEmployees, locations, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_ONBOARD);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(EMPTY_ONBOARD);
    }
  }, [open]);

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateDriverOnboardForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await driverService.createDriver({
        ...form,
        driverCode: form.driverCode ? form.driverCode.trim().toUpperCase() : "",
        bloodGroup: form.bloodGroup ? form.bloodGroup.trim().toUpperCase() : "",
        homeLocationId: form.homeLocationId === "" ? null : Number(form.homeLocationId),
        experienceYears: form.experienceYears === "" ? 0 : Number(form.experienceYears),
      });
      toastSuccess("Employee onboarded as Logistics driver.");
      setForm(EMPTY_ONBOARD);
      onSaved?.();
      onClose();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to onboard driver."));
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
      discardMessage="You have unsaved edits in the driver onboarding form. Closing now will discard them."
    >
      {({ requestClose }) => (
        <form noValidate onSubmit={handleSubmit}>
          <div className="logistics-modal-header">
            <h3 className="logistics-card-title">Onboard Active Employee as Driver</h3>
            <button type="button" className="logistics-btn logistics-btn-sm" onClick={requestClose} disabled={saving}>Close</button>
          </div>
          <div className="logistics-modal-body">
            <div className="logistics-grid-2">
              <LogisticsSelect
                label="Employee (Logistics dept prioritized)"
                required
                placeholder="-- Select Eligible Employee --"
                error={errors.employeeId}
                value={form.employeeId}
                onChange={(e) => updateField("employeeId", e.target.value)}
                options={eligibleEmployees.map((emp) => ({
                  value: emp.employeeId,
                  label: `${emp.isLogisticsDepartment ? "[Logistics] " : ""}${emp.name} (${emp.employeeId}) · ${emp.roleName}`,
                }))}
              />
              <LogisticsInput
                label="Driver Code / Badge (blank = auto DRV)"
                maxLength={64}
                error={errors.driverCode}
                value={form.driverCode}
                onChange={(e) => updateField("driverCode", e.target.value)}
              />
              <LogisticsSelect
                label="Home Location"
                placeholder="-- None --"
                value={form.homeLocationId}
                onChange={(e) => updateField("homeLocationId", e.target.value)}
                options={locations.map((l) => ({ value: l.id, label: l.locationName }))}
              />
              <LogisticsInput
                label="Blood Group"
                maxLength={8}
                placeholder="e.g. O+"
                error={errors.bloodGroup}
                value={form.bloodGroup}
                onChange={(e) => updateField("bloodGroup", e.target.value)}
              />
              <LogisticsInput
                label="Emergency Contact Name"
                maxLength={150}
                value={form.emergencyContactName}
                onChange={(e) => updateField("emergencyContactName", e.target.value)}
              />
              <LogisticsInput
                label="Emergency Contact Phone"
                type="tel"
                maxLength={20}
                error={errors.emergencyContactPhone}
                value={form.emergencyContactPhone}
                onChange={(e) => updateField("emergencyContactPhone", e.target.value)}
              />
              <LogisticsInput
                label="Experience (Years)"
                type="number"
                min={0}
                max={70}
                error={errors.experienceYears}
                value={form.experienceYears}
                onChange={(e) => updateField("experienceYears", e.target.value)}
              />
              <div className="logistics-field" style={{ justifyContent: "flex-end" }}>
                <label className="logistics-checkbox-row"><input type="checkbox" checked={Boolean(form.isHazmatCertified)} onChange={(e) => updateField("isHazmatCertified", e.target.checked)} /> Hazmat Certified</label>
              </div>
            </div>
          </div>
          <div className="logistics-modal-footer">
            <button type="button" className="logistics-btn" onClick={requestClose} disabled={saving}>Cancel</button>
            <button type="submit" className="logistics-btn logistics-btn-primary" disabled={saving}>{saving ? "Onboarding..." : "Create Driver Profile"}</button>
          </div>
        </form>
      )}
    </LogisticsModal>
  );
}

export default DriverOnboardingModal;
