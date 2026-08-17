"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard,
  Code2,
  BookOpen,
  Calendar,
  Settings,
  Zap,
  RefreshCw,
  Menu,
  X,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/codeforces", label: "Codeforces", icon: Code2 },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/materials", label: "Materials", icon: BookOpen },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [syncing, setSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleQuickSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/sync-classroom", { method: "POST" });
      if (res.ok) {
        setLastSynced(new Date());
      }
    } catch {
      console.error("Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  // Sync status dot color
  const getSyncDotColor = () => {
    if (!lastSynced) return "var(--danger)"; // Red — never synced
    const hoursSince = (Date.now() - lastSynced.getTime()) / (1000 * 60 * 60);
    if (hoursSince < 1) return "var(--success)"; // Green
    return "var(--warning)"; // Yellow
  };

  return (
    <>
      {/* Mobile Topbar */}
      <div className="mobile-topbar" style={{
        position: "fixed",
        top: 0, left: 0, right: 0,
        height: 56,
        background: "var(--bg-base)",
        borderBottom: "1px solid var(--border)",
        zIndex: 40,
        padding: "0 16px",
        alignItems: "center",
        justifyContent: "space-between"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Zap size={18} color="var(--accent)" />
          <span style={{ fontSize: 15, fontWeight: 600 }}>IIITD Tracker</span>
        </div>
        <button onClick={() => setIsOpen(true)} style={{ background: "none", border: "none", color: "var(--text-primary)", cursor: "pointer", display: "flex" }}>
          <Menu size={20} />
        </button>
      </div>

      {/* Overlay */}
      {isOpen && (
        <div 
          className="sidebar-overlay"
          onClick={() => setIsOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 45
          }}
        />
      )}

      <aside
        className={`sidebar ${isOpen ? "open" : ""}`}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "var(--sidebar-width)",
          height: "100vh",
          background: "var(--bg-base)",
          borderRight: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          zIndex: 50,
        }}
      >
        {/* Logo */}
      <div
        style={{
          padding: "24px",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            textDecoration: "none",
            color: "inherit",
          }}
        >
          <Zap size={16} color="var(--text-primary)" />
          <div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "var(--text-primary)",
                lineHeight: 1.2,
              }}
            >
              IIITD Tracker
            </div>
            <div style={{ fontSize: 11, color: "var(--text-secondary)", lineHeight: 1.2 }}>
              Academic & CP Hub
            </div>
          </div>
        </Link>
      </div>

      {/* Nav items */}
      <nav
        style={{
          flex: 1,
          padding: "16px 12px",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
        }}
      >
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 12px",
                borderRadius: "var(--radius-md)",
                textDecoration: "none",
                fontSize: 13,
                color: isActive ? "var(--accent-hover)" : "var(--text-secondary)",
                background: isActive ? "var(--accent-subtle)" : "transparent",
                borderLeft: isActive ? "2px solid var(--accent)" : "2px solid transparent",
                transition: "all 0.1s",
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = "var(--bg-elevated)";
                  e.currentTarget.style.color = "var(--text-primary)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = "transparent";
                  e.currentTarget.style.color = "var(--text-secondary)";
                }
              }}
            >
              <Icon size={15} style={{ flexShrink: 0 }} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer — User info & Sync */}
      <div
        style={{
          padding: "16px",
          borderTop: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        {session?.user ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {session.user.image ? (
                <img
                  src={session.user.image}
                  alt=""
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    border: "1px solid var(--border)",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 13,
                    color: "var(--text-primary)",
                  }}
                >
                  {session.user.name?.[0]?.toUpperCase() || "U"}
                </div>
              )}
              <div style={{ overflow: "hidden" }}>
                <div
                  style={{
                    fontSize: 13,
                    color: "var(--text-primary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {session.user.name}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--text-secondary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {session.user.email}
                </div>
              </div>
            </div>

            <button
              onClick={handleQuickSync}
              disabled={syncing}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                height: 32,
                padding: "0 12px",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border)",
                background: "transparent",
                color: "var(--text-secondary)",
                fontSize: 12,
                cursor: syncing ? "wait" : "pointer",
                transition: "all 0.15s",
                fontFamily: "inherit",
              }}
              onMouseEnter={(e) => {
                if (!syncing) {
                  e.currentTarget.style.borderColor = "var(--border-strong)";
                  e.currentTarget.style.color = "var(--text-primary)";
                }
              }}
              onMouseLeave={(e) => {
                if (!syncing) {
                  e.currentTarget.style.borderColor = "var(--border)";
                  e.currentTarget.style.color = "var(--text-secondary)";
                }
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {syncing ? (
                  <RefreshCw size={12} className="animate-spin" />
                ) : (
                  <RefreshCw size={12} />
                )}
                <span>Sync Classroom</span>
              </div>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: getSyncDotColor(),
                  flexShrink: 0,
                }}
              />
            </button>
          </>
        ) : (
          <div style={{ fontSize: 11, color: "var(--text-tertiary)", textAlign: "center" }}>
            IIIT Delhi © 2026
          </div>
        )}
      </div>
    </aside>
    </>
  );
}
