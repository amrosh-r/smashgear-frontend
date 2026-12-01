import React, { useState } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const AdminLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isExpanded = hovered || pinned;

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const navItems = [
    {
      label: "Users",
      sub: "Customers & Access",
      to: "/admin/users",
      icon: "group",
    },
    {
      label: "Products",
      sub: "Rackets, Grips & Gear",
      to: "/admin/products",
      icon: "inventory_2",
    },
    {
      label: "Orders",
      sub: "Shipments & Status",
      to: "/admin/orders",
      icon: "receipt_long",
    },
  ];

  const currentSection =
    navItems.find((item) => location.pathname.startsWith(item.to))?.label ||
    "Admin Panel";

  const SidebarBody = ({ expanded, onNavigate, showPinToggle = false }) => (
    <div className="flex flex-col h-full justify-between py-5 px-3 bg-surface-card border-r border-card-border/80 select-none overflow-hidden">
      {/* Top Section */}
      <div className="space-y-6">
        {/* Brand + Pin Button */}
        <div className="flex items-center justify-between px-1 min-h-[40px]">
          <Link
            to="/admin/users"
            onClick={onNavigate}
            className="flex items-center gap-3 min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-obsidian border border-lime/50 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(149,225,22,0.2)]">
              <span className="material-symbols-outlined text-lime text-xl">
                sports_tennis
              </span>
            </div>

            {expanded && (
              <div className="min-w-0 transition-opacity duration-200">
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-extrabold text-white tracking-tight truncate">
                    SmashGear
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-lime/15 border border-lime/40 text-lime-bright font-mono text-[9px] font-extrabold uppercase">
                    ADMIN
                  </span>
                </div>
                <p className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest truncate">
                  Command Center
                </p>
              </div>
            )}
          </Link>

          {expanded && showPinToggle && (
            <button
              type="button"
              onClick={() => setPinned((prev) => !prev)}
              title={pinned ? "Unpin (auto-hide)" : "Pin sidebar open"}
              className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                pinned
                  ? "bg-lime/20 border-lime/50 text-lime-bright"
                  : "bg-obsidian border-card-border text-neutral-400 hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">
                {pinned ? "push_pin" : "keep"}
              </span>
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <div className="space-y-1.5">
          {expanded && (
            <div className="px-2.5 pb-1 text-[10px] font-mono font-bold uppercase tracking-widest text-neutral-500">
              Management
            </div>
          )}

          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                title={!expanded ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center ${
                    expanded ? "gap-3 px-2.5" : "justify-center px-0"
                  } py-2.5 rounded-xl border transition-all ${
                    isActive
                      ? "bg-lime text-on-lime border-lime shadow-[0_0_20px_-4px_rgba(149,225,22,0.45)]"
                      : "bg-transparent hover:bg-obsidian/80 text-neutral-300 hover:text-white border-transparent hover:border-card-border/70"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? "bg-black/15 text-on-lime"
                          : "bg-obsidian border border-card-border text-lime group-hover:border-lime/40"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[19px]">
                        {item.icon}
                      </span>
                    </div>

                    {expanded && (
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-xs font-extrabold tracking-wide truncate ${
                            isActive ? "text-on-lime" : "text-white"
                          }`}
                        >
                          {item.label}
                        </div>
                        <div
                          className={`text-[10px] truncate ${
                            isActive
                              ? "text-black/75 font-semibold"
                              : "text-neutral-400"
                          }`}
                        >
                          {item.sub}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Storefront Link */}
        <div className="pt-2 border-t border-card-border/60">
          <Link
            to="/"
            onClick={onNavigate}
            title={!expanded ? "View Storefront" : undefined}
            className={`flex items-center ${
              expanded ? "justify-between px-3" : "justify-center px-0"
            } py-2.5 rounded-xl bg-obsidian/70 hover:bg-obsidian border border-card-border/80 hover:border-lime/40 text-xs font-bold text-neutral-300 hover:text-lime transition-colors`}
          >
            <span className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[17px] text-lime">
                storefront
              </span>
              {expanded && <span>View Storefront</span>}
            </span>
            {expanded && <span className="text-xs">↗</span>}
          </Link>
        </div>
      </div>

      {/* Bottom Profile & Logout */}
      <div className="pt-4 border-t border-card-border/70 space-y-2.5">
        <div
          className={`flex items-center ${
            expanded ? "gap-3 px-2.5" : "justify-center px-0"
          } py-1.5 rounded-xl bg-obsidian/70 border border-card-border/60`}
        >
          <div className="w-8 h-8 rounded-full bg-lime/15 border border-lime/40 flex items-center justify-center font-mono text-xs font-extrabold text-lime-bright shrink-0">
            {(user?.full_name || "A").charAt(0).toUpperCase()}
          </div>
          {expanded && (
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-xs font-bold text-white truncate">
                {user?.full_name || "Admin"}
              </div>
              <div
                className={`text-[10px] font-mono text-lime-bright truncate ${
                  user?.email ? "lowercase" : "uppercase"
                }`}
              >
                {user?.email ? user.email.toLowerCase() : "SUPERADMIN"}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title={!expanded ? "Logout" : undefined}
          className={`w-full flex items-center justify-center ${
            expanded ? "gap-2 px-3.5" : "px-0"
          } py-2.5 rounded-xl bg-obsidian hover:bg-red-950/60 border border-card-border hover:border-red-500/40 text-xs font-extrabold text-neutral-300 hover:text-red-200 transition-colors`}
        >
          <span className="material-symbols-outlined text-[16px]">logout</span>
          {expanded && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-obsidian text-[#E0E3E8] flex">
      {/* Desktop Hover-Expandable Side Panel */}
      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`hidden lg:block shrink-0 transition-all duration-300 ease-out ${
          isExpanded ? "w-72" : "w-16"
        }`}
      >
        <div
          className={`fixed top-0 left-0 bottom-0 z-30 transition-all duration-300 ease-out shadow-2xl ${
            isExpanded ? "w-72" : "w-16"
          }`}
        >
          <SidebarBody expanded={isExpanded} showPinToggle />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs lg:hidden flex"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[82vw] h-full"
          >
            <SidebarBody
              expanded
              onNavigate={() => setMobileOpen(false)}
              showPinToggle={false}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-obsidian/90 backdrop-blur-xl border-b border-card-border/70 px-5 lg:px-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-9 h-9 rounded-xl bg-surface-card border border-card-border text-neutral-200 hover:border-lime/50 flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>

            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-neutral-500 uppercase">Admin</span>
              <span className="text-neutral-600">/</span>
              <span className="text-lime-bright font-bold uppercase tracking-wider">
                {currentSection}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono text-neutral-400">
            <span className="hidden md:inline text-neutral-500">
              {isExpanded ? "SIDEBAR EXPANDED" : "HOVER LEFT RAIL"}
            </span>
            <span className="w-2 h-2 rounded-full bg-lime animate-pulse" />
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-5 lg:px-10 py-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;