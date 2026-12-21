import test from "node:test";
import assert from "node:assert/strict";
import {
  validateLogisticsSettingsForm,
  validateNumberSequenceForm,
  validateVehicleTypeForm,
  validateMaterialCategoryForm,
  validateCustomerForm,
  validateCustomerAddressForm,
  validateLocationForm,
  validateGeofenceProbeForm,
  validateRouteForm,
  validateRateCardForm,
  validateTaxChargeForm,
  validateQuoteRequest,
  validateVehicleForm,
  validateVehicleDocumentForm,
  validateMaintenanceForm,
  validateFuelLogForm,
  validateDriverOnboardForm,
  validateDriverLicenceForm,
  validateDriverAssignmentForm,
  validateDriverDutyForm,
  validateInspectionTemplateForm,
  validateVehicleInspectionForm,
  validateIncidentForm,
  validateInsuranceClaimForm,
  validateSafetyViolationForm,
  validateEligibilityForm,
} from "../logisticsValidation.js";

// =========================================================
// 1. LOGISTICS SETTINGS
// =========================================================

test("LogisticsSettings: accepts valid settings and rejects invalid alert days, currency, and geofence", () => {
  const valid = validateLogisticsSettingsForm({
    licenseExpiryAlertDays: 30,
    documentExpiryAlertDays: 30,
    maintenanceAlertDays: 15,
    defaultCurrency: "INR",
    defaultDistanceUnit: "KM",
    defaultWeightUnit: "KG",
    defaultVolumeUnit: "CBM",
    defaultGeofenceRadiusMeters: 250,
  });
  assert.equal(valid.isValid, true);

  const invalid = validateLogisticsSettingsForm({
    licenseExpiryAlertDays: 0,
    documentExpiryAlertDays: 400,
    maintenanceAlertDays: 1.5,
    defaultCurrency: "RUPEE",
    defaultDistanceUnit: "YARDS",
    defaultWeightUnit: "LBS",
    defaultVolumeUnit: "LITERS",
    defaultGeofenceRadiusMeters: 5,
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.licenseExpiryAlertDays);
  assert.ok(invalid.errors.documentExpiryAlertDays);
  assert.ok(invalid.errors.maintenanceAlertDays);
  assert.ok(invalid.errors.defaultCurrency);
  assert.ok(invalid.errors.defaultDistanceUnit);
  assert.ok(invalid.errors.defaultWeightUnit);
  assert.ok(invalid.errors.defaultVolumeUnit);
  assert.ok(invalid.errors.defaultGeofenceRadiusMeters);
});

test("NumberSequence: accepts valid sequence and rejects invalid key, padding, and negative currentNumber", () => {
  const valid = validateNumberSequenceForm({
    sequenceKey: "VEH",
    prefix: "VEH-",
    dateFormat: "YYYYMM",
    resetPeriod: "MONTHLY",
    paddingLength: 4,
    currentNumber: 0,
  });
  assert.equal(valid.isValid, true);

  const invalid = validateNumberSequenceForm({
    sequenceKey: "VEH SEQ!",
    prefix: "",
    dateFormat: "INVALID",
    resetPeriod: "DAILY",
    paddingLength: 15,
    currentNumber: -1,
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.sequenceKey);
  assert.ok(invalid.errors.prefix);
  assert.ok(invalid.errors.dateFormat);
  assert.ok(invalid.errors.resetPeriod);
  assert.ok(invalid.errors.paddingLength);
  assert.ok(invalid.errors.currentNumber);
});

// =========================================================
// 2. LOGISTICS MASTERS
// =========================================================

test("VehicleType: requires valid code, name, positive capacityKg, and bounded axleCount", () => {
  const valid = validateVehicleTypeForm({
    typeCode: "TRUCK_10T",
    name: "10 Ton Open Body",
    capacityKg: 10000,
    capacityVolumeCbm: 32,
    axleCount: 4,
  });
  assert.equal(valid.isValid, true);

  const invalid = validateVehicleTypeForm({
    typeCode: "BAD CODE!",
    name: "",
    capacityKg: 0,
    capacityVolumeCbm: -5,
    axleCount: 40,
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.typeCode);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.capacityKg);
  assert.ok(invalid.errors.capacityVolumeCbm);
  assert.ok(invalid.errors.axleCount);
});

test("MaterialCategory: requires valid code, name, and weight unit", () => {
  assert.equal(
    validateMaterialCategoryForm({
      categoryCode: "HAZ_CHEM",
      name: "Industrial Solvents",
      defaultWeightUnit: "KG",
    }).isValid,
    true
  );

  const invalid = validateMaterialCategoryForm({
    categoryCode: "",
    name: "",
    defaultWeightUnit: "GRAM",
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.categoryCode);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.defaultWeightUnit);
});

test("Customer & CustomerAddress: validates contact formats, credit limits, paired lat/lng", () => {
  assert.equal(
    validateCustomerForm({
      customerCode: "",
      customerName: "Acme Supply Co",
      customerType: "CORPORATE",
      phone: "+91 9876543210",
      email: "ops@acme.com",
      taxNumber: "27AABCU9603R1ZM",
      creditLimit: 500000,
      paymentTermsDays: 30,
    }).isValid,
    true
  );

  const badCustomer = validateCustomerForm({
    customerCode: "BAD SPACE",
    customerName: "",
    customerType: "UNKNOWN",
    phone: "123",
    email: "not-an-email",
    taxNumber: "12",
    creditLimit: -100,
    paymentTermsDays: -1,
  });
  assert.equal(badCustomer.isValid, false);
  assert.ok(badCustomer.errors.customerCode);
  assert.ok(badCustomer.errors.customerName);
  assert.ok(badCustomer.errors.customerType);
  assert.ok(badCustomer.errors.phone);
  assert.ok(badCustomer.errors.email);
  assert.ok(badCustomer.errors.taxNumber);
  assert.ok(badCustomer.errors.creditLimit);
  assert.ok(badCustomer.errors.paymentTermsDays);

  const partialCoordsAddr = validateCustomerAddressForm({
    addressLabel: "Yard 1",
    addressLine1: "Plot 14 MIDC",
    city: "Pune",
    latitude: "18.5204",
    longitude: "",
  });
  assert.equal(partialCoordsAddr.isValid, false);
  assert.ok(partialCoordsAddr.errors.longitude);
});

test("Locations & Geofence Probe: validates geofence bounds and probe coords", () => {
  assert.equal(
    validateLocationForm({
      locationName: "Mumbai Hub",
      locationType: "HUB",
      geofenceRadiusMeters: 250,
      latitude: 19.076,
      longitude: 72.8777,
    }).isValid,
    true
  );

  const badLoc = validateLocationForm({
    locationName: "Mumbai Hub",
    locationType: "HUB",
    geofenceRadiusMeters: 5,
    latitude: 95,
    longitude: -200,
  });
  assert.equal(badLoc.isValid, false);
  assert.ok(badLoc.errors.geofenceRadiusMeters);
  assert.ok(badLoc.errors.latitude);
  assert.ok(badLoc.errors.longitude);

  const badProbe = validateGeofenceProbeForm({ locationId: "", latitude: "91", longitude: "" });
  assert.equal(badProbe.isValid, false);
  assert.ok(badProbe.errors.locationId);
  assert.ok(badProbe.errors.latitude);
  assert.ok(badProbe.errors.longitude);
});

test("Routes: enforces distinct origin/destination, positive distance without stops, unique stop orders", () => {
  assert.equal(
    validateRouteForm({
      routeName: "Pune -> Mumbai Express",
      originLocationId: 1,
      destinationLocationId: 2,
      totalDistanceKm: 150,
      estimatedDurationMinutes: 180,
      stops: [],
    }).isValid,
    true
  );

  const sameLoc = validateRouteForm({
    routeName: "Loop",
    originLocationId: 1,
    destinationLocationId: 1,
    totalDistanceKm: 0,
    estimatedDurationMinutes: 0,
    stops: [],
  });
  assert.equal(sameLoc.isValid, false);
  assert.ok(sameLoc.errors.destinationLocationId);
  assert.ok(sameLoc.errors.totalDistanceKm);

  const dupStops = validateRouteForm({
    routeName: "Linehaul",
    originLocationId: 1,
    destinationLocationId: 3,
    stops: [
      { locationId: 1, stopOrder: 1, distanceFromPreviousKm: 0, estimatedMinutesFromPrevious: 0, dwellMinutes: 10 },
      { locationId: 2, stopOrder: 1, distanceFromPreviousKm: 50, estimatedMinutesFromPrevious: 60, dwellMinutes: 15 },
    ],
  });
  assert.equal(dupStops.isValid, false);
  assert.ok(dupStops.errors.stops);
});

test("RateCard, TaxCharge, QuoteRequest: validates dates, slab overlaps, percentage <= 100, and override reason", () => {
  assert.equal(
    validateRateCardForm({
      rateCardName: "Weight Slab Rate",
      pricingModel: "SLAB_WEIGHT",
      baseRate: 1000,
      minimumCharge: 500,
      currency: "INR",
      effectiveFrom: "2026-01-01",
      effectiveTo: "2026-12-31",
      priority: 10,
      slabs: [
        { fromValue: 0, toValue: 100, ratePerUnit: 12, fixedCharge: 0 },
        { fromValue: 101, toValue: 500, ratePerUnit: 10, fixedCharge: 0 },
      ],
    }).isValid,
    true
  );

  const overlapRate = validateRateCardForm({
    rateCardName: "Bad Overlap",
    pricingModel: "SLAB_WEIGHT",
    baseRate: -1,
    minimumCharge: 0,
    currency: "IN",
    effectiveFrom: "2026-06-01",
    effectiveTo: "2026-05-01",
    priority: 0,
    slabs: [
      { fromValue: 0, toValue: 100, ratePerUnit: 12, fixedCharge: 0 },
      { fromValue: 100, toValue: 200, ratePerUnit: 10, fixedCharge: 0 },
    ],
  });
  assert.equal(overlapRate.isValid, false);
  assert.ok(overlapRate.errors.baseRate);
  assert.ok(overlapRate.errors.currency);
  assert.ok(overlapRate.errors.effectiveTo);
  assert.ok(overlapRate.errors.priority);
  assert.ok(overlapRate.errors.slabs);

  const badTax = validateTaxChargeForm({
    code: "GST18",
    name: "GST",
    calculationMode: "PERCENTAGE",
    rateValue: 120,
  });
  assert.equal(badTax.isValid, false);
  assert.ok(badTax.errors.rateValue);

  const badQuoteAudit = validateQuoteRequest({
    distanceKm: 100,
    weightKg: 500,
    recordOverrideAudit: true,
    manualOverrideAmount: "",
    overrideReason: "",
  });
  assert.equal(badQuoteAudit.isValid, false);
  assert.ok(badQuoteAudit.errors.manualOverrideAmount);
  assert.ok(badQuoteAudit.errors.overrideReason);
});

// =========================================================
// 3. FLEET MANAGEMENT
// =========================================================

test("Fleet Vehicle, Document, Maintenance, FuelLog validations", () => {
  assert.equal(
    validateVehicleForm({
      registrationNumber: "MH-12-AB-1234",
      modelYear: 2024,
      odometerKm: 12500,
    }).isValid,
    true
  );

  const badVehicle = validateVehicleForm({
    registrationNumber: "A1",
    modelYear: 1900,
    odometerKm: -5,
  });
  assert.equal(badVehicle.isValid, false);
  assert.ok(badVehicle.errors.registrationNumber);
  assert.ok(badVehicle.errors.modelYear);
  assert.ok(badVehicle.errors.odometerKm);

  const badDoc = validateVehicleDocumentForm({
    documentType: "RC",
    issueDate: "2026-05-01",
    expiryDate: "2026-04-01",
    file: { name: "virus.exe", size: 1024 },
  });
  assert.equal(badDoc.isValid, false);
  assert.ok(badDoc.errors.expiryDate);
  assert.ok(badDoc.errors.file);

  const badMaint = validateMaintenanceForm({
    maintenanceType: "SCHEDULED",
    description: "No",
    estimatedCost: -10,
  });
  assert.equal(badMaint.isValid, false);
  assert.ok(badMaint.errors.description);
  assert.ok(badMaint.errors.estimatedCost);

  const regressionFuel = validateFuelLogForm(
    { odometerKm: 9000, quantityLiters: 0, pricePerLiter: -1 },
    12000
  );
  assert.equal(regressionFuel.isValid, false);
  assert.ok(regressionFuel.errors.odometerKm);
  assert.ok(regressionFuel.errors.quantityLiters);
  assert.ok(regressionFuel.errors.pricePerLiter);
});

// =========================================================
// 4. DRIVER MANAGEMENT
// =========================================================

test("Driver Onboarding, Licence, Assignment, and Duty validations", () => {
  assert.equal(
    validateDriverOnboardForm({
      employeeId: "EMP001",
      bloodGroup: "O+",
      emergencyContactPhone: "+919876543210",
      experienceYears: 5,
    }).isValid,
    true
  );

  const badDriver = validateDriverOnboardForm({
    employeeId: "",
    bloodGroup: "Z+",
    emergencyContactPhone: "123",
    experienceYears: -2,
  });
  assert.equal(badDriver.isValid, false);
  assert.ok(badDriver.errors.employeeId);
  assert.ok(badDriver.errors.bloodGroup);
  assert.ok(badDriver.errors.emergencyContactPhone);
  assert.ok(badDriver.errors.experienceYears);

  const badLicence = validateDriverLicenceForm({
    licenceNumber: "DL",
    licenceClass: "",
    issueDate: "2026-01-10",
    expiryDate: "2025-12-31",
    hazmatEndorsementExpiry: "2025-12-01",
  });
  assert.equal(badLicence.isValid, false);
  assert.ok(badLicence.errors.licenceNumber);
  assert.ok(badLicence.errors.licenceClass);
  assert.ok(badLicence.errors.expiryDate);
  assert.ok(badLicence.errors.hazmatEndorsementExpiry);

  assert.equal(validateDriverAssignmentForm({ vehicleId: "", assignedFrom: "" }).isValid, false);
  assert.equal(validateDriverDutyForm({ shiftType: "UNKNOWN" }).isValid, false);
});

// =========================================================
// 5. COMPLIANCE & SAFETY
// =========================================================

test("Compliance: Inspection Template, Vehicle Inspection, Incident, Claim, Violation, Eligibility", () => {
  const emptyTemplate = validateInspectionTemplateForm({
    templateCode: "PRE_01",
    templateName: "Pre-Dispatch Check",
    inspectionType: "PRE_DISPATCH",
    items: [],
  });
  assert.equal(emptyTemplate.isValid, false);
  assert.ok(emptyTemplate.errors.items);

  const failedWithoutNotes = validateVehicleInspectionForm({
    vehicleId: 1,
    overallStatus: "FAILED",
    odometerKm: 5000,
    notes: "",
    results: [{ key: "tires", label: "Tire Pressure", passed: false, notes: "" }],
  });
  assert.equal(failedWithoutNotes.isValid, false);
  assert.ok(failedWithoutNotes.errors.notes);

  const failedWithItemNotes = validateVehicleInspectionForm({
    vehicleId: 1,
    overallStatus: "FAILED",
    odometerKm: 5000,
    notes: "",
    results: [{ key: "tires", label: "Tire Pressure", passed: false, notes: "Rear left worn" }],
  });
  assert.equal(failedWithItemNotes.isValid, true);

  const unlinkedIncident = validateIncidentForm({
    incidentType: "BREAKDOWN",
    severity: "HIGH",
    description: "Engine overheated on highway.",
  });
  assert.equal(unlinkedIncident.isValid, false);
  assert.ok(unlinkedIncident.errors.vehicleId);

  const badClaim = validateInsuranceClaimForm({
    vehicleId: 2,
    policyNumber: "",
    insurerName: "",
    claimAmount: 0,
  });
  assert.equal(badClaim.isValid, false);
  assert.ok(badClaim.errors.policyNumber);
  assert.ok(badClaim.errors.insurerName);
  assert.ok(badClaim.errors.claimAmount);

  const badViolation = validateSafetyViolationForm({
    violationType: "OVERSPEEDING",
    severity: "MEDIUM",
    penaltyAmount: -10,
    demeritPoints: 150,
    description: "bad",
  });
  assert.equal(badViolation.isValid, false);
  assert.ok(badViolation.errors.driverProfileId);
  assert.ok(badViolation.errors.penaltyAmount);
  assert.ok(badViolation.errors.demeritPoints);
  assert.ok(badViolation.errors.description);

  assert.equal(validateEligibilityForm({}).isValid, false);
  assert.equal(validateEligibilityForm({ vehicleId: 1 }).isValid, true);
});

// =========================================================
// 6. BOUNDARY & WORKFLOW EDGE CASES ACROSS ALL 5 MODULES
// =========================================================

test("Workflow edge cases: Lat/Lng boundaries, RateCard adjacent overlap, 10MB file cap, Checklist fail map", () => {
  // Valid extreme Lat/Lng boundaries
  assert.equal(
    validateLocationForm({
      locationName: "South Pole Hub",
      locationType: "HUB",
      geofenceRadiusMeters: 10,
      latitude: -90,
      longitude: 180,
    }).isValid,
    true
  );

  // One coordinate without its pair fails
  const oneCoord = validateCustomerAddressForm({
    addressLabel: "Dock 2",
    addressLine1: "Highway 48",
    city: "Surat",
    latitude: "",
    longitude: "72.8311",
  });
  assert.equal(oneCoord.isValid, false);
  assert.ok(oneCoord.errors.latitude);

  // Adjacent inclusive RateCard slabs (0..100 and 100..200) match backend FromValue <= prev.ToValue check
  assert.equal(
    validateRateCardForm({
      rateCardName: "Inclusive Overlap",
      pricingModel: "SLAB_DISTANCE",
      baseRate: 0,
      minimumCharge: 0,
      currency: "INR",
      effectiveFrom: "2026-01-01",
      priority: 1,
      slabs: [
        { fromValue: 0, toValue: 100, ratePerUnit: 5, fixedCharge: 0 },
        { fromValue: 100, toValue: 200, ratePerUnit: 4, fixedCharge: 0 },
      ],
    }).isValid,
    false
  );

  // Missing slabs for SLAB_* model rejected before API call
  assert.equal(
    validateRateCardForm({
      rateCardName: "Empty Slabs",
      pricingModel: "SLAB_WEIGHT",
      baseRate: 100,
      minimumCharge: 0,
      currency: "USD",
      effectiveFrom: "2026-01-01",
      priority: 1,
      slabs: [],
    }).isValid,
    false
  );

  // File size > 10MB rejected for both Vehicle Documents and Driver Licences
  const oversizedDoc = validateVehicleDocumentForm({
    documentType: "INSURANCE",
    file: { name: "policy.pdf", size: 10 * 1024 * 1024 + 1 },
  });
  assert.equal(oversizedDoc.isValid, false);
  assert.ok(oversizedDoc.errors.file);

  const oversizedLicence = validateDriverLicenceForm({
    licenceNumber: "MH12-2026-9999",
    licenceClass: "HMV",
    expiryDate: "2030-12-31",
    file: { name: "scan.png", size: 11 * 1024 * 1024 },
  });
  assert.equal(oversizedLicence.isValid, false);
  assert.ok(oversizedLicence.errors.file);

  // VehicleInspection UI map format { [label]: "PASS" | "FAIL" } requires notes when any item fails
  const mapFailNoNotes = validateVehicleInspectionForm({
    vehicleId: 10,
    overallStatus: "PASSED",
    checklistResults: { "Brakes & Air Pressure": "PASS", "Tyres & Wheel Nuts": "FAIL" },
    notes: "",
  });
  assert.equal(mapFailNoNotes.isValid, false);
  assert.ok(mapFailNoNotes.errors.notes);

  const mapFailWithNotes = validateVehicleInspectionForm({
    vehicleId: 10,
    overallStatus: "FAILED",
    checklistResults: { "Brakes & Air Pressure": "PASS", "Tyres & Wheel Nuts": "FAIL" },
    notes: "Front right tyre tread below threshold",
  });
  assert.equal(mapFailWithNotes.isValid, true);
});
