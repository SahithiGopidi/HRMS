/**
 * Field-level and workflow validations for Logistics Masters, Fleet Management,
 * Driver Management, Compliance & Safety, and Logistics Settings.
 * Pure JS helpers (no UI dependencies) so they execute identically in UI forms and automated Node tests.
 */

export const CODE_REGEX = /^[A-Za-z0-9_-]+$/;
export const CURRENCY_REGEX = /^[A-Za-z]{3}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_ALLOWED_REGEX = /^[+\d\s().-]+$/;
export const POSTAL_REGEX = /^[A-Za-z0-9\s-]{3,16}$/;
export const TAX_NUMBER_REGEX = /^[A-Za-z0-9\s-]{5,30}$/;
export const REGISTRATION_NUMBER_REGEX = /^[A-Za-z0-9\s-]{4,24}$/;
export const VIN_REGEX = /^[A-Za-z0-9-]{6,32}$/;
export const BLOOD_GROUP_REGEX = /^(A|B|AB|O)[+-]$/i;

export const ALLOWED_DOCUMENT_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;

export const VALID_DISTANCE_UNITS = ["KM", "MI"];
export const VALID_WEIGHT_UNITS = ["KG", "TON"];
export const VALID_VOLUME_UNITS = ["CBM", "CFT"];
export const VALID_DATE_FORMATS = ["NONE", "YYYYMM", "YYYYMMDD"];
export const VALID_RESET_PERIODS = ["NEVER", "MONTHLY", "YEARLY"];
export const VALID_CUSTOMER_TYPES = ["CORPORATE", "BROKER", "RETAIL"];
export const VALID_LOCATION_TYPES = ["HUB", "WAREHOUSE", "BRANCH", "YARD", "PORT", "DEPOT", "CUSTOMER_SITE"];
export const VALID_STOP_TYPES = ["PICKUP", "TRANSIT", "DROP", "DELIVERY", "FUEL", "REST"];
export const VALID_ROUTE_TYPES = ["STANDARD", "EXPRESS", "LINEHAUL", "LOCAL"];
export const VALID_PRICING_MODELS = ["FLAT", "PER_KM", "PER_KG", "SLAB_WEIGHT", "SLAB_DISTANCE"];
export const VALID_CHARGE_TYPES = ["TAX", "SURCHARGE", "FUEL_SURCHARGE", "TOLL", "DETENTION", "HANDLING", "DISCOUNT"];
export const VALID_CALCULATION_MODES = ["PERCENTAGE", "FIXED"];
export const VALID_INSPECTION_TYPES = [
  "PRE_TRIP",
  "POST_TRIP",
  "WEEKLY",
  "MONTHLY",
  "PRE_DISPATCH",
  "PERIODIC",
  "SAFETY_AUDIT",
];
export const VALID_INSPECTION_RESULTS = ["PASSED", "FAILED", "CONDITIONAL"];
export const VALID_SHIFT_TYPES = ["REGULAR", "NIGHT", "LONG_HAUL", "STANDBY", "DRIVE", "REST", "LOADING"];

const hasValue = (val) => val !== undefined && val !== null && String(val).trim() !== "";

const toTrimmed = (val) => (val === undefined || val === null ? "" : String(val).trim());

const buildResult = (errors) => {
  const keys = Object.keys(errors);
  return {
    isValid: keys.length === 0,
    errors,
    firstError: keys.length > 0 ? errors[keys[0]] : "",
  };
};

/**
 * Validates an identifier/code field (alphanumeric, `_`, `-`).
 */
export function validateCode(value, label, { required = false, maxLength = 64 } = {}) {
  const trimmed = toTrimmed(value);
  if (!trimmed) {
    return required ? `${label} is required.` : "";
  }
  if (trimmed.length > maxLength) {
    return `${label} cannot exceed ${maxLength} characters.`;
  }
  if (!CODE_REGEX.test(trimmed)) {
    return `${label} may only contain letters, numbers, hyphens, and underscores.`;
  }
  return "";
}

/**
 * Validates a required or length-bounded text field.
 */
export function validateText(value, label, { required = false, minLength = 0, maxLength = 500 } = {}) {
  const trimmed = toTrimmed(value);
  if (!trimmed) {
    return required ? `${label} is required.` : "";
  }
  if (minLength > 0 && trimmed.length < minLength) {
    return `${label} must be at least ${minLength} characters.`;
  }
  if (trimmed.length > maxLength) {
    return `${label} cannot exceed ${maxLength} characters.`;
  }
  return "";
}

/**
 * Validates numeric input against required, range, integer, and positivity constraints.
 */
export function validateNumberRange(
  value,
  label,
  { required = false, min = null, max = null, integer = false, positive = false } = {}
) {
  if (!hasValue(value)) {
    return required ? `${label} is required.` : "";
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return `${label} must be a valid number.`;
  }
  if (integer && !Number.isInteger(num)) {
    return `${label} must be a whole number.`;
  }
  if (positive && num <= 0) {
    return `${label} must be greater than 0.`;
  }
  if (min !== null && num < min) {
    return `${label} must be at least ${min}.`;
  }
  if (max !== null && num > max) {
    return `${label} cannot exceed ${max}.`;
  }
  return "";
}

