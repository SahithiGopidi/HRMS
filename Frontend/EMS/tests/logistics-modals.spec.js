import { test, expect } from "@playwright/test";

const MOCK_USER = {
  id: 1,
  userId: 1,
  adminId: 1,
  organizationId: 1,
  role: "SuperAdmin",
  roleName: "SuperAdmin",
  isSuperAdmin: true,
  email: "superadmin@ems.local",
  name: "Super Admin",
};

async function setupLogisticsTestSession(page) {
  const requests = [];

  await page.addInitScript((user) => {
    window.localStorage.setItem("token", "test-jwt-token");
    window.localStorage.setItem("authToken", "test-jwt-token");
    window.localStorage.setItem("loginTime", String(Date.now()));
    window.localStorage.setItem("role", "SuperAdmin");
    window.localStorage.setItem("roleName", "SuperAdmin");
    window.localStorage.setItem("isSuperAdmin", "true");
    window.localStorage.setItem("organizationId", "1");
    window.localStorage.setItem("user", JSON.stringify(user));
  }, MOCK_USER);

  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.toLowerCase();
    const method = route.request().method();

    let postData = null;
    try {
      postData = route.request().postDataJSON();
    } catch {
      postData = null;
    }
    requests.push({ method, path, body: postData });

    if (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          id: 901,
          ...(postData && typeof postData === "object" ? postData : {}),
        }),
      });
      return;
    }

    if (path.includes("tenant-modules")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ organizationCode: "ORG1", logisticsEnabled: true, modules: { LOGISTICS: true } }),
      });
      return;
    }

    if (path.includes("vehicle-types")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { id: 1, typeCode: "LCV", name: "Light Truck", capacityKg: 3500, capacityVolumeCbm: 18, axleCount: 2, fuelType: "DIESEL", isActive: true },
        ]),
      });
      return;
    }

    if (path.includes("material-categories")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{ id: 1, categoryCode: "GEN", name: "General Cargo", defaultWeightUnit: "KG", isActive: true }]),
      });
      return;
    }

    if (path.includes("customers")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { id: 1, customerCode: "CUST-01", customerName: "Acme Corp", customerType: "CORPORATE", paymentTermsDays: 30, creditLimit: 500000, isActive: true, addresses: [{ id: 10, label: "Main Dock", addressLabel: "Main Dock", addressLine1: "Plot 1", city: "Hyderabad" }] },
        ]),
      });
      return;
    }

    if (path.includes("locations")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { id: 1, locationCode: "HYD-HUB", locationName: "Hyderabad Hub", locationType: "HUB", geofenceRadiusMeters: 250, isActive: true },
          { id: 2, locationCode: "BLR-HUB", locationName: "Bengaluru Hub", locationType: "HUB", geofenceRadiusMeters: 250, isActive: true },
        ]),
      });
      return;
    }

    if (path.includes("routes")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { id: 1, routeCode: "HYD-BLR", routeName: "Hyderabad to Bengaluru", originLocationId: 1, destinationLocationId: 2, originName: "Hyderabad Hub", destinationName: "Bengaluru Hub", totalDistanceKm: 575, estimatedDurationMinutes: 600, isActive: true },
        ]),
      });
      return;
    }

    if (path.includes("eligible-employees")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { employeeId: "E101", name: "Ramesh Kumar", roleName: "Driver", isLogisticsDepartment: true },
        ]),
      });
      return;
    }

    if (path.includes("vehicles")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { id: 1, vehicleCode: "VEH-01", registrationNumber: "TS09AB1234", registrationNo: "TS09AB1234", vehicleType: "Light Truck", maxWeightKg: 3500, currentStatus: "AVAILABLE", status: "AVAILABLE", isActive: true },
        ]),
      });
      return;
    }

    if (path.includes("drivers") && !path.includes("duty") && !path.includes("licence")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { id: 1, driverCode: "DRV-01", name: "Ramesh Kumar", licenceNo: "DL-998877", availabilityStatus: "AVAILABLE", status: "AVAILABLE", isActive: true },
        ]),
      });
      return;
    }

    if (path.includes("trips") || path.includes("dispatch")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { id: 1, tripNumber: "TRP-2026-001", bookingNumber: "BK-2026-001", customerName: "Acme Corp", originName: "Hyderabad Hub", destinationName: "Bengaluru Hub", routeName: "HYD-BLR", weightKg: 1200, status: "UNASSIGNED", stops: [{ seq: 1, type: "PICKUP", name: "Hyderabad Hub", eta: "10:00" }] },
        ]),
      });
      return;
    }

    if (path.includes("logistics/settings")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ defaultCurrency: "INR", distanceUnit: "KM", weightUnit: "KG", volumeUnit: "CBM" }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
    });
  });

  return requests;
}

