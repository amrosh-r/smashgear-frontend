import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const HERO_IMG = "/images/smashgear-court.svg";

const FEATURED_GEAR = [
  {
    id: "astrox-99",
    brand: "YONEX",
    badge: "Tournament Grade",
    rating: "4.9",
    reviews: 128,
    name: "Astrox 99 Pro Tour Edition",
    specs: "4U / G5 · Head Heavy · 28-31 lbs max",
    price: "₹18,499",
    mrp: "₹21,999",
    discount: "16% OFF",
    category: "Rackets",
    image: "/images/smashgear-court.svg",
  },
  {
    id: "65-z3",
    brand: "YONEX",
    badge: "New Arrival",
    rating: "4.8",
    reviews: 94,
    name: "Power Cushion 65 Z3 Pro",
    specs: "Lateral Shell · Radial Blade Sole · Seamless Fit",
    price: "₹14,999",
    mrp: "₹16,499",
    discount: "9% OFF",
    category: "Footwear",
    image: "/images/smashgear-court.svg",
  },
  {
    id: "nanobrade-66",
    brand: "VICTOR",
    badge: "Pro String",
    rating: "4.9",
    reviews: 210,
    name: "Nanobrade 66 High-Repulsion Reel",
    specs: "0.66mm Gauge · Multifilament Core · 200m",
    price: "₹6,299",
    mrp: "₹7,499",
    discount: "16% OFF",
    category: "Strings & Grips",
    image: "/images/smashgear-court.svg",
  },
  {
    id: "gp3000-grip",
    brand: "LI-NING",
    badge: "Bestseller",
    rating: "4.7",
    reviews: 312,
    name: "GP3000 Tacky Overgrip Pro Pack",
    specs: "0.60mm · Sweat-Wicking PU · 12 Rolls",
    price: "₹1,299",
    mrp: "₹1,599",
    discount: "19% OFF",
    category: "Strings & Grips",
    image: "/images/smashgear-court.svg",
  },
];