export function validateEmail(value, label = "Email", { required = false } = {}) {
  const trimmed = toTrimmed(value);
  if (!trimmed) {
    return required ? `${label} is required.` : "";
  }
  if (trimmed.length > 150) {
    return `${label} cannot exceed 150 characters.`;
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return `Enter a valid ${label.toLowerCase()} address.`;
  }
  return "";
}

export function validatePhone(value, label = "Phone number", { required = false } = {}) {
  const trimmed = toTrimmed(value);
  if (!trimmed) {
    return required ? `${label} is required.` : "";
  }
  const digits = trimmed.replace(/\D/g, "");
  if (!PHONE_ALLOWED_REGEX.test(trimmed) || digits.length < 7 || digits.length > 15) {
    return `${label} must contain 7 to 15 digits.`;
  }
  return "";
}

export function validatePostalCode(value, label = "Postal code") {
  const trimmed = toTrimmed(value);
  if (!trimmed) return "";
  if (!POSTAL_REGEX.test(trimmed)) {
    return `${label} must be 3 to 16 letters/digits.`;
  }
  return "";
}

export function validateDateValue(value, label, { required = false } = {}) {
  const trimmed = toTrimmed(value);
  if (!trimmed) {
    return required ? `${label} is required.` : "";
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return `${label} must be a valid date.`;
  }
  return "";
}

export function validateDateOrder(startVal, endVal, startLabel, endLabel) {
  if (!hasValue(startVal) || !hasValue(endVal)) return "";
  const start = new Date(startVal);
  const end = new Date(endVal);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "";
  if (end.getTime() < start.getTime()) {
    return `${endLabel} cannot be earlier than ${startLabel}.`;
  }
  return "";
}

/**
 * Validates paired latitude (-90..90) and longitude (-180..180) coordinates.
 * When optional, providing one without the other is flagged so geofences never save half a coordinate.
 */
export function validateLatLngPair(latVal, lngVal, { required = false } = {}) {
  const errors = {};
  const hasLat = hasValue(latVal);
  const hasLng = hasValue(lngVal);

  if (required || hasLat || hasLng) {
    if (!hasLat) {
      errors.latitude = hasLng ? "Latitude is required when Longitude is entered." : "Latitude is required.";
    } else {
      const latErr = validateNumberRange(latVal, "Latitude", { required: true, min: -90, max: 90 });
      if (latErr) errors.latitude = latErr;
    }

    if (!hasLng) {
      errors.longitude = hasLat ? "Longitude is required when Latitude is entered." : "Longitude is required.";
    } else {
      const lngErr = validateNumberRange(lngVal, "Longitude", { required: true, min: -180, max: 180 });
      if (lngErr) errors.longitude = lngErr;
    }
  }
  return errors;
}

export function validateUploadFile(file, { required = false } = {}) {
  if (!file) {
    return required ? "Attachment file is required." : "";
  }
  const fileName = String(file.name || "");
  const dotIdx = fileName.lastIndexOf(".");
  const ext = dotIdx >= 0 ? fileName.slice(dotIdx).toLowerCase() : "";
  if (!ALLOWED_DOCUMENT_EXTENSIONS.includes(ext)) {
    return `Unsupported file type '${ext || "unknown"}'. Allowed: PDF, JPG, PNG, WEBP.`;
  }
  if (typeof file.size === "number" && file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return "File size cannot exceed 10 MB.";
  }
  return "";
}

// =========================================================
// MODULE 1: LOGISTICS SETTINGS
// =========================================================

export function validateLogisticsSettingsForm(form = {}) {
  const errors = {};

  const licenseDaysErr = validateNumberRange(form.licenseExpiryAlertDays, "License Expiry Alert Days", {
    required: true,
    min: 1,
    max: 365,
    integer: true,
  });
  if (licenseDaysErr) errors.licenseExpiryAlertDays = licenseDaysErr;

  const docDaysErr = validateNumberRange(form.documentExpiryAlertDays, "Document Expiry Alert Days", {
    required: true,
    min: 1,
    max: 365,
    integer: true,
  });
  if (docDaysErr) errors.documentExpiryAlertDays = docDaysErr;

  const maintDaysErr = validateNumberRange(form.maintenanceAlertDays, "Maintenance Alert Days", {
    required: true,
    min: 1,
    max: 365,
    integer: true,
  });
  if (maintDaysErr) errors.maintenanceAlertDays = maintDaysErr;

  const geofenceErr = validateNumberRange(form.defaultGeofenceRadiusMeters, "Default Geofence Radius (m)", {
    required: true,
    min: 10,
    max: 100000,
    integer: true,
  });
  if (geofenceErr) errors.defaultGeofenceRadiusMeters = geofenceErr;

  const currency = toTrimmed(form.defaultCurrency).toUpperCase();
  if (!currency) {
    errors.defaultCurrency = "Default Currency is required.";
  } else if (!CURRENCY_REGEX.test(currency)) {
    errors.defaultCurrency = "Default Currency must be a 3-letter ISO code (e.g., INR, USD).";
  }

  if (!VALID_DISTANCE_UNITS.includes(toTrimmed(form.defaultDistanceUnit).toUpperCase())) {
    errors.defaultDistanceUnit = "Select a valid Distance Unit (KM or MI).";
  }
  if (!VALID_WEIGHT_UNITS.includes(toTrimmed(form.defaultWeightUnit).toUpperCase())) {
    errors.defaultWeightUnit = "Select a valid Weight Unit (KG or TON).";
  }
  if (!VALID_VOLUME_UNITS.includes(toTrimmed(form.defaultVolumeUnit).toUpperCase())) {
    errors.defaultVolumeUnit = "Select a valid Volume Unit (CBM or CFT).";
  }

  return buildResult(errors);
}