test.describe("EMS Logistics modal form inputs & focus retention", () => {
  test("Add Vehicle Type accepts full words including 'Heavy Truck', dropdowns, and saves", async ({ page }) => {
    const requests = await setupLogisticsTestSession(page);
    await page.goto("/logistics/masters");

    await page.getByRole("button", { name: /Add Vehicle Type/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Body scroll lock while open
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("hidden");

    const inputs = dialog.locator("input.logistics-input");
    const typeCodeInput = inputs.nth(0);
    const typeNameInput = inputs.nth(1);
    const capacityInput = inputs.nth(2);

    await typeCodeInput.click();
    await typeCodeInput.pressSequentially("HEAVY_TRUCK", { delay: 10 });
    await expect(typeCodeInput).toHaveValue("HEAVY_TRUCK");
    await expect(typeCodeInput).toBeFocused();

    await typeNameInput.click();
    await typeNameInput.pressSequentially("Heavy Truck", { delay: 10 });
    await expect(typeNameInput).toHaveValue("Heavy Truck");
    await expect(typeNameInput).toBeFocused();

    await capacityInput.fill("12000");
    await expect(capacityInput).toHaveValue("12000");

    const fuelSelect = dialog.locator("select.logistics-select").first();
    await fuelSelect.selectOption("CNG");
    await expect(fuelSelect).toHaveValue("CNG");

    await dialog.getByRole("button", { name: /^Save$/i }).click();
    await expect(dialog).toBeHidden();

    const postReq = requests.find((r) => r.method === "POST" && r.path.includes("vehicle-types"));
    expect(postReq?.body?.name).toBe("Heavy Truck");
    expect(postReq?.body?.typeCode).toBe("HEAVY_TRUCK");
    expect(postReq?.body?.fuelType).toBe("CNG");
  });

  test("Escape with unsaved edits prompts discard confirmation; Fleet & Drivers modals retain focus", async ({ page }) => {
    await setupLogisticsTestSession(page);

    await page.goto("/logistics/fleet");
    await page.getByRole("button", { name: /Add Vehicle/i }).click();
    const fleetDialog = page.getByRole("dialog");
    const regInput = fleetDialog.locator("input.logistics-input").nth(0);
    await regInput.click();
    await regInput.pressSequentially("TS09XY7777", { delay: 10 });
    await expect(regInput).toHaveValue("TS09XY7777");
    await expect(regInput).toBeFocused();

    await fleetDialog.press("Escape");
    const discardDialog = page.getByRole("alertdialog");
    await expect(discardDialog).toBeVisible();
    await discardDialog.getByRole("button", { name: /Discard Changes/i }).click();
    await expect(fleetDialog).toBeHidden();

    await page.goto("/logistics/drivers");
    await page.getByRole("button", { name: /Onboard Employee Driver/i }).click();
    const driverDialog = page.getByRole("dialog");
    await driverDialog.locator("select.logistics-select").nth(0).selectOption("E101");
    const badgeInput = driverDialog.locator("input.logistics-input").nth(0);
    await badgeInput.click();
    await badgeInput.pressSequentially("DRV-777", { delay: 10 });
    await expect(badgeInput).toHaveValue("DRV-777");
    await expect(badgeInput).toBeFocused();
  });

  test("Booking and Dispatch modals retain focus and reset cleanly", async ({ page }) => {
    await setupLogisticsTestSession(page);

    await page.goto("/logistics/bookings");
    await page.getByRole("button", { name: /New booking/i }).click();
    const bookingDialog = page.getByRole("dialog");
    await bookingDialog.locator('[data-booking-validation="customer"]').selectOption("1");
    await bookingDialog.locator('[data-booking-validation="route"]').selectOption("1");
    const cargoDesc = bookingDialog.locator('[data-booking-validation="item-0-description"]');
    await cargoDesc.click();
    await cargoDesc.pressSequentially("Electronics Pallets", { delay: 10 });
    await expect(cargoDesc).toHaveValue("Electronics Pallets");
    await expect(cargoDesc).toBeFocused();

    await page.goto("/logistics/dispatch");
    await page.getByRole("button", { name: /Assign vehicle and driver/i }).click();
    const assignDialog = page.getByRole("dialog");
    const notesTextarea = assignDialog.locator("textarea.log-textarea").first();
    await notesTextarea.click();
    await notesTextarea.pressSequentially("Seal Check Required", { delay: 10 });
    await expect(notesTextarea).toHaveValue("Seal Check Required");
    await expect(notesTextarea).toBeFocused();

    await assignDialog.getByRole("button", { name: /Cancel/i }).click();
    const discardDialog = page.getByRole("alertdialog");
    await expect(discardDialog).toBeVisible();
    await discardDialog.getByRole("button", { name: /Discard Changes/i }).click();

    await page.getByRole("button", { name: /New Load/i }).click();
    const loadDialog = page.getByRole("dialog");
    const bookingRefInput = loadDialog.locator("input.log-input").nth(0);
    await bookingRefInput.click();
    await bookingRefInput.pressSequentially("BK-2026-0999", { delay: 10 });
    await expect(bookingRefInput).toHaveValue("BK-2026-0999");
    await expect(bookingRefInput).toBeFocused();
  });
});
