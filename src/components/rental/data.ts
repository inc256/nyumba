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
