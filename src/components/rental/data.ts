export const money = (amount: number) => "UGX " + amount.toLocaleString("en-UG");

export type Property = { id: number; name: string; location: string; buildings: string[] };
export type Room = {
  id: number;
  number: string;
  propertyId: number;
  building: string;
  category: string;
  rent: number;
  status: string;
};
export type Tenant = {
  id: number;
  name: string;
  email: string;
  phone: string;
  identification: string;
  roomId: number;
  rent: number;
  start: string;
  due: string;
  charges: number;
};
export type Payment = {
  id: number;
  tenantId: number;
  amount: number;
  date: string;
  method: string;
  reference: string;
  status: string;
};
export type RoomCategory = { name: string; rate: number };

export const today = new Date().toISOString().slice(0, 10);

export function rentDueDate(startDate: string, from = today) {
  const parseDate = (value: string) => {
    const parts = value.split("-").map(Number);
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    if (
      parts.length !== 3 ||
      ![year, month, day].every(Number.isInteger) ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > new Date(Date.UTC(year, month, 0)).getUTCDate()
    ) {
      throw new Error("A valid tenancy start date and current date are required.");
    }
    return { year, month, day };
  };
  const { year: startYear, month: startMonth, day: startDay } = parseDate(startDate);
  const { year: fromYear, month: fromMonth } = parseDate(from);

  const startMonthIndex = startYear * 12 + startMonth - 1;
  const currentMonthIndex = fromYear * 12 + fromMonth - 1;
  const dueMonthIndex = Math.max(startMonthIndex, currentMonthIndex);

  const dateInMonth = (monthIndex: number) => {
    const year = Math.floor(monthIndex / 12);
    const month = monthIndex % 12;
    const day = Math.min(startDay, new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  return dateInMonth(dueMonthIndex);
}

export function paidFor(id: number, payments: Payment[]) {
  return payments
    .filter((payment) => payment.tenantId === id && payment.status === "Paid")
    .reduce((sum, payment) => sum + payment.amount, 0);
}

export function balanceFor(tenant: Tenant, payments: Payment[]) {
  return Math.max(0, tenant.rent + tenant.charges - paidFor(tenant.id, payments));
}

export function daysFrom(date: string, from = today) {
  return Math.round((Date.parse(date) - Date.parse(from)) / 86400000);
}

export function reminderKind(tenant: Tenant, payments: Payment[], from = today) {
  if (balanceFor(tenant, payments) === 0) return "settled";
  const days = daysFrom(tenant.due, from);
  return days < 0 ? "overdue" : days <= 5 ? "upcoming" : "none";
}