export function validateNumberSequenceForm(form = {}) {
  const errors = {};

  const keyErr = validateCode(form.sequenceKey, "Sequence Key", { required: true, maxLength: 32 });
  if (keyErr) errors.sequenceKey = keyErr;

  const prefixErr = validateText(form.prefix, "Prefix", { required: true, maxLength: 32 });
  if (prefixErr) errors.prefix = prefixErr;

  if (!VALID_DATE_FORMATS.includes(toTrimmed(form.dateFormat).toUpperCase())) {
    errors.dateFormat = "Select a valid Date Format.";
  }

  if (!VALID_RESET_PERIODS.includes(toTrimmed(form.resetPeriod).toUpperCase())) {
    errors.resetPeriod = "Select a valid Reset Period.";
  }

  const paddingErr = validateNumberRange(form.paddingLength, "Padding Length", {
    required: true,
    min: 1,
    max: 12,
    integer: true,
  });
  if (paddingErr) errors.paddingLength = paddingErr;

  const currentErr = validateNumberRange(form.currentNumber, "Current Number", {
    required: true,
    min: 0,
    max: 999999999,
    integer: true,
  });
  if (currentErr) errors.currentNumber = currentErr;

  return buildResult(errors);
}

// =========================================================
// MODULE 2: LOGISTICS MASTERS
// =========================================================

export function validateVehicleTypeForm(form = {}) {
  const errors = {};

  const codeErr = validateCode(form.typeCode, "Type Code", { required: true, maxLength: 64 });
  if (codeErr) errors.typeCode = codeErr;

  const nameErr = validateText(form.name, "Vehicle Type Name", { required: true, maxLength: 150 });
  if (nameErr) errors.name = nameErr;

  const capKgErr = validateNumberRange(form.capacityKg, "Capacity (KG)", {
    required: true,
    positive: true,
    max: 500000,
  });
  if (capKgErr) errors.capacityKg = capKgErr;

  const volErr = validateNumberRange(form.capacityVolumeCbm, "Volume (CBM)", {
    min: 0,
    max: 100000,
  });
  if (volErr) errors.capacityVolumeCbm = volErr;

  const axleErr = validateNumberRange(form.axleCount, "Axle Count", {
    min: 1,
    max: 32,
    integer: true,
  });
  if (axleErr) errors.axleCount = axleErr;

  const licClassErr = validateText(form.requiresSpecialLicenseClass, "Required License Class", { maxLength: 64 });
  if (licClassErr) errors.requiresSpecialLicenseClass = licClassErr;

  return buildResult(errors);
}

export function validateMaterialCategoryForm(form = {}) {
  const errors = {};

  const codeErr = validateCode(form.categoryCode, "Category Code", { required: true, maxLength: 64 });
  if (codeErr) errors.categoryCode = codeErr;

  const nameErr = validateText(form.name, "Material Category Name", { required: true, maxLength: 150 });
  if (nameErr) errors.name = nameErr;

  const unit = toTrimmed(form.defaultWeightUnit).toUpperCase();
  if (!["KG", "TON", "MT", "LTR"].includes(unit)) {
    errors.defaultWeightUnit = "Select a valid Weight Unit (KG, TON, MT, LTR).";
  }

  return buildResult(errors);
}

export function validateCustomerForm(form = {}) {
  const errors = {};

  const codeErr = validateCode(form.customerCode, "Customer Code", { required: false, maxLength: 64 });
  if (codeErr) errors.customerCode = codeErr;

  const nameErr = validateText(form.customerName, "Customer Name", { required: true, maxLength: 200 });
  if (nameErr) errors.customerName = nameErr;

  if (!VALID_CUSTOMER_TYPES.includes(toTrimmed(form.customerType).toUpperCase())) {
    errors.customerType = "Select a valid Customer Type.";
  }

  const phoneErr = validatePhone(form.phone, "Phone", { required: false });
  if (phoneErr) errors.phone = phoneErr;

  const emailErr = validateEmail(form.email, "Email", { required: false });
  if (emailErr) errors.email = emailErr;

  const taxTrimmed = toTrimmed(form.taxNumber);
  if (taxTrimmed && !TAX_NUMBER_REGEX.test(taxTrimmed)) {
    errors.taxNumber = "Tax / GST number must be 5 to 30 alphanumeric characters.";
  }

  const creditErr = validateNumberRange(form.creditLimit, "Credit Limit", {
    min: 0,
    max: 1000000000,
  });
  if (creditErr) errors.creditLimit = creditErr;

  const termsErr = validateNumberRange(form.paymentTermsDays, "Payment Terms (Days)", {
    required: true,
    min: 0,
    max: 3650,
    integer: true,
  });
  if (termsErr) errors.paymentTermsDays = termsErr;

  return buildResult(errors);
}

