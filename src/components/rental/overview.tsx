import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  ChevronDown,
  Clock,
  DoorOpen,
  Plus,
  TriangleAlert,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useRental } from "./store";
import { money, balanceFor, paidFor, daysFrom, reminderKind, today } from "./data";
import { Panel, Avatar, Button } from "./ui";
import { PaymentDialog, TenantDetail } from "./dialogs";

type MonthValue = { key: string; label: string; expected: number; collected: number };

function monthValues(
  tenants: ReturnType<typeof useRental>["tenants"],
  payments: ReturnType<typeof useRental>["payments"],
) {
  const date = new Date(`${today}T00:00:00`);
  date.setDate(1);
  return Array.from({ length: 6 }, (_, index) => {
    const month = new Date(date.getFullYear(), date.getMonth() - (5 - index), 1);
    const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: month.toLocaleDateString("en-GB", { month: "short" }),
      expected: tenants.reduce((sum, tenant) => sum + tenant.rent + tenant.charges, 0) / 1e6,
      collected:
        payments
          .filter((payment) => payment.status === "Paid" && payment.date.startsWith(key))
          .reduce((sum, payment) => sum + payment.amount, 0) / 1e6,
    };
  });
}

export function CollectionChart({ selectedMonth = today.slice(0, 7) }: { selectedMonth?: string }) {
  const { tenants, payments } = useRental();
  const history = monthValues(tenants, payments);
  return (
    <div className="collection-chart">
      <div className="chart-y">
        {["10M", "8M", "6M", "4M", "2M", "0"].map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="chart-plot">
        <div className="chart-grid">
          {Array.from({ length: 6 }, (_, index) => (
            <i key={index} />
          ))}
        </div>
        <div className="chart-bars">
          {history.map((item) => (
            <div
              className={`bar-group ${item.key === selectedMonth ? "current" : ""}`}
              key={item.key}
              title={`${item.label}: expected ${item.expected.toFixed(2)}M, collected ${item.collected.toFixed(2)}M UGX`}
            >
              <div className="bars">
                <span
                  className="bar expected"
                  style={{ height: `${Math.min(item.expected * 10, 100)}%` }}
                />
                <span
                  className="bar collected"
                  style={{ height: `${Math.min(item.collected * 10, 100)}%` }}
                />
              </div>
              <span className="bar-label">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Overview() {
  const { profile } = useAuth();
  const { properties, rooms, tenants, payments } = useRental();
  const [payment, setPayment] = useState(false);
  const [detail, setDetail] = useState<number | null>(null);
  const history = monthValues(tenants, payments);
  const [month, setMonth] = useState(history[history.length - 1]?.key ?? today.slice(0, 7));
  const current = history.find((item) => item.key === month) ?? history[history.length - 1];
  const expected = current ? current.expected * 1e6 : 0;
  const collected = current ? current.collected * 1e6 : 0;
  const vacant = rooms.filter((room) => room.status === "Vacant").length;
  const arrears = tenants.filter((tenant) => reminderKind(tenant, payments) === "overdue");
  const upcoming = tenants.filter((tenant) => reminderKind(tenant, payments) === "upcoming");
  const unpaidCount = tenants.filter((tenant) => balanceFor(tenant, payments) > 0).length;
  const monthLabel = current
    ? new Date(`${current.key}-01T00:00:00`).toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <>
      <div className="page-heading">
        <div className="welcome">
          <span className="eyebrow">YOUR PORTFOLIO, AT A GLANCE</span>
          <h1>Welcome back, {profile?.full_name || "Landlord"}</h1>
          <p>Here’s what’s happening with your rentals today.</p>
        </div>
        <div className="heading-actions">
          <label className="date-select">
            <CalendarDays size={16} />
            <select
              aria-label="Overview month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
            >
              {history.map((item) => (
                <option value={item.key} key={item.key}>
                  {new Date(`${item.key}-01T00:00:00`).toLocaleDateString("en-GB", {
                    month: "long",
                    year: "numeric",
                  })}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <Button onClick={() => setPayment(true)}>
            <Plus size={16} />
            Record payment
          </Button>
        </div>
      </div>
      <div className="financial-grid">
        <div className="financial-card primary-card">
          <div className="metric-label">
            Expected monthly rent{" "}
            <span className="metric-icon">
              <Wallet size={19} />
            </span>
          </div>
          <div className="metric-value">
            <small>UGX</small>
            {expected.toLocaleString()}
          </div>
          <div className="metric-foot">
            <span>
              <TrendingUp size={14} />
              {monthLabel}
            </span>
            <span>rent and charges</span>
          </div>
          <div className="primary-card-decoration" />
        </div>
        <div className="financial-card">
          <div className="metric-label">
            Rent collected{" "}
            <span className="metric-icon green">
              <Wallet size={19} />
            </span>
          </div>
          <div className="metric-value">
            <small>UGX</small>
            {collected.toLocaleString()}
          </div>
          <div className="metric-foot">
            <span className="positive">
              <ArrowUpRight size={14} />
              {expected ? Math.round((collected / expected) * 100) : 0}% collected
            </span>
            <span>of expected rent</span>
          </div>
          <div className="progress-track">
            <i
              style={{ width: `${expected ? Math.min((collected / expected) * 100, 100) : 0}%` }}
            />
          </div>
        </div>
        <div className="financial-card">
          <div className="metric-label">
            Outstanding rent{" "}
            <span className="metric-icon orange">
              <Wallet size={19} />
            </span>
          </div>
          <div className="metric-value">
            <small>UGX</small>
            {tenants
              .reduce((sum, tenant) => sum + balanceFor(tenant, payments), 0)
              .toLocaleString()}
          </div>
          <div className="metric-foot">
            <span className="warning-text">
              <span className="tiny-dot" />
              {unpaidCount} tenants
            </span>
            <span>with unpaid balances</span>
          </div>
          <Link className="card-link" to="/arrears">
            View arrears <ArrowRight size={14} />
          </Link>
        </div>
      </div>
      <div className="dashboard-middle">
        <Panel
          title="Rent collection overview"
          subtitle="Expected rent versus recorded collections"
          action={
            <label className="compact-select">
              <select aria-label="Chart period">
                <option>Last 6 months</option>
              </select>
              <ChevronDown size={13} />
            </label>
          }
        >
          <div className="chart-legend">
            <span>
              <i className="legend-expected" />
              Expected rent
            </span>
            <span>
              <i className="legend-collected" />
              Collected rent
            </span>
            <small>Amount in UGX</small>
          </div>
          <CollectionChart selectedMonth={month} />
        </Panel>
        <Panel
          title="Your properties"
          subtitle="A quick look at your portfolio"
          action={
            <Link to="/properties" className="text-link">
              View all <ArrowUpRight size={14} />
            </Link>
          }
        >
          <div className="property-mini-list">
            {properties.slice(0, 3).map((property) => {
              const propertyRooms = rooms.filter((room) => room.propertyId === property.id);
              const occupied = propertyRooms.filter((room) => room.status === "Occupied").length;
              return (
                <Link to="/properties" key={property.id} className="property-mini">
                  <span className={`property-symbol property-symbol-${property.id}`}>
                    <Building2 size={21} />
                  </span>
                  <div>
                    <strong>{property.name}</strong>
                    <small>{property.location}</small>
                    <div className="mini-progress">
                      <i
                        style={{
                          width: `${propertyRooms.length ? (occupied / propertyRooms.length) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="property-mini-count">
                    <strong>
                      {occupied}
                      <span>/{propertyRooms.length}</span>
                    </strong>
                    <small>occupied</small>
                  </div>
                </Link>
              );
            })}
          </div>
          <Link to="/rooms" className="vacancy-note">
            <span>
              <DoorOpen size={16} />
              {vacant} vacant rooms across your properties
            </span>
            <ArrowRight size={15} />
          </Link>
        </Panel>
      </div>
      <div className="dashboard-bottom">
        <Panel
          title="Upcoming rent"
          subtitle="Rent due in the next 5 days"
          action={<span className="count-badge">{upcoming.length} tenants</span>}
        >
          <div className="due-list">
            {upcoming.slice(0, 2).map((tenant) => (
              <button key={tenant.id} className="due-row" onClick={() => setDetail(tenant.id)}>
                <Avatar name={tenant.name} small />
                <div>
                  <strong>{tenant.name}</strong>
                  <small>
                    {rooms.find((room) => room.id === tenant.roomId)?.number} · Due{" "}
                    {new Date(`${tenant.due}T00:00:00`).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                    })}
                  </small>
                </div>
                <div className="due-amount">
                  <strong>{money(balanceFor(tenant, payments))}</strong>
                  <span>
                    <Clock size={11} />
                    {daysFrom(tenant.due)} days remaining
                  </span>
                </div>
              </button>
            ))}
          </div>
        </Panel>
        <Panel
          title="Overdue payments"
          subtitle="A little attention goes a long way"
          action={
            <Link to="/arrears" className="text-link">
              View arrears <ArrowUpRight size={14} />
            </Link>
          }
        >
          <div className="due-list">
            {arrears.slice(0, 2).map((tenant) => (
              <button key={tenant.id} className="due-row" onClick={() => setDetail(tenant.id)}>
                <Avatar name={tenant.name} small />
                <div>
                  <strong>{tenant.name}</strong>
                  <small>
                    {rooms.find((room) => room.id === tenant.roomId)?.number} · Unpaid rent
                  </small>
                </div>
                <div className="due-amount">
                  <strong>{money(balanceFor(tenant, payments))}</strong>
                  <span className="danger-text">
                    <TriangleAlert size={11} />
                    {-daysFrom(tenant.due)} days overdue
                  </span>
                </div>
              </button>
            ))}
          </div>
        </Panel>
      </div>
      {payment && <PaymentDialog onClose={() => setPayment(false)} />}
      {detail !== null && <TenantDetail id={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
