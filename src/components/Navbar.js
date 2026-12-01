import React, { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axiosClient from "../api/axiosClient";

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bagCount, setBagCount] = useState(0);

  const navLinks = [
    { label: "Home", to: "/" },
    { label: "Rackets", to: "/shop?category=rackets" },
    { label: "Shoes", to: "/shop?category=shoes" },
    { label: "Strings", to: "/shop?category=strings" },
    { label: "Grips", to: "/shop?category=grips" },
  ];

  useEffect(() => {
    const syncBagCount = async () => {
      let localQty = 0;
      try {
        const saved = JSON.parse(localStorage.getItem("smashgear_demo_bag") || "[]");
        if (Array.isArray(saved)) {
          localQty = saved.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
        }
      } catch {
        localQty = 0;
      }

      let backendQty = 0;
      if (isAuthenticated) {
        try {
          const { data } = await axiosClient.get("/cart");
          const root = data?.data || data || {};
          const cartObj = root.cart || root;
          const items = Array.isArray(cartObj.items)
            ? cartObj.items
            : Array.isArray(root.items)
            ? root.items
            : [];
          backendQty = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
        } catch {
          backendQty = 0;
        }
      }

      setBagCount(backendQty + localQty);
    };

    syncBagCount();
    window.addEventListener("smashgear:bag-updated", syncBagCount);
    window.addEventListener("storage", syncBagCount);

    return () => {
      window.removeEventListener("smashgear:bag-updated", syncBagCount);
      window.removeEventListener("storage", syncBagCount);
    };
  }, [isAuthenticated]);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate("/login", { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  const userInitial = (user?.full_name || "U").charAt(0).toUpperCase();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-20 bg-obsidian/90 backdrop-blur-xl border-b border-card-border/70">
      <div className="max-w-[1440px] h-full mx-auto px-5 lg:px-12 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-full bg-surface-card border border-lime/50 flex items-center justify-center shadow-md">
            <span className="material-symbols-outlined text-lime text-xl">
              sports_tennis
            </span>
          </div>
          <div>
            <div className="text-xl font-extrabold tracking-tight text-white leading-none flex items-center gap-1.5">
              SmashGear
              <span className="w-2 h-2 rounded-full bg-lime inline-block" />
            </div>
            <div className="text-[9px] font-bold tracking-[0.22em] text-neutral-400 uppercase mt-1">
              PREMIUM COURT GEAR
            </div>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-7">
          {navLinks.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                `text-xs font-bold uppercase tracking-wider transition-colors ${
                  isActive
                    ? "text-lime-bright"
                    : "text-neutral-300 hover:text-lime-bright"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/admin/users"
              className={({ isActive }) =>
                `text-xs font-bold uppercase tracking-wider transition-colors ${
                  isActive
                    ? "text-lime-bright"
                    : "text-neutral-300 hover:text-lime-bright"
                }`
              }
            >
              Users
            </NavLink>
          )}
        </nav>

        {/* Right Actions: Search + Wishlist + Cart + Auth */}
        <div className="flex items-center gap-2.5">
          {searchOpen ? (
            <form onSubmit={handleSearchSubmit} className="hidden sm:flex items-center gap-1.5">
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search rackets, shoes..."
                autoFocus
                className="bg-surface-card text-white text-xs px-3.5 py-2 rounded-full border border-lime/60 focus:outline-none w-44"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-full bg-lime text-on-lime text-[11px] font-extrabold uppercase"
              >
                Go
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2 text-neutral-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search gear"
              className="w-10 h-10 rounded-full bg-surface-card hover:bg-surface-high border border-card-border flex items-center justify-center text-neutral-300 hover:text-lime-bright transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">search</span>
            </button>
          )}

          {/* Wishlist Link */}
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            title="Saved Gear Wishlist"
            className="w-10 h-10 rounded-full bg-surface-card hover:bg-surface-high border border-card-border flex items-center justify-center text-neutral-300 hover:text-lime-bright transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">favorite</span>
          </Link>

          {/* Cart / Bag Link with Count Badge */}
          <Link
            to="/cart"
            aria-label="Court Bag"
            title="Court Bag"
            className="relative w-10 h-10 rounded-full bg-surface-card hover:bg-surface-high border border-card-border flex items-center justify-center text-neutral-300 hover:text-lime-bright transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
            {bagCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-lime text-on-lime font-mono font-extrabold text-[10px] flex items-center justify-center shadow-[0_0_8px_rgba(149,225,22,0.7)]">
                {bagCount}
              </span>
            )}
          </Link>

          {!isAuthenticated ? (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs uppercase tracking-wider transition-all"
            >
              <span>Sign In</span>
            </Link>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to={isAdmin ? "/admin/users" : "/profile"}
                className="inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full bg-surface-card hover:bg-surface-high border border-card-border transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-lime text-on-lime font-extrabold text-xs flex items-center justify-center">
                  {userInitial}
                </span>
                <span className="text-xs font-bold text-white">
                  {user?.full_name || "Account"}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-full bg-surface-card hover:bg-red-950/60 border border-card-border hover:border-red-500/40 text-xs font-bold text-neutral-300 hover:text-red-200 transition-colors"
              >
                Logout
              </button>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden w-10 h-10 rounded-full bg-surface-card border border-card-border flex items-center justify-center text-white"
            aria-label="Toggle menu"
          >
            <span className="material-symbols-outlined text-[20px]">
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-obsidian border-b border-card-border px-5 py-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search rackets, shoes..."
              className="flex-1 bg-surface-card text-white text-xs px-3.5 py-2.5 rounded-full border border-card-border focus:outline-none focus:border-lime"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-lime text-on-lime text-xs font-extrabold uppercase"
            >
              Search
            </button>
          </form>

          <div className="flex flex-col gap-2 pt-1">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:text-lime-bright"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/wishlist"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:text-lime-bright"
            >
              Wishlist
            </Link>
            <Link
              to="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:text-lime-bright"
            >
              Court Bag {bagCount > 0 ? `(${bagCount})` : ""}
            </Link>
            <Link
              to="/orders"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:text-lime-bright"
            >
              My Orders
            </Link>
          </div>

          <div className="pt-2 border-t border-card-border flex items-center justify-between">
            {isAuthenticated ? (
              <>
                <Link
                  to={isAdmin ? "/admin/users" : "/profile"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-bold text-lime-bright"
                >
                  {user?.full_name || "Profile"}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3.5 py-1.5 rounded-full bg-red-950/70 text-red-200 text-xs font-bold"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="px-4 py-2 rounded-full bg-lime text-on-lime text-xs font-extrabold uppercase"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;