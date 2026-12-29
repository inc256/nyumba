import { describe, expect, it } from "vitest";
import {
  canEnterArea,
  canManageLandlordData,
  canReadLandlordData,
  canReadTenantData,
} from "@/lib/access";
import {
  balanceFor,
  daysFrom,
  rentDueDate,
  paidFor,
  reminderKind,
  type Payment,
  type Tenant,
} from "@/components/rental/data";

describe("role access", () => {
  it("only lets the matching role enter its protected area", () => {
    expect(canEnterArea({ role: "tenant", landlord_status: null }, "tenant")).toBe(true);
    expect(canEnterArea({ role: "tenant", landlord_status: null }, "landlord")).toBe(false);
    expect(canEnterArea({ role: "developer", landlord_status: null }, "developer")).toBe(true);
    expect(canEnterArea({ role: "developer", landlord_status: null }, "landlord")).toBe(true);
  });

  it("keeps landlord features closed until a developer approves the account", () => {
    expect(canManageLandlordData("landlord", "pending")).toBe(false);
    expect(canManageLandlordData("landlord", "rejected")).toBe(false);
    expect(canManageLandlordData("landlord", "approved")).toBe(true);
    expect(canManageLandlordData("developer", null)).toBe(true);
  });

  it("limits tenant records to the account linked to that tenancy", () => {
    expect(canReadTenantData("tenant", "user-1", "user-1")).toBe(true);
    expect(canReadTenantData("tenant", "user-2", "user-1")).toBe(false);
    expect(canReadTenantData("tenant", "user-1", null)).toBe(false);
    expect(canReadTenantData("landlord", "user-1", "user-1")).toBe(false);
    expect(canReadLandlordData("landlord", "owner-1", "owner-1", "approved")).toBe(true);
    expect(canReadLandlordData("developer", "owner-1", "owner-1", null)).toBe(true);
    expect(canReadLandlordData("developer", "owner-2", "owner-1", null)).toBe(false);
    expect(canReadLandlordData("landlord", "owner-2", "owner-1", "approved")).toBe(false);
    expect(canReadLandlordData("landlord", "owner-1", "owner-1", "pending")).toBe(false);
  });
});

describe("rental balance calculations", () => {
  const tenant: Tenant = {
    id: 8,
    name: "Test Tenant",
    email: "tenant@example.test",
    phone: "",
    identification: "",
    roomId: 2,
    rent: 250000,
    start: "2026-12-01",
    due: "2026-12-25",
    charges: 15000,
  };
  const payments: Payment[] = [
    {
      id: 1,
      tenantId: 8,
      amount: 100000,
      date: "2026-12-02",
      method: "Cash",
      reference: "A",
      status: "Paid",
    },
    {
      id: 2,
      tenantId: 8,
      amount: 50000,
      date: "2026-12-03",
      method: "Cash",
      reference: "B",
      status: "Pending",
    },
    {
      id: 3,
      tenantId: 9,
      amount: 90000,
      date: "2026-12-04",
      method: "Cash",
      reference: "C",
      status: "Paid",
    },
  ];

  it("counts only paid records for the matching tenant and floors overpayments at zero", () => {
    expect(paidFor(8, payments)).toBe(100000);
    expect(balanceFor(tenant, payments)).toBe(165000);
    expect(
      balanceFor(tenant, [
        ...payments,
        {
          id: 4,
          tenantId: 8,
          amount: 200000,
          date: "2026-12-05",
          method: "Cash",
          reference: "D",
          status: "Paid",
        },
      ]),
    ).toBe(0);
  });

  it("classifies due dates relative to the supplied date", () => {
    expect(daysFrom("2026-12-24", "2026-12-21")).toBe(3);
    expect(reminderKind(tenant, payments, "2026-12-21")).toBe("upcoming");
    expect(reminderKind({ ...tenant, due: "2026-12-18" }, payments, "2026-12-21")).toBe("overdue");
    expect(
      reminderKind(
        tenant,
        [
          ...payments,
          {
            id: 5,
            tenantId: 8,
            amount: 400000,
            date: "2026-12-10",
            method: "Cash",
            reference: "E",
            status: "Paid",
          },
        ],
        "2026-12-21",
      ),
    ).toBe("settled");
  });

  it("calculates the current monthly rent due date from the tenancy start day", () => {
    expect(rentDueDate("2026-12-21", "2026-12-21")).toBe("2026-12-21");
    expect(rentDueDate("2026-12-21", "2026-12-22")).toBe("2026-12-21");
    expect(rentDueDate("2026-12-21", "2027-01-01")).toBe("2027-01-21");
    expect(rentDueDate("2026-01-31", "2026-02-01")).toBe("2026-02-28");
    expect(rentDueDate("2026-01-31", "2026-03-01")).toBe("2026-03-31");
  });
});
