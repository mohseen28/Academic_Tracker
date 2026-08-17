"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession, signOut } from "next-auth/react";
import Sidebar from "@/components/layout/Sidebar";
import {
  Settings,
  Save,
  RefreshCw,
  User,
  Code2,
  Bell,
  Trash2,
  CloudDownload,
  LogOut,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

interface UserSettings {
  id: string;
  name: string;
  email: string;
  cfHandle: string | null;
}

interface SyncResult {
  coursesImported: number;
  assignmentsSynced: number;
  gradesUpdated: number;
  lastSynced: string;
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    cfHandle: "",
  });

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data);
      setFormData({
        name: data.name || "",
        email: data.email || "",
        cfHandle: data.cfHandle || "",
      });
    } catch {
      console.error("Failed to fetch settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const saveSettings = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      console.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const clearCache = async () => {
    setClearingCache(true);
    try {
      await fetch("/api/codeforces", { method: "DELETE" });
    } catch {
      console.error("Failed to clear cache");
    } finally {
      setClearingCache(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncError(null);
    setSyncResult(null);
    try {
      const res = await fetch("/api/sync-classroom", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setSyncError(data.error || "Sync failed");
      } else {
        setSyncResult(data);
      }
    } catch {
      setSyncError("Network error — failed to sync");
    } finally {
      setSyncing(false);
    }
  };

  const timeSince = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
    const hours = Math.floor(mins / 60);
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  };

  return (
    <>
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure your profile and preferences</p>
          <hr className="page-header-divider" />
        </div>

        <div style={{ maxWidth: 640, display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Profile */}
          <div className="minimal-card animate-fade-in" style={{ padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
              <User size={16} color="var(--accent)" />
              <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>Profile</h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Name</label>
                <input
                  className="input-field"
                  placeholder="Your name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Email</label>
                <input
                  className="input-field"
                  type="email"
                  placeholder="your.email@iiitd.ac.in"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Google Classroom */}
          <div className="minimal-card animate-fade-in stagger-1" style={{ padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
              <CloudDownload size={16} color="var(--accent)" />
              <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>Google Classroom</h3>
            </div>

            {session?.user ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Connected account info */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 16px",
                    background: "var(--success-subtle)",
                    border: "1px solid var(--success)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  {session.user.image && (
                    <img
                      src={session.user.image}
                      alt=""
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        border: "2px solid var(--success)",
                      }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)" }}>
                      {session.user.name}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {session.user.email}
                    </div>
                  </div>
                  <CheckCircle2 size={16} color="var(--success)" />
                </div>

                {/* Sync button */}
                <button
                  className="btn-primary"
                  onClick={handleSync}
                  disabled={syncing}
                  style={{ width: "fit-content", padding: "10px 16px", fontSize: 13 }}
                >
                  {syncing ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> Syncing…
                    </>
                  ) : (
                    <>
                      <CloudDownload size={14} /> Sync Now
                    </>
                  )}
                </button>

                {/* Sync result */}
                {syncResult && (
                  <div
                    style={{
                      padding: "12px 16px",
                      background: "var(--success-subtle)",
                      border: "1px solid var(--success)",
                      borderRadius: "var(--radius-sm)",
                      fontSize: 12,
                      color: "var(--success)",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      animation: "fadeIn 0.3s ease",
                    }}
                  >
                    <CheckCircle2 size={14} style={{ flexShrink: 0 }} />
                    Last synced: {timeSince(syncResult.lastSynced)} |{" "}
                    {syncResult.coursesImported} courses · {syncResult.assignmentsSynced} assignments · {syncResult.gradesUpdated} grades updated
                  </div>
                )}

                {/* Sync error */}
                {syncError && (
                  <div
                    style={{
                      padding: "12px 16px",
                      background: "var(--danger-subtle)",
                      border: "1px solid var(--danger)",
                      borderRadius: "var(--radius-sm)",
                      fontSize: 12,
                      color: "var(--danger)",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 8,
                      animation: "fadeIn 0.3s ease",
                    }}
                  >
                    <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                    {syncError}
                  </div>
                )}

                {/* Weightage warning */}
                <div
                  style={{
                    padding: "12px 16px",
                    background: "var(--warning-subtle)",
                    border: "1px solid var(--warning)",
                    borderRadius: "var(--radius-sm)",
                    fontSize: 12,
                    color: "var(--warning)",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                  }}
                >
                  <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                  <div>
                    <strong style={{ fontWeight: 500 }}>Weightage (%) is not available from Classroom API</strong> — set it
                    manually per course after syncing.
                  </div>
                </div>

                {/* Disconnect */}
                <button
                  className="btn-danger"
                  onClick={() => signOut({ callbackUrl: "/auth/signin" })}
                  style={{ width: "fit-content", fontSize: 13, padding: "8px 16px" }}
                >
                  <LogOut size={14} /> Disconnect
                </button>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                <p style={{ marginBottom: 16 }}>
                  Sign in with Google to sync your courses and assignments directly from Google Classroom.
                </p>
                <a
                  href="/auth/signin"
                  className="btn-primary"
                  style={{ display: "inline-flex", fontSize: 13, padding: "8px 16px", textDecoration: "none" }}
                >
                  Connect Google Account
                </a>
              </div>
            )}
          </div>

          {/* Codeforces */}
          <div className="minimal-card animate-fade-in stagger-2" style={{ padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
              <Code2 size={16} color="var(--accent)" />
              <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>Codeforces Integration</h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Codeforces Handle</label>
                <input
                  className="input-field"
                  placeholder="e.g., tourist"
                  value={formData.cfHandle}
                  onChange={(e) => setFormData({ ...formData, cfHandle: e.target.value })}
                />
                <p style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 6 }}>
                  Enter your Codeforces username to fetch your rating, submissions, and contest history.
                </p>
              </div>

              <button
                className="btn-secondary"
                onClick={clearCache}
                disabled={clearingCache}
                style={{ width: "fit-content", fontSize: 12, padding: "6px 12px" }}
              >
                {clearingCache ? <RefreshCw size={12} className="animate-spin" /> : <Trash2 size={12} />}
                Clear API Cache
              </button>
            </div>
          </div>

          {/* Notifications info */}
          <div className="minimal-card animate-fade-in stagger-3" style={{ padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <Bell size={16} color="var(--accent)" />
              <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>Notifications</h3>
            </div>
            <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Reminders will appear in the Calendar page. Use the Calendar to set up academic deadlines and contest reminders with priority levels.
            </p>
          </div>

          {/* Save button */}
          <button
            className="btn-primary"
            onClick={saveSettings}
            disabled={saving || loading}
            style={{ padding: "12px 24px", fontSize: 14, width: "fit-content", fontWeight: 500 }}
          >
            {saving ? (
              <>
                <RefreshCw size={14} className="animate-spin" /> Saving...
              </>
            ) : saved ? (
              <>
                <Settings size={14} /> Saved ✓
              </>
            ) : (
              <>
                <Save size={14} /> Save Settings
              </>
            )}
          </button>
        </div>
      </main>
    </>
  );
}
