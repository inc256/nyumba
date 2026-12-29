import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Bell,
  Building2,
  ChartNoAxesCombined,
  Check,
  ChevronsLeft,
  ChevronDown,
  DoorOpen,
  House,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  TriangleAlert,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { useRental } from "./store";
import { balanceFor, money, reminderKind } from "./data";
import { Avatar, Badge } from "./ui";

const nav = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/properties", label: "Properties", icon: Building2 },
  { to: "/rooms", label: "Rooms", icon: DoorOpen },
  { to: "/tenants", label: "Tenants", icon: Users },
  { to: "/payments", label: "Rent & Payments", icon: Wallet },
  { to: "/arrears", label: "Late", icon: TriangleAlert },
  { to: "/reports", label: "Reports", icon: ChartNoAxesCombined },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;
const navGroups = [
  { label: "OVERVIEW", items: [nav[0]] },
  { label: "PORTFOLIO", items: [nav[1], nav[2], nav[3]] },
  { label: "FINANCES", items: [nav[4], nav[5], nav[6]] },
  { label: "PREFERENCES", items: [nav[7]] },
] as const;
const mobileNav = [nav[0], nav[3], nav[5], nav[6], nav[7]];

export function RentalShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const current = nav.find((item) => item.to === pathname)?.label ?? "Overview";
  const { profile, signOut } = useAuth();
  const { tenants, payments } = useRental();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const overdue = tenants.filter((tenant) => reminderKind(tenant, payments) === "overdue");
  const upcoming = tenants.filter((tenant) => reminderKind(tenant, payments) === "upcoming");
  const name = profile?.full_name || profile?.email || "Landlord";
  const searchResults = tenants
    .filter((tenant) => tenant.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 5);

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    }
  }

  return (
    <div
      className={`app ${collapsed ? "sidebar-collapsed" : ""}`}
      data-testid={ready ? "app-ready" : "app-loading"}
    >
      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <Link to="/" className="brand">
          <span className="brand-icon">
            <House size={23} strokeWidth={2} />
          </span>
          {!collapsed && (
            <span>
              nyumba<span className="brand-dot">.</span>
            </span>
          )}
        </Link>
        <nav aria-label="Primary navigation">
          {navGroups.map((group) => (
            <div className="nav-section" key={group.label}>
              {!collapsed && <div className="nav-caption">{group.label}</div>}
              {group.items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  onClick={() => setMobile(false)}
                  className={`nav-link ${pathname === item.to ? "active" : ""}`}
                >
                  <item.icon size={19} />
                  {!collapsed && (
                    <>
                      <span>{item.label}</span>
                      {item.to === "/arrears" && (
                        <span className="nav-count">{overdue.length}</span>
                      )}
                    </>
                  )}
                </Link>
              ))}
            </div>
          ))}
          {profile?.role === "developer" && (
            <div className="nav-section">
              {!collapsed && <div className="nav-caption">DEVELOPER</div>}
              <Link
                to="/developer"
                title="Role approvals"
                onClick={() => setMobile(false)}
                className={`nav-link ${pathname === "/developer" ? "active" : ""}`}
              >
                <Users size={19} />
                {!collapsed && <span>Role approvals</span>}
              </Link>
            </div>
          )}
        </nav>
        <div className="sidebar-bottom">
          <button
            className="collapse-button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
          >
            <ChevronsLeft size={18} />
            {!collapsed && "Collapse sidebar"}
          </button>
          <div className="sidebar-user">
            <Avatar name={name} />
            {!collapsed && (
              <>
                <div>
                  <strong>{name}</strong>
                  <small>
                    {profile?.role === "developer" ? "Developer · Landlord" : "Landlord"}
                  </small>
                </div>
                <span className="online-dot" />
              </>
            )}
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-button"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu size={21} />
            </button>
            <House size={15} />
            <span>/</span>
            <strong>{current}</strong>
          </div>
          <div className="topbar-actions">
            <div className="global-search">
              <Search size={17} />
              <input
                aria-label="Search tenants"
                placeholder="Search anything..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <kbd>⌘ K</kbd>
              {query && (
                <div className="search-results">
                  {searchResults.map((tenant) => (
                    <Link key={tenant.id} to="/tenants" onClick={() => setQuery("")}>
                      {tenant.name}
                      <ArrowUpRight size={14} />
                    </Link>
                  ))}
                  {searchResults.length === 0 && <p>No matching tenants</p>}
                </div>
              )}
            </div>
            <div className="notification-wrap">
              <button
                className="icon-button notification-button"
                aria-label="Notifications"
                onClick={() => setNotifications(!notifications)}
              >
                <Bell size={20} />
                {overdue.length + upcoming.length > 0 && <i />}
              </button>
              {notifications && (
                <div className="popover notifications">
                  <div className="popover-title">
                    <strong>Rent reminders</strong>
                    <Badge>Calculated</Badge>
                    <button
                      className="icon-button"
                      aria-label="Close notifications"
                      onClick={() => setNotifications(false)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                  {[
                    ...overdue.map((tenant) => [
                      `Overdue rent · ${tenant.name}`,
                      `Balance ${money(balanceFor(tenant, payments))}`,
                    ]),
                    ...upcoming.map((tenant) => [
                      `Upcoming rent · ${tenant.name}`,
                      `Rent is due on ${tenant.due}.`,
                    ]),
                  ].map(([title, text]) => (
                    <div className="notification-item" key={title}>
                      <span className="notification-symbol">
                        <Bell size={16} />
                      </span>
                      <div>
                        <strong>{title}</strong>
                        <p>{text}</p>
                        <small>Based on your current rent records</small>
                      </div>
                    </div>
                  ))}
                  {overdue.length + upcoming.length === 0 && (
                    <p className="notification-item">No upcoming or overdue rent reminders.</p>
                  )}
                  <button className="mark-read" onClick={() => setNotifications(false)}>
                    <Check size={14} />
                    Close reminders
                  </button>
                </div>
              )}
            </div>
            <span className="topbar-divider" />
            <div className="profile-wrap">
              <button
                className="profile-button"
                aria-label="Account profile"
                onClick={() => setProfileOpen(!profileOpen)}
              >
                <Avatar name={name} small />
                <span>{name.split(" ")[0]}</span>
                <ChevronDown size={14} />
              </button>
              {profileOpen && (
                <div className="popover profile-popover">
                  <strong>{name}</strong>
                  <small>{profile?.email}</small>
                  <Link to="/settings" onClick={() => setProfileOpen(false)}>
                    Profile &amp; settings <ArrowUpRight size={14} />
                  </Link>
                  {profile?.role !== "developer" && (
                    <Link to="/role-request" onClick={() => setProfileOpen(false)}>
                      Request developer access <ArrowUpRight size={14} />
                    </Link>
                  )}
                  <button className="auth-link-button" onClick={() => void handleSignOut()}>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main>{children}</main>
        <footer>
          <span>© {new Date().getFullYear()} Nyumba. A simpler way to manage your rentals.</span>
          <span>
            <i className="online-dot" /> Supabase connected · Payments are records only
          </span>
        </footer>
      </div>
      <MobileBottomNav pathname={pathname} />
    </div>
  );
}

function MobileBottomNav({ pathname }: { pathname: string }) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Primary navigation">
      {mobileNav.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          aria-current={pathname === to ? "page" : undefined}
          className={`mobile-nav-link ${pathname === to ? "active" : ""}`}
        >
          <Icon size={18} aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