const HomePage = () => {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [selectedTab, setSelectedTab] = useState("All Equipment");

  const items =
    selectedTab === "All Equipment"
      ? FEATURED_GEAR
      : FEATURED_GEAR.filter((g) => g.category === selectedTab);

  return (
    <div className="flex flex-col w-full">
      {/* Hero Banner */}
      <section className="relative w-full overflow-hidden bg-obsidian -mt-20 pt-20">
        <div className="relative w-full min-h-[640px] lg:min-h-[700px] flex items-center">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105"
            style={{ backgroundImage: `url('${HERO_IMG}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/85 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-obsidian/40" />
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-lime-bright/10 rounded-full blur-[120px] pointer-events-none" />

          <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 lg:px-12 py-12">
            <div className="max-w-2xl flex flex-col gap-5">
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-surface-high/75 backdrop-blur-md border border-card-border">
                <span className="w-2 h-2 rounded-full bg-lime-bright shadow-[0_0_10px_rgba(176,254,59,0.9)] animate-pulse" />
                <span className="text-[11px] text-lime-bright tracking-widest uppercase font-bold">
                  New Season Drop
                </span>
                <span className="text-neutral-500 text-xs">/</span>
                <span className="text-[11px] text-neutral-300 tracking-wider uppercase font-semibold">
                  Pro Tour 2026
                </span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-[1.08]">
                Dominate <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-lime-bright">
                  Every Rally.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-neutral-300 max-w-xl leading-relaxed font-body">
                Pro-grade rackets, tournament court footwear, and high-tensile strings engineered for millimeter precision and explosive smash velocity.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/shop"
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs tracking-wider uppercase transition-all shadow-[0_0_24px_rgba(149,225,22,0.35)] hover:shadow-[0_0_36px_rgba(176,254,59,0.6)]"
                >
                  <span>Shop Collection</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Link>

                {!isAuthenticated ? (
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-surface-high/70 backdrop-blur-md text-white border border-card-border hover:border-lime/50 font-bold text-xs tracking-wider uppercase transition-all"
                  >
                    <span>Player Sign Up</span>
                    <span className="material-symbols-outlined text-[18px] text-lime-bright">
                      sports_tennis
                    </span>
                  </Link>
                ) : (
                  <Link
                    to={isAdmin ? "/admin/users" : "/profile"}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-surface-high/70 backdrop-blur-md text-white border border-card-border hover:border-lime/50 font-bold text-xs tracking-wider uppercase transition-all"
                  >
                    <span>{isAdmin ? "Manage Users" : `Profile: ${user?.full_name}`}</span>
                    <span className="material-symbols-outlined text-[18px] text-lime-bright">
                      verified_user
                    </span>
                  </Link>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-card-border/60 flex flex-wrap items-center gap-y-3 gap-x-6 text-xs text-neutral-400">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-lime-bright text-[18px]">verified</span>
                  <span className="text-white font-bold">350+</span>
                  <span>Pro Athletes</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-lime-bright text-[18px]">
                    precision_manufacturing
                  </span>
                  <span className="text-white font-bold">Same Day</span>
                  <span>Digital Stringing</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-lime-bright text-[18px]">
                    military_tech
                  </span>
                  <span className="text-white font-bold">Official</span>
                  <span>Tournament Supplier</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Strip */}
      <section id="categories" className="w-full bg-surface py-14 border-t border-card-border/50">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-bright" />
            <span className="text-[11px] text-lime-bright tracking-widest uppercase font-bold">
              Explore by Category
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-8">
            Precision Gear for Every Discipline
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: "Rackets",
                count: "48 Models",
                icon: "sports_tennis",
                desc: "Head-Heavy · Even-Balance · Head-Light speed frames",
              },
              {
                title: "Court Shoes",
                count: "24 Models",
                icon: "steps",
                desc: "Zero-slip gum soles, lateral stability & shock absorption",
              },
              {
                title: "Strings",
                count: "32 Spools",
                icon: "texture",
                desc: "0.65mm – 0.70mm high-repulsion core multifilament",
              },
              {
                title: "Grips & Overgrips",
                count: "18 Varieties",
                icon: "dry_cleaning",
                desc: "Micro-perforated polyurethane with sweat-wicking tack",
              },
            ].map((cat) => (
              <Link
                key={cat.title}
                to="/shop"
                className="group flex flex-col justify-between p-6 rounded-xl bg-surface-low hover:bg-surface-container border border-card-border/70 hover:border-lime/40 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="w-11 h-11 rounded-full bg-surface-high flex items-center justify-center text-lime-bright group-hover:bg-lime group-hover:text-on-lime transition-colors">
                    <span className="material-symbols-outlined text-[22px]">{cat.icon}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-surface-container text-[11px] text-neutral-300 uppercase tracking-wider font-mono">
                    {cat.count}
                  </span>
                </div>

                <div className="mt-8">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white group-hover:text-lime-bright transition-colors">
                      {cat.title}
                    </h3>
                    <span className="material-symbols-outlined text-lime-bright text-[20px] group-hover:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed font-body">
                    {cat.desc}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Gear */}
      <section id="featured" className="w-full bg-obsidian py-14 border-t border-card-border/50">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-lime-bright shadow-[0_0_8px_rgba(176,254,59,0.8)]" />
                <span className="text-[11px] text-lime-bright tracking-widest uppercase font-bold">
                  Verified Tournament Fleet
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Featured Tournament Gear
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-full bg-surface-container border border-card-border">
              {["All Equipment", "Rackets", "Footwear", "Strings & Grips"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSelectedTab(tab)}
                  className={`px-4 py-2 rounded-full text-xs font-bold tracking-wider uppercase transition-all ${
                    selectedTab === tab
                      ? "bg-lime text-on-lime shadow-[0_0_12px_rgba(149,225,22,0.35)]"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {items.map((item) => (
              <div
                key={item.id}
                className="group flex flex-col justify-between p-5 rounded-2xl bg-surface-card hover:bg-surface-container border border-card-border/80 hover:border-lime/40 transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded bg-surface-highest text-[10px] text-white font-bold tracking-widest uppercase font-mono">
                    {item.brand}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-lime/15 text-lime-bright text-[10px] tracking-wider uppercase font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-lime-bright" />
                    {item.badge}
                  </span>
                </div>

                <div className="relative w-full aspect-square rounded-xl bg-gradient-to-b from-surface-container to-obsidian overflow-hidden flex items-center justify-center p-4 mb-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <div className="flex flex-col flex-grow">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span
                      className="material-symbols-outlined text-lime-bright text-[15px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      star
                    </span>
                    <span className="text-xs text-white font-bold">{item.rating}</span>
                    <span className="text-xs text-neutral-400">({item.reviews} reviews)</span>
                  </div>

                  <h3 className="text-base font-bold text-white group-hover:text-lime-bright transition-colors line-clamp-1">
                    {item.name}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 mb-4 font-body">{item.specs}</p>

                  <div className="mt-auto pt-3 border-t border-card-border/60 flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-base font-extrabold text-white">{item.price}</span>
                        <span className="text-[10px] text-lime-bright font-bold uppercase">
                          {item.discount}
                        </span>
                      </div>
                      <span className="text-xs text-neutral-500 line-through">{item.mrp}</span>
                    </div>

                    <Link
                      to={`/products/${item.id}`}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs tracking-wider uppercase shadow-[0_0_12px_rgba(149,225,22,0.3)] transition-all"
                    >
                      <span className="material-symbols-outlined text-[15px]">shopping_bag</span>
                      <span>View</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;