export function validateCustomerAddressForm(form = {}) {
  const errors = {};

  const labelErr = validateText(form.addressLabel, "Address Label", { required: true, maxLength: 100 });
  if (labelErr) errors.addressLabel = labelErr;

  const line1Err = validateText(form.addressLine1, "Address Line 1", { required: true, maxLength: 250 });
  if (line1Err) errors.addressLine1 = line1Err;

  const cityErr = validateText(form.city, "City", { required: true, maxLength: 100 });
  if (cityErr) errors.city = cityErr;

  const postalErr = validatePostalCode(form.postalCode, "Postal Code");
  if (postalErr) errors.postalCode = postalErr;

  const phoneErr = validatePhone(form.contactPhone, "Contact Phone");
  if (phoneErr) errors.contactPhone = phoneErr;

  Object.assign(errors, validateLatLngPair(form.latitude, form.longitude, { required: false }));

  return buildResult(errors);
}

export function validateLocationForm(form = {}) {
  const errors = {};

  const codeErr = validateCode(form.locationCode, "Location Code", { required: false, maxLength: 64 });
  if (codeErr) errors.locationCode = codeErr;

  const nameErr = validateText(form.locationName, "Location Name", { required: true, maxLength: 200 });
  if (nameErr) errors.locationName = nameErr;

  if (!VALID_LOCATION_TYPES.includes(toTrimmed(form.locationType).toUpperCase())) {
    errors.locationType = "Select a valid Location Type.";
  }

  const radiusErr = validateNumberRange(form.geofenceRadiusMeters, "Geofence Radius (m)", {
    required: true,
    min: 10,
    max: 100000,
    integer: true,
  });
  if (radiusErr) errors.geofenceRadiusMeters = radiusErr;

  const phoneErr = validatePhone(form.contactPhone, "Contact Phone");
  if (phoneErr) errors.contactPhone = phoneErr;

  const postalErr = validatePostalCode(form.postalCode, "Postal Code");
  if (postalErr) errors.postalCode = postalErr;

  Object.assign(errors, validateLatLngPair(form.latitude, form.longitude, { required: false }));

  return buildResult(errors);
}

export function validateGeofenceProbeForm(form = {}) {
  const errors = {};
  if (!hasValue(form.locationId)) {
    errors.locationId = "Select a location to test.";
  }
  Object.assign(errors, validateLatLngPair(form.latitude, form.longitude, { required: true }));
  return buildResult(errors);
}

export function validateRouteForm(form = {}) {
  const errors = {};

  const codeErr = validateCode(form.routeCode, "Route Code", { required: false, maxLength: 64 });
  if (codeErr) errors.routeCode = codeErr;

  const nameErr = validateText(form.routeName, "Route Name", { required: true, maxLength: 200 });
  if (nameErr) errors.routeName = nameErr;

  if (!hasValue(form.originLocationId)) {
    errors.originLocationId = "Origin Location is required.";
  }
  if (!hasValue(form.destinationLocationId)) {
    errors.destinationLocationId = "Destination Location is required.";
  } else if (
    hasValue(form.originLocationId) &&
    Number(form.originLocationId) === Number(form.destinationLocationId)
  ) {
    errors.destinationLocationId = "Origin and Destination locations must be different.";
  }

  const stops = Array.isArray(form.stops) ? form.stops : [];
  if (stops.length === 0) {
    const distErr = validateNumberRange(form.totalDistanceKm, "Total Distance (km)", {
      required: true,
      positive: true,
      max: 100000,
    });
    if (distErr) errors.totalDistanceKm = distErr;

    const durErr = validateNumberRange(form.estimatedDurationMinutes, "Estimated Duration (mins)", {
      required: true,
      min: 0,
      max: 1000000,
      integer: true,
    });
    if (durErr) errors.estimatedDurationMinutes = durErr;
  } else {
    const seenOrders = new Set();
    for (let i = 0; i < stops.length; i += 1) {
      const stop = stops[i] || {};
      const rowNum = i + 1;
      if (!hasValue(stop.locationId)) {
        errors.stops = `Stop #${rowNum}: Select a valid stop location.`;
        break;
      }
      const orderErr = validateNumberRange(stop.stopOrder, `Stop #${rowNum} Order`, {
        required: true,
        min: 1,
        max: 999,
        integer: true,
      });
      if (orderErr) {
        errors.stops = orderErr;
        break;
      }
      const orderNum = Number(stop.stopOrder);
      if (seenOrders.has(orderNum)) {
        errors.stops = `Duplicate Stop Order '${orderNum}' is not allowed.`;
        break;
      }
      seenOrders.add(orderNum);

      const segDistErr = validateNumberRange(stop.distanceFromPreviousKm, `Stop #${rowNum} Distance (km)`, {
        required: true,
        min: 0,
        max: 100000,
      });
      if (segDistErr) {
        errors.stops = segDistErr;
        break;
      }
      const transitErr = validateNumberRange(stop.estimatedMinutesFromPrevious, `Stop #${rowNum} Transit (mins)`, {
        required: true,
        min: 0,
        max: 100000,
        integer: true,
      });
      if (transitErr) {
        errors.stops = transitErr;
        break;
      }
      const dwellErr = validateNumberRange(stop.dwellMinutes ?? 0, `Stop #${rowNum} Dwell (mins)`, {
        min: 0,
        max: 100000,
        integer: true,
      });
      if (dwellErr) {
        errors.stops = dwellErr;
        break;
      }
    }
  }

  return buildResult(errors);
}

