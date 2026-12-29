import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useRental } from "./store";
import { money, balanceFor, paidFor, today } from "./data";
import { Button, Avatar, Badge } from "./ui";

export function Modal({
  title,
  description,
  children,
  onClose,
}: {
  title: string;
  description: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="rental-dialog">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function PaymentDialog({ onClose, tenantId }: { onClose: () => void; tenantId?: number }) {
  const { tenants, payments, addPayment } = useRental();
  const [id, setId] = useState(tenantId ?? tenants[0]?.id ?? 0);
  const [saving, setSaving] = useState(false);
  const tenant = tenants.find((item) => item.id === id);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get("amount"));
    if (!tenant || amount <= 0) return;
    setSaving(true);
    const saved = await addPayment({
      tenantId: id,
      amount,
      date: String(form.get("date")),
      method: String(form.get("method")),
      reference: String(form.get("reference") ?? ""),
      status: String(form.get("status")),
    });
    setSaving(false);
    if (saved) {
      toast.success("Payment record saved.");
      onClose();
    }
  }

  return (
    <Modal
      title="Record a payment"
      description="Save a payment record. No money is transferred or processed."
      onClose={onClose}
    >
      <form className="form-grid" onSubmit={(event) => void submit(event)}>
        <label className="full">
          Tenant
          <select
            value={id}
            onChange={(event) => setId(Number(event.target.value))}
            disabled={tenantId !== undefined}
          >
            {tenants.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <div className="form-note full">
          Outstanding balance: <strong>{money(tenant ? balanceFor(tenant, payments) : 0)}</strong>
        </div>
        <label>
          Amount (UGX)
          <input
            name="amount"
            type="number"
            min="1"
            required
            key={id}
            defaultValue={tenant ? balanceFor(tenant, payments) || tenant.rent : 0}
          />
        </label>
        <label>
          Payment date
          <input name="date" type="date" required defaultValue={today} />
        </label>
        <label>
          Payment method
          <select name="method">
            <option>MTN Mobile Money</option>
            <option>Airtel Money</option>
            <option>Bank transfer</option>
            <option>Cash</option>
          </select>
        </label>
        <label>
          Status
          <select name="status">
            <option>Paid</option>
            <option>Pending</option>
            <option>Failed</option>
          </select>
        </label>
        <label className="full">
          Payment reference (optional)
          <input name="reference" placeholder="e.g. MTN-123456" />
        </label>
        <div className="dialog-footer full">
          <Button secondary onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !tenant}>
            {saving ? "Saving…" : "Record payment"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function TenantDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const { tenants, rooms, properties, payments } = useRental();
  const [pay, setPay] = useState(false);
  const tenant = tenants.find((item) => item.id === id);
  if (!tenant) return null;
  const room = rooms.find((item) => item.id === tenant.roomId);
  const property = properties.find((item) => item.id === room?.propertyId);
  const tenantPayments = payments.filter((payment) => payment.tenantId === id);

  return (
    <Modal
      title="Tenant details"
      description="Personal details, tenancy and account activity."
      onClose={onClose}
    >
      <div className="detail-profile">
        <Avatar name={tenant.name} />
        <div>
          <h2>{tenant.name}</h2>
          <p>
            {tenant.phone} · {tenant.email}
          </p>
        </div>
        <Badge kind="success">Active</Badge>
      </div>
      <div className="detail-grid">
        <div>
          <small>Identification</small>
          <strong>{tenant.identification}</strong>
        </div>
        <div>
          <small>Tenancy start</small>
          <strong>{tenant.start}</strong>
        </div>
        <div>
          <small>Property &amp; room</small>
          <strong>
            {property?.name} · {room?.number}
          </strong>
        </div>
        <div>
          <small>Monthly rent</small>
          <strong>{money(tenant.rent)}</strong>
        </div>
        <div>
          <small>Additional charges</small>
          <strong>{money(tenant.charges)}</strong>
        </div>
        <div>
          <small>Outstanding balance</small>
          <strong className="danger-text">{money(balanceFor(tenant, payments))}</strong>
        </div>
      </div>
      <div className="detail-section">
        <h3>
          Payment history <span className="muted">· {money(paidFor(id, payments))} paid</span>
        </h3>
        {tenantPayments.map((payment) => (
          <div className="history-row" key={payment.id}>
            <div>
              {payment.date}
              <small>
                {payment.method}
                {payment.reference ? ` · ${payment.reference}` : ""}
              </small>
            </div>
            <strong>{money(payment.amount)}</strong>
            <Badge kind={payment.status === "Paid" ? "success" : "warning"}>{payment.status}</Badge>
          </div>
        ))}
        {tenantPayments.length === 0 && <p>No payments recorded yet.</p>}
      </div>
      <div className="dialog-footer">
        <Button secondary onClick={onClose}>
          Close
        </Button>
        <Button onClick={() => setPay(true)}>Record payment</Button>
      </div>
      {pay && <PaymentDialog tenantId={id} onClose={() => setPay(false)} />}
    </Modal>
  );
}
