import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import {
  createCharge,
  fetchRentalData,
  saveCategories,
  savePayments,
  saveProperties,
  saveRooms,
  saveTenants,
} from "./backend";
import type { Payment, Property, Room, RoomCategory, Tenant } from "./data";

type ValueSetter<T> = Dispatch<SetStateAction<T[]>>;

function resolve<T>(action: SetStateAction<T[]>, current: T[]) {
  return typeof action === "function" ? (action as (value: T[]) => T[])(current) : action;
}

function useRentalState() {
  const { profile, user } = useAuth();
  const [properties, setPropertiesState] = useState<Property[]>([]);
  const [rooms, setRoomsState] = useState<Room[]>([]);
  const [tenants, setTenantsState] = useState<Tenant[]>([]);
  const [payments, setPaymentsState] = useState<Payment[]>([]);
  const [categories, setCategoriesState] = useState<RoomCategory[]>([]);
  const [reminders, setReminders] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const latest = useRef({ properties, rooms, tenants, payments, categories });
  latest.current = { properties, rooms, tenants, payments, categories };
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  const refresh = useCallback(async () => {
    const data = await fetchRentalData();
    setPropertiesState(data.properties);
    setRoomsState(data.rooms);
    setTenantsState(data.tenants);
    setPaymentsState(data.payments);
    setCategoriesState(data.categories);
    setError(null);
  }, []);

  useEffect(() => {
    let active = true;
    const shouldLoad =
      profile?.role === "tenant" ||
      profile?.role === "developer" ||
      (profile?.role === "landlord" && profile.landlord_status === "approved");

    if (!shouldLoad) {
      setPropertiesState([]);
      setRoomsState([]);
      setTenantsState([]);
      setPaymentsState([]);
      setCategoriesState([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    void fetchRentalData()
      .then((data) => {
        if (!active) return;
        setPropertiesState(data.properties);
        setRoomsState(data.rooms);
        setTenantsState(data.tenants);
        setPaymentsState(data.payments);
        setCategoriesState(data.categories);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        const message =
          loadError instanceof Error ? loadError.message : "Could not load rental data.";
        setError(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profile?.id, profile?.landlord_status, profile?.role, user?.id]);

  const persist = useCallback(
    async (action: () => Promise<void>) => {
      const operation = writeQueue.current.then(async () => {
        await action();
        await refresh();
      });
      writeQueue.current = operation.then(
        () => undefined,
        () => undefined,
      );
      try {
        await operation;
        return true;
      } catch (writeError) {
        const message =
          writeError instanceof Error ? writeError.message : "Could not save your changes.";
        setError(message);
        toast.error(message);
        return false;
      }
    },
    [refresh],
  );

  const setProperties: ValueSetter<Property> = (action) => {
    const previous = latest.current.properties;
    const next = resolve(action, previous);
    setPropertiesState(next);
    void persist(() => saveProperties(next, previous));
  };
  const setRooms: ValueSetter<Room> = (action) => {
    const previous = latest.current.rooms;
    const next = resolve(action, previous);
    setRoomsState(next);
    void persist(() => saveRooms(next, previous));
  };
  const setTenants: ValueSetter<Tenant> = (action) => {
    const previous = latest.current.tenants;
    const next = resolve(action, previous);
    setTenantsState(next);
    void persist(() => saveTenants(next, previous));
  };
  const setPayments: ValueSetter<Payment> = (action) => {
    const previous = latest.current.payments;
    const next = resolve(action, previous);
    setPaymentsState(next);
    void persist(() => savePayments(next, previous));
  };
  const setCategories: ValueSetter<RoomCategory> = (action) => {
    const previous = latest.current.categories;
    const next = resolve(action, previous);
    setCategoriesState(next);
    void persist(() => saveCategories(next, previous));
  };

  const addCharge = useCallback(
    async (values: {
      tenantId: number;
      amount: number;
      description: string;
      recurring: boolean;
    }) => {
      return persist(() => createCharge(values));
    },
    [persist],
  );
  const addPayment = useCallback(
    async (payment: Omit<Payment, "id">) => {
      const previous = latest.current.payments;
      return persist(() => savePayments([...previous, { ...payment, id: -1 }], previous));
    },
    [persist],
  );

  return {
    properties,
    setProperties,
    rooms,
    setRooms,
    tenants,
    setTenants,
    payments,
    setPayments,
    reminders,
    setReminders,
    categories,
    setCategories,
    loading,
    error,
    refresh,
    addCharge,
    addPayment,
  };
}

const Context = createContext<ReturnType<typeof useRentalState> | null>(null);

export function RentalProvider({ children }: { children: ReactNode }) {
  const state = useRentalState();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}

export function useRental() {
  const context = useContext(Context);
  if (!context) throw new Error("RentalProvider is required");
  return context;
}