export function validateRateCardForm(form = {}) {
  const errors = {};

  const codeErr = validateCode(form.rateCardCode, "Rate Card Code", { required: false, maxLength: 64 });
  if (codeErr) errors.rateCardCode = codeErr;

  const nameErr = validateText(form.rateCardName, "Rate Card Name", { required: true, maxLength: 200 });
  if (nameErr) errors.rateCardName = nameErr;

  const model = toTrimmed(form.pricingModel).toUpperCase();
  if (!VALID_PRICING_MODELS.includes(model)) {
    errors.pricingModel = "Select a valid Pricing Model.";
  }

  const baseErr = validateNumberRange(form.baseRate, "Base Rate", {
    required: true,
    min: 0,
    max: 100000000,
  });
  if (baseErr) errors.baseRate = baseErr;

  const minErr = validateNumberRange(form.minimumCharge, "Minimum Charge", {
    required: true,
    min: 0,
    max: 100000000,
  });
  if (minErr) errors.minimumCharge = minErr;

  const currency = toTrimmed(form.currency).toUpperCase();
  if (!currency) {
    errors.currency = "Currency is required.";
  } else if (!CURRENCY_REGEX.test(currency)) {
    errors.currency = "Currency must be a 3-letter ISO code (e.g., INR, USD).";
  }

  const fromErr = validateDateValue(form.effectiveFrom, "Effective From", { required: true });
  if (fromErr) errors.effectiveFrom = fromErr;

  if (hasValue(form.effectiveTo)) {
    const toErr = validateDateValue(form.effectiveTo, "Effective To", { required: false });
    if (toErr) {
      errors.effectiveTo = toErr;
    } else {
      const orderErr = validateDateOrder(form.effectiveFrom, form.effectiveTo, "Effective From", "Effective To");
      if (orderErr) errors.effectiveTo = orderErr;
    }
  }

  const priorityErr = validateNumberRange(form.priority, "Priority", {
    required: true,
    min: 1,
    max: 1000,
    integer: true,
  });
  if (priorityErr) errors.priority = priorityErr;

  const slabs = Array.isArray(form.slabs) ? form.slabs : [];
  if (model.startsWith("SLAB_") && slabs.length === 0) {
    errors.slabs = `Add at least one rate slab for pricing model ${model}.`;
  } else if (slabs.length > 0) {
    const parsedSlabs = [];
    for (let i = 0; i < slabs.length; i += 1) {
      const s = slabs[i] || {};
      const rowNum = i + 1;
      const fErr = validateNumberRange(s.fromValue, `Slab #${rowNum} From`, { required: true, min: 0, max: 10000000 });
      if (fErr) {
        errors.slabs = fErr;
        break;
      }
      const tErr = validateNumberRange(s.toValue, `Slab #${rowNum} To`, { required: true, min: 0, max: 10000000 });
      if (tErr) {
        errors.slabs = tErr;
        break;
      }
      const rErr = validateNumberRange(s.ratePerUnit, `Slab #${rowNum} Rate/Unit`, {
        required: true,
        min: 0,
        max: 100000000,
      });
      if (rErr) {
        errors.slabs = rErr;
        break;
      }
      const fcErr = validateNumberRange(s.fixedCharge ?? 0, `Slab #${rowNum} Fixed Charge`, {
        min: 0,
        max: 100000000,
      });
      if (fcErr) {
        errors.slabs = fcErr;
        break;
      }
      const fromVal = Number(s.fromValue);
      const toVal = Number(s.toValue);
      if (fromVal > toVal) {
        errors.slabs = `Rate slab #${rowNum}: From value cannot exceed To value.`;
        break;
      }
      parsedSlabs.push({ fromValue: fromVal, toValue: toVal });
    }

    if (!errors.slabs && parsedSlabs.length > 1) {
      parsedSlabs.sort((a, b) => a.fromValue - b.fromValue);
      for (let i = 1; i < parsedSlabs.length; i += 1) {
        if (parsedSlabs[i].fromValue <= parsedSlabs[i - 1].toValue) {
          errors.slabs = "Rate slab ranges must not overlap.";
          break;
        }
      }
    }
  }

  return buildResult(errors);
}

