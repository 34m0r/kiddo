import clsx from "clsx";
import { motion } from "motion/react";
import { Home, Store, User, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { getConfig } from "../lib/kiddo.js";

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="hidden px-3 font-mono text-xs tabular-nums text-muted sm:inline">
      {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
    </span>
  );
}

const SHOP_URL = (import.meta.env.VITE_SHOP_URL as string | undefined) ?? "http://localhost:5174";

export function Shell() {
  const config = getConfig();
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo({ top: 0 }), [pathname]);

  const items = [
    { to: "/", label: "Kiddo", icon: Home },
    { to: "/parent", label: "Parent", icon: Users },
    { to: "/teen", label: "Teen", icon: User },
  ];

  return (
    <div className="relative min-h-screen pb-32">
      {typeof config === "string" ? (
        <div className="mx-auto max-w-xl px-6 pt-24">
          <p className="font-serif text-4xl italic">Almost there.</p>
          <p className="mt-4 text-muted">{config}</p>
        </div>
      ) : (
        <Outlet />
      )}

      <motion.nav
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-white/80 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl"
      >
        <Clock />
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              clsx(
                "relative flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm transition",
                isActive ? "text-ink" : "text-muted hover:text-ink",
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-[#f1efec]"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <Icon className="relative size-4" />
                <span className="relative hidden sm:inline">{label}</span>
              </>
            )}
          </NavLink>
        ))}
        <span className="mx-1 h-5 w-px bg-line" />
        <a
          href={SHOP_URL}
          target="_blank"
          rel="noreferrer"
          className="flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm text-muted transition hover:text-ink"
        >
          <Store className="size-4" />
          <span className="hidden sm:inline">Shop</span>
        </a>
      </motion.nav>
    </div>
  );
}
