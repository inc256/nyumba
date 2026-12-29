import { getSupabase } from "@/lib/supabase";
import {
  rentDueDate,
  type Payment,
  type Property,
  type Room,
  type RoomCategory,
  type Tenant,
} from "./data";

type PropertyRecord = { id: number; name: string; location: string };
type BuildingRecord = { id: number; property_id: number; name: string };
type RoomRecord = {
  id: number;
  number: string;
  property_id: number;
  building_id: number;
  category: string;
  monthly_rent: number;
  status: string;
  buildings: { name: string }[] | { name: string } | null;
};
type TenantRecord = {
  id: number;
  name: string;
  email: string;
  phone: string;
  identification: string;
  room_id: number;
  monthly_rent: number;
  start_date: string;
};
type ChargeRecord = { tenant_id: number; amount: number };
type PaymentRecord = {
  id: number;
  tenant_id: number;
  amount: number;
  payment_date: string;
  method: string;
  reference: string | null;
  status: string;
};
type CategoryRecord = { name: string; default_rent: number };

function requireSupabase() {
  const client = getSupabase();
  if (!client)
    throw new Error("Supabase is not configured. Add the required VITE_SUPABASE_* values to .env.");
  return client;
}

function throwOnError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function fetchRentalData() {
  const supabase = requireSupabase();
  const [
    propertyResult,
    buildingResult,
    roomResult,
    tenantResult,
    chargeResult,
    paymentResult,
    categoryResult,
  ] = await Promise.all([
    supabase.from("properties").select("id,name,location").order("id"),
    supabase.from("buildings").select("id,property_id,name").order("id"),
    supabase
      .from("rooms")
      .select("id,number,property_id,building_id,category,monthly_rent,status,buildings(name)")
      .order("id"),
    supabase
      .from("tenants")
      .select("id,name,email,phone,identification,room_id,monthly_rent,start_date")
      .eq("status", "active")
      .order("id"),
    supabase.from("charges").select("tenant_id,amount"),
    supabase
      .from("payments")
      .select("id,tenant_id,amount,payment_date,method,reference,status")
      .order("payment_date", { ascending: false }),
    supabase.from("room_categories").select("name,default_rent").order("id"),
  ]);

  for (const result of [
    propertyResult,
    buildingResult,
    roomResult,
    tenantResult,
    chargeResult,
    paymentResult,
    categoryResult,
  ]) {
    throwOnError(result.error);
  }

  const properties = (propertyResult.data as PropertyRecord[]).map((property): Property => ({
    ...property,
    buildings: (buildingResult.data as BuildingRecord[])
      .filter((building) => building.property_id === property.id)
      .map((building) => building.name),
  }));
  const rooms = (roomResult.data as RoomRecord[]).map((room): Room => ({
    id: room.id,
    number: room.number,
    propertyId: room.property_id,
    building:
      (Array.isArray(room.buildings) ? room.buildings[0]?.name : room.buildings?.name) ?? "",
    category: room.category,
    rent: room.monthly_rent,
    status: room.status,
  }));
  const chargeTotals = new Map<number, number>();
  for (const charge of chargeResult.data as ChargeRecord[]) {
    chargeTotals.set(charge.tenant_id, (chargeTotals.get(charge.tenant_id) ?? 0) + charge.amount);
  }
  const tenants = (tenantResult.data as TenantRecord[]).map((tenant): Tenant => ({
    id: tenant.id,
    name: tenant.name,
    email: tenant.email,
    phone: tenant.phone,
    identification: tenant.identification,
    roomId: tenant.room_id,
    rent: tenant.monthly_rent,
    start: tenant.start_date,
    due: rentDueDate(tenant.start_date),
    charges: chargeTotals.get(tenant.id) ?? 0,
  }));
  const payments = (paymentResult.data as PaymentRecord[]).map((payment): Payment => ({
    id: payment.id,
    tenantId: payment.tenant_id,
    amount: payment.amount,
    date: payment.payment_date,
    method: payment.method,
    reference: payment.reference ?? "",
    status: payment.status,
  }));
  const categories = (categoryResult.data as CategoryRecord[]).map((category): RoomCategory => ({
    name: category.name,
    rate: category.default_rent,
  }));

  return { properties, rooms, tenants, payments, categories };
}

function requireData<T>(data: T | null, error: { message: string } | null): T {
  throwOnError(error);
  if (data === null) throw new Error("Supabase did not return the saved record.");
  return data;
}