export function validateTaxChargeForm(form = {}) {
  const errors = {};

  const codeErr = validateCode(form.code, "Tax / Charge Code", { required: true, maxLength: 64 });
  if (codeErr) errors.code = codeErr;

  const nameErr = validateText(form.name, "Tax / Charge Name", { required: true, maxLength: 150 });
  if (nameErr) errors.name = nameErr;

  const mode = toTrimmed(form.calculationMode).toUpperCase();
  if (!VALID_CALCULATION_MODES.includes(mode)) {
    errors.calculationMode = "Select a valid Calculation Mode.";
  }

  const rateErr = validateNumberRange(form.rateValue, "Rate Value", {
    required: true,
    min: 0,
    max: mode === "PERCENTAGE" ? 100 : 100000000,
  });
  if (rateErr) errors.rateValue = rateErr;

  return buildResult(errors);
}

export function validateQuoteRequest(form = {}) {
  const errors = {};

  const distErr = validateNumberRange(form.distanceKm, "Distance (km)", {
    required: true,
    min: 0,
    max: 100000,
  });
  if (distErr) errors.distanceKm = distErr;

  const weightErr = validateNumberRange(form.weightKg, "Weight (kg)", {
    required: true,
    min: 0,
    max: 1000000,
  });
  if (weightErr) errors.weightKg = weightErr;

  if (form.recordOverrideAudit) {
    const ovrAmtErr = validateNumberRange(form.manualOverrideAmount, "Manual Override Amount", {
      required: true,
      min: 0,
      max: 100000000,
    });
    if (ovrAmtErr) errors.manualOverrideAmount = ovrAmtErr;

    const reasonErr = validateText(form.overrideReason, "Override Reason", {
      required: true,
      minLength: 3,
      maxLength: 500,
    });
    if (reasonErr) errors.overrideReason = reasonErr;
  } else if (hasValue(form.manualOverrideAmount)) {
    const ovrAmtErr = validateNumberRange(form.manualOverrideAmount, "Manual Override Amount", {
      min: 0,
      max: 100000000,
    });
    if (ovrAmtErr) errors.manualOverrideAmount = ovrAmtErr;
  }

  return buildResult(errors);
}

// =========================================================
// MODULE 3: FLEET MANAGEMENT
// =========================================================

export function validateVehicleForm(form = {}) {
  const errors = {};

  const regTrimmed = toTrimmed(form.registrationNumber);
  if (!regTrimmed) {
    errors.registrationNumber = "Registration Number is required.";
  } else if (!REGISTRATION_NUMBER_REGEX.test(regTrimmed) || regTrimmed.replace(/[^A-Za-z0-9]/g, "").length < 4) {
    errors.registrationNumber = "Enter a valid Registration Number (4 to 24 characters).";
  }

  const codeErr = validateCode(form.vehicleCode, "Vehicle Code", { required: false, maxLength: 64 });
  if (codeErr) errors.vehicleCode = codeErr;

  const maxModelYear = new Date().getFullYear() + 1;
  const yearErr = validateNumberRange(form.modelYear, "Model Year", {
    min: 1950,
    max: maxModelYear,
    integer: true,
  });
  if (yearErr) errors.modelYear = yearErr;

  const odoErr = validateNumberRange(form.odometerKm, "Odometer (km)", {
    required: true,
    min: 0,
    max: 10000000,
  });
  if (odoErr) errors.odometerKm = odoErr;

  const vinTrimmed = toTrimmed(form.vinChassisNumber);
  if (vinTrimmed && !VIN_REGEX.test(vinTrimmed)) {
    errors.vinChassisNumber = "VIN / Chassis Number must be 6 to 32 alphanumeric characters.";
  }

  return buildResult(errors);
}

export function validateVehicleDocumentForm(form = {}) {
  const errors = {};

  if (!hasValue(form.documentType)) {
    errors.documentType = "Document Type is required.";
  }

  const docNumErr = validateText(form.documentNumber, "Document Number", { maxLength: 100 });
  if (docNumErr) errors.documentNumber = docNumErr;

  if (hasValue(form.issueDate)) {
    const issErr = validateDateValue(form.issueDate, "Issue Date");
    if (issErr) errors.issueDate = issErr;
  }

  if (hasValue(form.expiryDate)) {
    const expErr = validateDateValue(form.expiryDate, "Expiry Date");
    if (expErr) {
      errors.expiryDate = expErr;
    } else {
      const orderErr = validateDateOrder(form.issueDate, form.expiryDate, "Issue Date", "Expiry Date");
      if (orderErr) errors.expiryDate = orderErr;
    }
  }

  const fileErr = validateUploadFile(form.file, { required: false });
  if (fileErr) errors.file = fileErr;

  return buildResult(errors);
}

export function validateMaintenanceForm(form = {}) {
  const errors = {};

  if (!hasValue(form.maintenanceType)) {
    errors.maintenanceType = "Maintenance Type is required.";
  }

  const descErr = validateText(form.description, "Description", {
    required: true,
    minLength: 3,
    maxLength: 1000,
  });
  if (descErr) errors.description = descErr;

  const nextOdoErr = validateNumberRange(form.nextServiceDueOdometerKm, "Next Service Odometer (km)", {
    min: 0,
    max: 10000000,
  });
  if (nextOdoErr) errors.nextServiceDueOdometerKm = nextOdoErr;

  const estCostErr = validateNumberRange(form.estimatedCost, "Estimated Cost", {
    min: 0,
    max: 100000000,
  });
  if (estCostErr) errors.estimatedCost = estCostErr;

  return buildResult(errors);
}

