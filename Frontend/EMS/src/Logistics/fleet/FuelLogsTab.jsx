import React, { useState } from "react";
import EmptyState from "../../components/EmptyState";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import LogisticsFieldError from "../components/LogisticsFieldError";
import fleetService from "../services/fleetService";
import { validateFuelLogForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

function FuelLogsTab({ vehicleId, currentOdometerKm = 0, fuelLogs, perms, onReload }) {
  const [form, setForm] = useState({ fuelStation: "", quantityLiters: "", pricePerLiter: "", odometerKm: "", receiptReference: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const latestOdometer = Math.max(
    Number(currentOdometerKm || 0),
    ...(fuelLogs || []).map((f) => Number(f.odometerKm || 0))
  );

  const updateField = (field, value) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddFuel = async (e) => {
    e.preventDefault();
    const validation = validateFuelLogForm(
      { ...form, pricePerLiter: form.pricePerLiter === "" ? 0 : form.pricePerLiter },
      latestOdometer
    );
    if (!validation.isValid) {
      setErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await fleetService.addFuelLog(vehicleId, {
        fuelStation: form.fuelStation.trim(),
        quantityLiters: Number(form.quantityLiters),
        pricePerLiter: Number(form.pricePerLiter || 0),
        odometerKm: Number(form.odometerKm),
        receiptReference: form.receiptReference.trim(),
      });
      toastSuccess("Fuel log added & mileage calculated.");
      setForm({ fuelStation: "", quantityLiters: "", pricePerLiter: "", odometerKm: "", receiptReference: "" });
      await onReload();
    } catch (err) {
      toastError(getLogisticsErrorMessage(err, "Failed to log fuel."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {perms.canAdd && (
        <form noValidate onSubmit={handleAddFuel} className="logistics-grid-4" style={{ marginBottom: "16px", padding: "12px", background: "var(--bg-subtle, #f8fafc)", borderRadius: "10px" }}>
          <div className="logistics-field"><label>Odometer (KM) *</label><input required type="number" min={latestOdometer || 0.1} step="0.1" className="logistics-input" aria-invalid={Boolean(errors.odometerKm)} value={form.odometerKm} onChange={(e) => updateField("odometerKm", e.target.value)} /><LogisticsFieldError message={errors.odometerKm} /></div>
          <div className="logistics-field"><label>Liters *</label><input required type="number" min={0.01} max={10000} step="0.01" className="logistics-input" aria-invalid={Boolean(errors.quantityLiters)} value={form.quantityLiters} onChange={(e) => updateField("quantityLiters", e.target.value)} /><LogisticsFieldError message={errors.quantityLiters} /></div>
          <div className="logistics-field"><label>Cost / Liter</label><input type="number" min={0} max={10000} step="0.01" className="logistics-input" aria-invalid={Boolean(errors.pricePerLiter)} value={form.pricePerLiter} onChange={(e) => updateField("pricePerLiter", e.target.value)} /><LogisticsFieldError message={errors.pricePerLiter} /></div>
          <div className="logistics-field"><label>Station / Receipt</label><input maxLength={150} className="logistics-input" placeholder="Station or receipt #" value={form.fuelStation} onChange={(e) => updateField("fuelStation", e.target.value)} /></div>
          <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="logistics-btn logistics-btn-primary logistics-btn-sm" disabled={saving}>{saving ? "Saving..." : "Log Fuel Fill"}</button>
          </div>
        </form>
      )}

      <div className="logistics-table-wrap">
        <table className="logistics-table">
          <thead>
            <tr><th>Date</th><th>Station</th><th>Prev Odo</th><th>New Odo</th><th>Dist (KM)</th><th>Liters</th><th>Mileage (km/L)</th><th>Total Cost</th></tr>
          </thead>
          <tbody>
            {fuelLogs.length === 0 ? (
              <tr><td colSpan={8}><EmptyState message="No fuel fills logged yet." /></td></tr>
            ) : (
              fuelLogs.map((f) => (
                <tr key={f.id}>
                  <td>{String(f.fuelDate).slice(0, 10)}</td>
                  <td>{f.fuelStation || f.receiptReference || "—"}</td>
                  <td>{f.previousOdometerKm}</td>
                  <td>{f.odometerKm}</td>
                  <td>{f.distanceCoveredKm}</td>
                  <td>{f.quantityLiters}</td>
                  <td><strong>{f.calculatedMileageKmPerL ?? "—"}</strong></td>
                  <td>{f.totalCost}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default FuelLogsTab;
