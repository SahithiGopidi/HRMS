import React, { useEffect, useState } from "react";
import { FaCog, FaHashtag, FaSlidersH } from "react-icons/fa";
import { TableSkeleton } from "../../components/Skeletons";
import { toastError, toastSuccess } from "../../components/common/Toast/toastService";
import LogisticsShell from "../components/LogisticsShell";
import LogisticsTabs from "../components/LogisticsTabs";
import useLogisticsPermissions from "../hooks/useLogisticsPermissions";
import logisticsSettingsService from "../services/logisticsSettingsService";
import GeneralSettingsTab from "./GeneralSettingsTab";
import NumberSequencesTab from "./NumberSequencesTab";
import { validateLogisticsSettingsForm } from "../utils/logisticsValidation";
import { getLogisticsErrorMessage } from "../services/logisticsHttp";

const DEFAULT_SETTINGS = {
  blockDispatchOnExpiredVehicleDoc: true,
  blockDispatchOnExpiredLicense: true,
  blockDispatchOnFailedInspection: true,
  requireActiveDutyLog: false,
  requirePreDispatchInspection: true,
  allowRateOverride: true,
  allowDriverCrossBranchDispatch: true,
  documentExpiryAlertDays: 30,
  licenseExpiryAlertDays: 30,
  maintenanceAlertDays: 15,
  defaultCurrency: "INR",
  defaultDistanceUnit: "KM",
  defaultWeightUnit: "KG",
  defaultVolumeUnit: "CBM",
  defaultGeofenceRadiusMeters: 250,
};

function LogisticsSettingsPage() {
  const perms = useLogisticsPermissions(1014, "Logistics Settings");
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [sequences, setSequences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsErrors, setSettingsErrors] = useState({});

  const loadData = async () => {
    setLoading(true);
    try {
      const [settingsData, seqData] = await Promise.all([
        logisticsSettingsService.getSettings(),
        logisticsSettingsService.getNumberSequences(),
      ]);
      setSettings({ ...DEFAULT_SETTINGS, ...(settingsData || {}) });
      setSequences(Array.isArray(seqData) ? seqData : []);
    } catch (error) {
      toastError(getLogisticsErrorMessage(error, "Failed to load Logistics settings."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const validation = validateLogisticsSettingsForm(settings);
    if (!validation.isValid) {
      setSettingsErrors(validation.errors);
      toastError(validation.firstError);
      return;
    }
    setSettingsErrors({});
    setSavingSettings(true);
    try {
      const payload = {
        ...settings,
        defaultCurrency: String(settings.defaultCurrency || "").trim().toUpperCase(),
        licenseExpiryAlertDays: Number(settings.licenseExpiryAlertDays),
        documentExpiryAlertDays: Number(settings.documentExpiryAlertDays),
        maintenanceAlertDays: Number(settings.maintenanceAlertDays),
        defaultGeofenceRadiusMeters: Number(settings.defaultGeofenceRadiusMeters),
      };
      const updated = await logisticsSettingsService.updateSettings(payload);
      setSettings({ ...DEFAULT_SETTINGS, ...updated });
      toastSuccess("Logistics settings updated.");
    } catch (error) {
      toastError(getLogisticsErrorMessage(error, "Failed to update Logistics settings."));
    } finally {
      setSavingSettings(false);
    }
  };

  const tabs = [
    { key: "general", label: "General & Compliance Rules", icon: FaSlidersH },
    { key: "sequences", label: "Document Number Sequences", icon: FaHashtag, count: sequences.length },
  ];

  return (
    <LogisticsShell
      moduleId={1014}
      title="Logistics Settings"
      subtitle="Configure organization-level compliance rules, expiry windows, units, and document number sequences."
      icon={FaCog}
    >
      <LogisticsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {loading ? (
        <div className="logistics-card"><TableSkeleton rows={6} columns={4} /></div>
      ) : activeTab === "general" ? (
        <GeneralSettingsTab
          settings={settings}
          setSettings={setSettings}
          errors={settingsErrors}
          clearError={(field) => setSettingsErrors((prev) => ({ ...prev, [field]: undefined }))}
          canEdit={perms.canEdit}
          saving={savingSettings}
          onSubmit={handleSaveSettings}
        />
      ) : (
        <NumberSequencesTab
          sequences={sequences}
          canAdd={perms.canAdd}
          canEdit={perms.canEdit}
          onReload={loadData}
        />
      )}
    </LogisticsShell>
  );
}

export default LogisticsSettingsPage;