export function validateFuelLogForm(form = {}, currentVehicleOdometerKm = 0) {
  const errors = {};

  const odoErr = validateNumberRange(form.odometerKm, "Odometer Reading (km)", {
    required: true,
    positive: true,
    max: 10000000,
  });
  if (odoErr) {
    errors.odometerKm = odoErr;
  } else if (
    currentVehicleOdometerKm > 0 &&
    Number(form.odometerKm) < Number(currentVehicleOdometerKm)
  ) {
    errors.odometerKm = `Odometer reading cannot be less than vehicle current odometer (${currentVehicleOdometerKm} km).`;
  }

  const qtyErr = validateNumberRange(form.quantityLiters, "Quantity (Liters)", {
    required: true,
    positive: true,
    max: 10000,
  });
  if (qtyErr) errors.quantityLiters = qtyErr;

  const priceErr = validateNumberRange(form.pricePerLiter, "Price per Liter", {
    required: true,
    min: 0,
    max: 10000,
  });
  if (priceErr) errors.pricePerLiter = priceErr;

  return buildResult(errors);
}

// =========================================================
// MODULE 4: DRIVER MANAGEMENT
// =========================================================

export function validateDriverOnboardForm(form = {}) {
  const errors = {};

  if (!hasValue(form.employeeId)) {
    errors.employeeId = "Select an EMS employee to onboard.";
  }

  const codeErr = validateCode(form.driverCode, "Driver Code", { required: false, maxLength: 64 });
  if (codeErr) errors.driverCode = codeErr;

  const bg = toTrimmed(form.bloodGroup);
  if (bg && !BLOOD_GROUP_REGEX.test(bg)) {
    errors.bloodGroup = "Enter a valid blood group (e.g., O+, A-, AB+).";
  }

  const phoneErr = validatePhone(form.emergencyContactPhone, "Emergency Phone");
  if (phoneErr) errors.emergencyContactPhone = phoneErr;

  const expErr = validateNumberRange(form.experienceYears, "Experience (Years)", {
    required: true,
    min: 0,
    max: 70,
    integer: true,
  });
  if (expErr) errors.experienceYears = expErr;

  return buildResult(errors);
}

export function validateDriverLicenceForm(form = {}) {
  const errors = {};

  const numErr = validateText(form.licenceNumber, "Licence Number", {
    required: true,
    minLength: 4,
    maxLength: 64,
  });
  if (numErr) errors.licenceNumber = numErr;

  if (!hasValue(form.licenceClass)) {
    errors.licenceClass = "Licence Class is required.";
  }

  if (hasValue(form.issueDate)) {
    const issErr = validateDateValue(form.issueDate, "Issue Date");
    if (issErr) errors.issueDate = issErr;
  }

  const expErr = validateDateValue(form.expiryDate, "Expiry Date", { required: true });
  if (expErr) {
    errors.expiryDate = expErr;
  } else {
    const orderErr = validateDateOrder(form.issueDate, form.expiryDate, "Issue Date", "Expiry Date");
    if (orderErr) errors.expiryDate = orderErr;
  }

  if (hasValue(form.hazmatEndorsementExpiry)) {
    const hazErr = validateDateValue(form.hazmatEndorsementExpiry, "Hazmat Endorsement Expiry");
    if (hazErr) {
      errors.hazmatEndorsementExpiry = hazErr;
    } else if (hasValue(form.issueDate)) {
      const orderErr = validateDateOrder(form.issueDate, form.hazmatEndorsementExpiry, "Issue Date", "Hazmat Endorsement Expiry");
      if (orderErr) errors.hazmatEndorsementExpiry = orderErr;
    }
  }

  const fileErr = validateUploadFile(form.file, { required: false });
  if (fileErr) errors.file = fileErr;

  return buildResult(errors);
}

export function validateDriverAssignmentForm(form = {}) {
  const errors = {};

  if (!hasValue(form.vehicleId)) {
    errors.vehicleId = "Select a vehicle to assign.";
  }
  const dateErr = validateDateValue(form.assignedFrom, "Assigned From", { required: true });
  if (dateErr) errors.assignedFrom = dateErr;

  return buildResult(errors);
}

export function validateDriverDutyForm(form = {}) {
  const errors = {};

  if (!VALID_SHIFT_TYPES.includes(toTrimmed(form.shiftType).toUpperCase())) {
    errors.shiftType = "Select a valid Shift Type.";
  }
  return buildResult(errors);
}

// =========================================================
// MODULE 5: COMPLIANCE & SAFETY
// =========================================================

