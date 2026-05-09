import React from "react";
import { useLocation } from "wouter";
import {
  Activity, Zap, FileText, Inbox, Users, Bot,
  Send, Search, Download, MessageSquare, Shield, MessageCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface NavItem {
  path: string;
  label: string;
  icon: React.ElementType;
  adminOnly?: boolean;
}

const NAV: NavItem[] = [
  { path: "/feed",      label: "Feed",      icon: Activity },
  { path: "/chat",      label: "Chat",      icon: MessageCircle },
  { path: "/builders",  label: "Builders",  icon: Zap },
  { path: "/logs",      label: "Logs",      icon: FileText, adminOnly: true },
  { path: "/tempmail",  label: "TempMail",  icon: Inbox },
  { path: "/leads",     label: "Leads",     icon: Users },
  { path: "/scraper",   label: "Scraper",   icon: Bot },
  { path: "/email",     label: "Email",     icon: Send },
  { path: "/search",    label: "Search",    icon: Search },
  { path: "/downloads", label: "Downloads", icon: Download },
  { path: "/discord",   label: "Discord",   icon: MessageSquare },
];

function NavBtn({
  item, active, isOpen, onClick,
}: {
  item: NavItem; active: boolean; isOpen: boolean; onClick: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      onClick={onClick}
      title={!isOpen ? item.label : undefined}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 9,
        padding: isOpen ? "7px 12px" : "7px 0",
        justifyContent: isOpen ? "flex-start" : "center",
        fontSize: 13,
        color: active ? "var(--foreground)" : "var(--muted-foreground)",
        background: active ? "var(--accent)" : "transparent",
        borderLeft: active ? "2px solid var(--foreground)" : "2px solid transparent",
        transition: "color 100ms, background 100ms",
        textAlign: "left",
      }}
      onMouseEnter={(e) => {
        if (!active) {
          e.currentTarget.style.color = "var(--foreground)";
          e.currentTarget.style.background = "var(--accent)";
        }
      }}
      onMouseLeave={(e) => {
        if (!active) {
          e.currentTarget.style.color = "var(--muted-foreground)";
          e.currentTarget.style.background = "transparent";
        }
      }}
    >
      <Icon size={14} style={{ flexShrink: 0 }} />
      {isOpen && (
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {item.label}
        </span>
      )}
    </button>
  );
}

export default function Sidebar({
  isOpen,
  onNavigate,
}: {
  isOpen: boolean;
  onNavigate?: () => void;
}) {
  const { isAdmin } = useAuth();
  const [location, navigate] = useLocation();

  const go = (path: string) => {
    navigate(path);
    onNavigate?.();
  };

  const visible = NAV.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside
      style={{
        width: isOpen ? 192 : 44,
        flexShrink: 0,
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        transition: "width 200ms ease",
        background: "var(--background)",
        borderRight: "1px solid var(--border)",
      }}
    >
      {/* Logo */}
      <div
        style={{
          height: 44,
          display: "flex",
          alignItems: "center",
          padding: "0 12px",
          flexShrink: 0,
          borderBottom: "1px solid var(--border)",
          gap: 8,
        }}
      >
        <div style={{ width: 14, height: 14, borderRadius: 2, background: "var(--foreground)", flexShrink: 0 }} />
        {isOpen && (
          <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "-0.04em", color: "var(--foreground)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            outsidehub
          </span>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: "auto", padding: "4px 0" }}>
        {visible.map((item) => (
          <NavBtn
            key={item.path}
            item={item}
            active={location === item.path || (item.path === "/feed" && location === "/")}
            isOpen={isOpen}
            onClick={() => go(item.path)}
          />
        ))}

        {isAdmin && (
          <>
            <div style={{ height: 1, background: "var(--border)", margin: "6px 12px" }} />
            <NavBtn
              item={{ path: "/admin", label: "Admin", icon: Shield }}
              active={location === "/admin"}
              isOpen={isOpen}
              onClick={() => go("/admin")}
            />
          </>
        )}
      </nav>
    </aside>
  );
}
