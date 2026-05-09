import React, { useState, useEffect, useRef } from "react";
import { Moon, Sun, Bell, User, LogOut, Settings, ChevronDown, Menu, X } from "lucide-react";
import { useLocation } from "wouter";
import Sidebar from "./Sidebar";
import RightSidebar from "./RightSidebar";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";

function useBreakpoint() {
  const [w, setW] = useState(typeof window !== "undefined" ? window.innerWidth : 1280);
  useEffect(() => {
    const handler = () => setW(window.innerWidth);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return { isMobile: w < 768, isTablet: w >= 768 && w < 1024, isDesktop: w >= 1024 };
}

const hdrBtn: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "6px",
  borderRadius: "var(--radius)",
  background: "transparent",
  border: "none",
  cursor: "pointer",
  color: "var(--muted-foreground)",
  transition: "color 120ms, background 120ms",
};

const menuItem: React.CSSProperties = {
  width: "100%",
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "7px 12px",
  fontSize: 13,
  color: "var(--foreground)",
  background: "transparent",
  border: "none",
  cursor: "pointer",
  textAlign: "left",
  transition: "background 120ms",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  const { isMobile, isTablet } = useBreakpoint();

  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotif, setShowNotif] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const [notifOn, setNotifOn] = useState(() => localStorage.getItem("notif_enabled") !== "false");

  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const [, navigate] = useLocation();
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isMobile) setSidebarOpen(false);
    else if (!isTablet) setSidebarOpen(true);
  }, [isMobile, isTablet]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const load = () => api.get("/notifications").then((r) => setNotifications(r.data)).catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [isAuthenticated]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotif(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setShowUser(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggleNotif = () => {
    const next = !notifOn;
    setNotifOn(next);
    localStorage.setItem("notif_enabled", String(next));
  };

  const handleMenuToggle = () => {
    setSidebarOpen((v) => !v);
  };

  const closeSidebarOnMobile = () => {
    if (isMobile) setSidebarOpen(false);
  };

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: "var(--background)", color: "var(--foreground)", position: "relative" }}>

      {/* Mobile overlay backdrop */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 40,
            backdropFilter: "blur(2px)",
          }}
        />
      )}

      {/* Sidebar — fixed on mobile, normal on desktop */}
      <div
        style={{
          position: isMobile ? "fixed" : "relative",
          top: 0,
          left: 0,
          height: "100vh",
          zIndex: isMobile ? 50 : "auto",
          transform: isMobile && !sidebarOpen ? "translateX(-100%)" : "translateX(0)",
          transition: "transform 220ms ease",
          flexShrink: 0,
        }}
      >
        <Sidebar
          isOpen={isMobile ? true : sidebarOpen}
          onNavigate={closeSidebarOnMobile}
        />
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
        {/* Header */}
        <header
          style={{
            height: 44,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 12px",
            flexShrink: 0,
            borderBottom: "1px solid var(--border)",
            background: "var(--background)",
            position: "relative",
          }}
        >
          <button
            onClick={handleMenuToggle}
            style={hdrBtn}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--accent)"; e.currentTarget.style.color = "var(--foreground)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--muted-foreground)"; }}
          >
            {isMobile && sidebarOpen ? <X size={15} /> : <Menu size={15} />}
          </button>

          {/* Wordmark */}
          <div style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 16, height: 16, borderRadius: 3, background: "var(--foreground)", flexShrink: 0 }} />
            <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "-0.04em", color: "var(--foreground)" }}>
              outsidehub
            </span>
          </div>

          {/* Right actions */}
          <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
            <button
              onClick={toggleTheme}
              style={hdrBtn}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--accent)"; e.currentTarget.style.color = "var(--foreground)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--muted-foreground)"; }}
            >
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            </button>

            {/* Bell */}
            <div style={{ position: "relative" }} ref={notifRef}>
              <button
                onClick={() => { setShowNotif(!showNotif); setShowUser(false); }}
                style={{ ...hdrBtn, position: "relative" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--accent)"; e.currentTarget.style.color = "var(--foreground)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--muted-foreground)"; }}
              >
                <Bell size={14} />
                {notifications.length > 0 && notifOn && (
                  <span style={{ position: "absolute", top: 6, right: 6, width: 6, height: 6, borderRadius: "50%", background: "var(--destructive)" }} />
                )}
              </button>

              {showNotif && (
                <div style={{
                  position: "absolute",
                  right: 0,
                  top: 38,
                  width: isMobile ? "calc(100vw - 24px)" : 280,
                  maxWidth: 320,
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                  zIndex: 50,
                  overflow: "hidden",
                }}>
                  <div style={{ padding: "10px 12px", borderBottom: "1px solid var(--border)" }}>
                    <span style={{ fontSize: 12, fontWeight: 500, color: "var(--muted-foreground)" }}>Notificações</span>
                  </div>
                  <div style={{ maxHeight: 280, overflowY: "auto" }}>
                    {notifications.length > 0 ? notifications.map((n: any) => (
                      <div key={n.id} style={{ padding: "10px 12px", borderBottom: "1px solid var(--border)" }}>
                        <p style={{ fontSize: 13, fontWeight: 500, color: "var(--foreground)" }}>{n.title}</p>
                        <p style={{ fontSize: 12, marginTop: 2, color: "var(--muted-foreground)" }}>{n.message}</p>
                      </div>
                    )) : (
                      <div style={{ padding: "24px 12px", textAlign: "center" }}>
                        <p style={{ fontSize: 12, color: "var(--muted-foreground)" }}>Nenhuma notificação</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User */}
            <div style={{ position: "relative", marginLeft: 2 }} ref={userRef}>
              <button
                onClick={() => { setShowUser(!showUser); setShowNotif(false); }}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 6px", background: "transparent", border: "none", cursor: "pointer", borderRadius: "var(--radius)", transition: "background 120ms" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: "var(--accent)", color: "var(--foreground)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600, flexShrink: 0, overflow: "hidden" }}>
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    user?.name?.charAt(0).toUpperCase()
                  )}
                </div>
                {!isMobile && <ChevronDown size={11} style={{ color: "var(--muted-foreground)" }} />}
              </button>

              {showUser && (
                <div style={{
                  position: "absolute",
                  right: 0,
                  top: 38,
                  width: 208,
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                  zIndex: 50,
                  overflow: "hidden",
                }}>
                  <div style={{ padding: "10px 12px", borderBottom: "1px solid var(--border)" }}>
                    <p style={{ fontSize: 13, fontWeight: 500, color: "var(--foreground)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.name}</p>
                    <p style={{ fontSize: 11, marginTop: 2, color: "var(--muted-foreground)" }}>{user?.role === "admin" ? "Admin" : "Membro"}</p>
                  </div>

                  <div style={{ padding: "4px 0" }}>
                    <button style={menuItem} onClick={() => { setShowUser(false); navigate("/profile"); }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                      <User size={13} style={{ color: "var(--muted-foreground)", flexShrink: 0 }} />
                      Meu Perfil
                    </button>

                    <button style={menuItem} onClick={() => { setShowUser(false); navigate("/privacy"); }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                      <Settings size={13} style={{ color: "var(--muted-foreground)", flexShrink: 0 }} />
                      Privacidade
                    </button>

                    <button style={{ ...menuItem, justifyContent: "space-between" }} onClick={toggleNotif}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Bell size={13} style={{ color: "var(--muted-foreground)", flexShrink: 0 }} />
                        Notificações
                      </div>
                      <div style={{ width: 28, height: 16, borderRadius: 8, background: notifOn ? "var(--foreground)" : "var(--border)", position: "relative", flexShrink: 0, transition: "background 200ms" }}>
                        <div style={{ position: "absolute", top: 2, left: notifOn ? 12 : 2, width: 12, height: 12, borderRadius: "50%", background: notifOn ? "var(--background)" : "var(--muted-foreground)", transition: "left 200ms" }} />
                      </div>
                    </button>
                  </div>

                  <div style={{ borderTop: "1px solid var(--border)" }} />

                  <div style={{ padding: "4px 0" }}>
                    <button style={{ ...menuItem, color: "var(--destructive)" }}
                      onClick={() => { setShowUser(false); logout(); }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                      <LogOut size={13} style={{ flexShrink: 0 }} />
                      Sair
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main style={{ flex: 1, overflowY: "auto" }}>
          <div style={{ padding: isMobile ? "16px 12px" : 20, maxWidth: 1280, margin: "0 auto" }}>
            {children}
          </div>
        </main>
      </div>

      {/* Right sidebar — hidden on mobile and tablet */}
      {!isMobile && !isTablet && <RightSidebar />}
    </div>
  );
}