export function validateInspectionTemplateForm(form = {}) {
  const errors = {};

  const codeErr = validateCode(form.templateCode, "Template Code", { required: true, maxLength: 64 });
  if (codeErr) errors.templateCode = codeErr;

  const nameErr = validateText(form.templateName, "Template Name", { required: true, maxLength: 150 });
  if (nameErr) errors.templateName = nameErr;

  if (!VALID_INSPECTION_TYPES.includes(toTrimmed(form.inspectionType).toUpperCase())) {
    errors.inspectionType = "Select a valid Inspection Type.";
  }

  const items = Array.isArray(form.items) ? form.items : [];
  if (items.length === 0) {
    errors.items = "Add at least one checklist item to the template.";
  } else {
    for (let i = 0; i < items.length; i += 1) {
      if (!hasValue(items[i]?.label)) {
        errors.items = `Checklist item #${i + 1} label is required.`;
        break;
      }
    }
  }

  return buildResult(errors);
}

export function validateVehicleInspectionForm(form = {}) {
  const errors = {};

  if (!hasValue(form.vehicleId)) {
    errors.vehicleId = "Select a vehicle for inspection.";
  }

  const overall = toTrimmed(form.overallStatus).toUpperCase();
  if (!VALID_INSPECTION_RESULTS.includes(overall)) {
    errors.overallStatus = "Select a valid Overall Result (PASSED, FAILED, or CONDITIONAL).";
  }

  const odoErr = validateNumberRange(form.odometerKm, "Odometer (km)", {
    min: 0,
    max: 10000000,
  });
  if (odoErr) errors.odometerKm = odoErr;

  const results = Array.isArray(form.results) ? form.results : [];
  const resultsMap =
    form.checklistResults && typeof form.checklistResults === "object" && !Array.isArray(form.checklistResults)
      ? Object.values(form.checklistResults)
      : [];
  const hasFailedMapItem = resultsMap.some((v) => String(v || "").toUpperCase() === "FAIL");
  const hasFailedItem = results.some((r) => r && r.passed === false) || hasFailedMapItem;
  const failedArrayItems = results.filter((r) => r && r.passed === false);
  const allArrayItemsHaveNotes = failedArrayItems.length > 0 && failedArrayItems.every((r) => hasValue(r.notes));

  if ((overall === "FAILED" || hasFailedItem) && !hasValue(form.notes) && !allArrayItemsHaveNotes) {
    errors.notes = "Provide failure details in Inspection Notes when an inspection or checklist item fails.";
  }

  return buildResult(errors);
}

export function validateIncidentForm(form = {}) {
  const errors = {};

  if (!hasValue(form.incidentType)) {
    errors.incidentType = "Incident Type is required.";
  }
  if (!hasValue(form.severity)) {
    errors.severity = "Severity is required.";
  }
  if (!hasValue(form.vehicleId) && !hasValue(form.driverProfileId) && !hasValue(form.tripReference)) {
    errors.vehicleId = "Associate the incident with a Vehicle, Driver, or Trip Reference.";
  }

  const descErr = validateText(form.description, "Description", {
    required: true,
    minLength: 5,
    maxLength: 2000,
  });
  if (descErr) errors.description = descErr;

  return buildResult(errors);
}

export function validateInsuranceClaimForm(form = {}) {
  const errors = {};

  if (!hasValue(form.vehicleId)) {
    errors.vehicleId = "Select a vehicle for the insurance claim.";
  }

  const policyErr = validateText(form.policyNumber, "Policy Number", { required: true, maxLength: 100 });
  if (policyErr) errors.policyNumber = policyErr;

  const insurerErr = validateText(form.insurerName, "Insurer Name", { required: true, maxLength: 150 });
  if (insurerErr) errors.insurerName = insurerErr;

  const amountErr = validateNumberRange(form.claimAmount, "Claim Amount", {
    required: true,
    positive: true,
    max: 100000000,
  });
  if (amountErr) errors.claimAmount = amountErr;

  return buildResult(errors);
}

export function validateSafetyViolationForm(form = {}) {
  const errors = {};

  if (!hasValue(form.driverProfileId) && !hasValue(form.vehicleId)) {
    errors.driverProfileId = "Select at least a Driver or a Vehicle for the violation.";
  }

  if (!hasValue(form.violationType)) {
    errors.violationType = "Violation Type is required.";
  }
  if (!hasValue(form.severity)) {
    errors.severity = "Severity is required.";
  }

  const penaltyErr = validateNumberRange(form.penaltyAmount, "Penalty Amount", {
    required: true,
    min: 0,
    max: 100000000,
  });
  if (penaltyErr) errors.penaltyAmount = penaltyErr;

  const pointsErr = validateNumberRange(form.demeritPoints, "Demerit Points", {
    required: true,
    min: 0,
    max: 100,
    integer: true,
  });
  if (pointsErr) errors.demeritPoints = pointsErr;

  const descErr = validateText(form.description, "Description", {
    required: true,
    minLength: 5,
    maxLength: 2000,
  });
  if (descErr) errors.description = descErr;

  return buildResult(errors);
}

export function validateEligibilityForm(form = {}) {
  const errors = {};
  if (!hasValue(form.vehicleId) && !hasValue(form.driverProfileId)) {
    errors.vehicleId = "Select a Vehicle and/or a Driver to check dispatch eligibility.";
  }
  return buildResult(errors);
}