async function syncBuildings(propertyId: number, before: string[], after: string[]) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from("buildings")
    .select("id,name")
    .eq("property_id", propertyId)
    .order("id");
  throwOnError(error);
  const current = data as { id: number; name: string }[];

  for (let index = 0; index < Math.max(before.length, after.length); index += 1) {
    const oldName = before[index];
    const newName = after[index];
    const record = current.find((building) => building.name === oldName);
    if (record && newName) {
      if (oldName !== newName) {
        const result = await supabase
          .from("buildings")
          .update({ name: newName })
          .eq("id", record.id);
        throwOnError(result.error);
      }
    } else if (record) {
      const result = await supabase.from("buildings").delete().eq("id", record.id);
      throwOnError(result.error);
    } else if (newName) {
      const result = await supabase
        .from("buildings")
        .insert({ property_id: propertyId, name: newName });
      throwOnError(result.error);
    }
  }
}

export async function saveProperties(next: Property[], previous: Property[]) {
  const supabase = requireSupabase();
  for (const property of next) {
    const old = previous.find((item) => item.id === property.id);
    const values = { name: property.name, location: property.location };
    if (old) {
      const result = await supabase.from("properties").update(values).eq("id", property.id);
      throwOnError(result.error);
      await syncBuildings(property.id, old.buildings, property.buildings);
    } else {
      const result = await supabase.from("properties").insert(values).select("id").single();
      const saved = requireData(result.data as { id: number } | null, result.error);
      await syncBuildings(saved.id, [], property.buildings);
    }
  }
}

export async function saveRooms(next: Room[], previous: Room[]) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.from("buildings").select("id,property_id,name");
  throwOnError(error);
  const buildings = data as BuildingRecord[];

  for (const room of next) {
    const building = buildings.find(
      (item) => item.property_id === room.propertyId && item.name === room.building,
    );
    if (!building) throw new Error(`Building "${room.building}" no longer exists.`);
    const values = {
      property_id: room.propertyId,
      building_id: building.id,
      number: room.number,
      category: room.category,
      monthly_rent: room.rent,
      status: room.status,
    };
    const old = previous.find((item) => item.id === room.id);
    const result = old
      ? await supabase.from("rooms").update(values).eq("id", room.id)
      : await supabase.from("rooms").insert(values);
    throwOnError(result.error);
  }
}

export async function saveTenants(next: Tenant[], previous: Tenant[]) {
  const supabase = requireSupabase();
  for (const tenant of next) {
    const old = previous.find((item) => item.id === tenant.id);
    const values = {
      room_id: tenant.roomId,
      name: tenant.name,
      email: tenant.email,
      phone: tenant.phone,
      identification: tenant.identification,
      monthly_rent: tenant.rent,
      start_date: tenant.start,
      due_date: rentDueDate(tenant.start),
    };

    if (old) {
      const result = await supabase
        .from("tenants")
        .update(values)
        .eq("id", tenant.id)
        .select("id")
        .single();
      requireData(result.data as { id: number } | null, result.error);
      if (old.charges !== tenant.charges) {
        const deleteResult = await supabase.from("charges").delete().eq("tenant_id", tenant.id);
        throwOnError(deleteResult.error);
        if (tenant.charges > 0) {
          const insertResult = await supabase.from("charges").insert({
            tenant_id: tenant.id,
            description: "Monthly charges",
            amount: tenant.charges,
            recurring: true,
            effective_date: tenant.start,
          });
          throwOnError(insertResult.error);
        }
      }
    } else {
      const result = await supabase.from("tenants").insert(values).select("id").single();
      const saved = requireData(result.data as { id: number } | null, result.error);
      if (tenant.charges > 0) {
        const chargeResult = await supabase.from("charges").insert({
          tenant_id: saved.id,
          description: "Monthly charges",
          amount: tenant.charges,
          recurring: true,
          effective_date: tenant.start,
        });
        throwOnError(chargeResult.error);
      }
    }
  }
}

export async function savePayments(next: Payment[], previous: Payment[]) {
  const supabase = requireSupabase();
  for (const payment of next) {
    const old = previous.find((item) => item.id === payment.id);
    const values = {
      tenant_id: payment.tenantId,
      amount: payment.amount,
      payment_date: payment.date,
      method: payment.method,
      reference: payment.reference.trim() || null,
      status: payment.status,
    };
    const result = old
      ? await supabase.from("payments").update(values).eq("id", payment.id)
      : await supabase.from("payments").insert(values);
    throwOnError(result.error);
  }
}

export async function saveCategories(next: RoomCategory[], previous: RoomCategory[]) {
  const supabase = requireSupabase();
  for (const category of next) {
    const old = previous.find((item) => item.name === category.name);
    const values = { name: category.name, default_rent: category.rate };
    const result = old
      ? await supabase.from("room_categories").update(values).eq("name", category.name)
      : await supabase.from("room_categories").insert(values);
    throwOnError(result.error);
  }
}

export async function createCharge(values: {
  tenantId: number;
  amount: number;
  description: string;
  recurring: boolean;
}) {
  const { error } = await requireSupabase().from("charges").insert({
    tenant_id: values.tenantId,
    amount: values.amount,
    description: values.description,
    recurring: values.recurring,
  });
  throwOnError(error);
}
