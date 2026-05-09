import React, { useState, useEffect } from "react";
import { Users, Bell, Power, Plus, Trash2, Shield, CheckCircle, AlertCircle, X, Award, BarChart3, MessageSquare, FileText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { toast } from "sonner";

// ── Types ─────────────────────────────────────────────────
interface UserRow {
  id: string;
  name: string;
  username: string;
  email: string;
  role: "admin" | "user";
  badges: { id: string; name: string; icon: string }[];
  createdAt: string;
}

interface MaintenanceItem {
  id: string;
  name: string;
  status: "online" | "maintenance";
  icon: string;
}

interface Stats {
  totalUsers: number;
  totalPosts: number;
  totalLeads: number;
  totalMessages: number;
}

// ── Shared input style ────────────────────────────────────
const inp =
  "w-full px-3 py-2 text-[13px] rounded outline-none transition-all";
const inpStyle = {
  background: "var(--input)",
  border: "1px solid var(--border)",
  color: "var(--foreground)",
};
const inpFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
  e.currentTarget.style.borderColor = "var(--foreground)";
};
const inpBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
  e.currentTarget.style.borderColor = "var(--border)";
};

// ── Section wrapper ───────────────────────────────────────
function Section({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div
      className="rounded p-5"
      style={{ background: "var(--card)", border: "1px solid var(--border)" }}
    >
      <div className="flex items-center gap-2 mb-4">
        <Icon size={14} style={{ color: "var(--muted-foreground)" }} />
        <span className="text-[13px] font-semibold" style={{ color: "var(--foreground)" }}>
          {title}
        </span>
      </div>
      {children}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────
export default function AdminPanel() {
  const { user: me, isAdmin } = useAuth();

  const [users, setUsers] = useState<UserRow[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  // create user form
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", role: "user" as "admin" | "user" });
  const [creating, setCreating] = useState(false);

  // notification
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMsg, setNotifMsg] = useState("");
  const [sendingNotif, setSendingNotif] = useState(false);

  // badge modal
  const [badgeTarget, setBadgeTarget] = useState<UserRow | null>(null);
  const [badgeName, setBadgeName] = useState("");
  const [badgeIcon, setBadgeIcon] = useState("⭐");

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([
      api.get("/users").then((r) => setUsers(r.data)),
      api.get("/admin/settings").then((r) => setMaintenance(r.data.maintenance || [])),
      api.get("/admin/stats").then((r) => setStats(r.data)),
    ])
      .catch(() => toast.error("Erro ao carregar painel"))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Shield size={32} style={{ color: "var(--muted-foreground)", margin: "0 auto 12px" }} />
          <p className="text-[15px] font-semibold" style={{ color: "var(--foreground)" }}>Acesso negado</p>
          <p className="text-[13px] mt-1" style={{ color: "var(--muted-foreground)" }}>Apenas administradores</p>
        </div>
      </div>
    );
  }

  // ── Handlers ──
  const createUser = async () => {
    if (!form.username || !form.password) {
      toast.error("Preencha usuário e senha");
      return;
    }
    setCreating(true);
    try {
      const payload = {
        username: form.username.trim(),
        password: form.password,
        role: form.role,
      };
      const res = await api.post("/users", payload);
      setUsers((p) => [...p, res.data]);
      setForm({ username: "", password: "", role: "user" });
      setShowForm(false);
      toast.success(`Usuário "${res.data.username}" criado`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Erro ao criar usuário");
    } finally {
      setCreating(false);
    }
  };

  const deleteUser = async (id: string) => {
    if (id === me?.id) { toast.error("Não pode deletar sua própria conta"); return; }
    try {
      await api.delete(`/users/${id}`);
      setUsers((p) => p.filter((u) => u.id !== id));
      toast.success("Usuário removido");
    } catch { toast.error("Erro ao remover"); }
  };

  const changeRole = async (id: string, role: "admin" | "user") => {
    try {
      const res = await api.put(`/users/${id}/role`, { role });
      setUsers((p) => p.map((u) => (u.id === id ? res.data : u)));
      toast.success("Cargo atualizado");
    } catch { toast.error("Erro ao atualizar cargo"); }
  };

  const toggleMaintenance = async (id: string) => {
    try {
      const res = await api.put(`/admin/maintenance/${id}`);
      setMaintenance((p) => p.map((m) => (m.id === id ? res.data : m)));
      window.dispatchEvent(new Event("maintenanceUpdated"));
    } catch { toast.error("Erro"); }
  };

  const sendNotif = async () => {
    if (!notifTitle || !notifMsg) { toast.error("Preencha título e mensagem"); return; }
    setSendingNotif(true);
    try {
      await api.post("/admin/notifications", { title: notifTitle, message: notifMsg });
      setNotifTitle(""); setNotifMsg("");
      toast.success("Notificação enviada");
    } catch { toast.error("Erro ao enviar"); }
    finally { setSendingNotif(false); }
  };

  const addBadge = async () => {
    if (!badgeTarget || !badgeName) { toast.error("Nome obrigatório"); return; }
    try {
      const res = await api.post(`/users/${badgeTarget.id}/badges`, { name: badgeName, icon: badgeIcon });
      setUsers((p) => p.map((u) => (u.id === badgeTarget.id ? res.data : u)));
      setBadgeName(""); setBadgeIcon("⭐"); setBadgeTarget(null);
      toast.success("Badge adicionada");
    } catch (err: any) { toast.error(err.response?.data?.error || "Erro"); }
  };

  const removeBadge = async (userId: string, badgeId: string) => {
    try {
      const res = await api.delete(`/users/${userId}/badges/${badgeId}`);
      setUsers((p) => p.map((u) => (u.id === userId ? res.data : u)));
      toast.success("Badge removida");
    } catch { toast.error("Erro"); }
  };

  // ── Render ──
  return (
    <div className="space-y-4 pb-10 max-w-4xl">
      <div>
        <h1 className="text-[18px] font-semibold" style={{ color: "var(--foreground)", letterSpacing: "-0.03em" }}>
          Admin
        </h1>
        <p className="text-[13px] mt-0.5" style={{ color: "var(--muted-foreground)" }}>
          Gerencie usuários, módulos e notificações
        </p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Usuários", value: stats.totalUsers, icon: Users },
            { label: "Posts", value: stats.totalPosts, icon: MessageSquare },
            { label: "Leads", value: stats.totalLeads, icon: BarChart3 },
            { label: "Mensagens", value: stats.totalMessages, icon: FileText },
          ].map((s) => (
            <div key={s.label} className="rounded p-4" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>{s.label}</span>
                <s.icon size={13} style={{ color: "var(--muted-foreground)" }} />
              </div>
              <p className="text-[22px] font-semibold" style={{ color: "var(--foreground)", letterSpacing: "-0.03em" }}>
                {s.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Maintenance */}
      <Section title="Módulos" icon={Power}>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {maintenance.map((item) => (
            <button
              key={item.id}
              onClick={() => toggleMaintenance(item.id)}
              className="flex items-center gap-2.5 p-3 rounded text-left transition-colors"
              style={{
                background: "var(--background)",
                border: `1px solid ${item.status === "online" ? "rgba(34,197,94,0.2)" : "rgba(234,179,8,0.2)"}`,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "var(--background)")}
            >
              <span className="text-base">{item.icon}</span>
              <div>
                <p className="text-[13px] font-medium" style={{ color: "var(--foreground)" }}>{item.name}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  {item.status === "online"
                    ? <CheckCircle size={10} style={{ color: "#22c55e" }} />
                    : <AlertCircle size={10} style={{ color: "#eab308" }} />}
                  <span className="text-[11px]" style={{ color: item.status === "online" ? "#22c55e" : "#eab308" }}>
                    {item.status === "online" ? "Online" : "Manutenção"}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </Section>

      {/* Notification */}
      <Section title="Enviar Notificação" icon={Bell}>
        <div className="space-y-2">
          <input
            className={inp}
            style={inpStyle}
            placeholder="Título"
            value={notifTitle}
            onChange={(e) => setNotifTitle(e.target.value)}
            onFocus={inpFocus}
            onBlur={inpBlur}
          />
          <textarea
            className={`${inp} resize-none`}
            style={inpStyle}
            placeholder="Mensagem"
            rows={3}
            value={notifMsg}
            onChange={(e) => setNotifMsg(e.target.value)}
            onFocus={inpFocus as any}
            onBlur={inpBlur as any}
          />
          <button
            onClick={sendNotif}
            disabled={sendingNotif}
            className="action action-solid"
            style={{ opacity: sendingNotif ? 0.5 : 1 }}
          >
            {sendingNotif ? "Enviando…" : "Enviar"}
          </button>
        </div>
      </Section>

      {/* Users */}
      <Section title={`Usuários (${users.length})`} icon={Users}>
        {/* Create button */}
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setShowForm(!showForm)}
            className="action action-solid"
            style={{ display: "flex", alignItems: "center", gap: 5 }}
          >
            <Plus size={13} />
            Novo Usuário
          </button>
        </div>

        {/* Create form */}
        {showForm && (
          <div
            className="rounded p-4 mb-4 space-y-2"
            style={{ background: "var(--background)", border: "1px solid var(--border)" }}
          >
            <p className="text-[12px] font-semibold mb-2" style={{ color: "var(--muted-foreground)" }}>
              CRIAR USUÁRIO
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input className={inp} style={inpStyle} placeholder="Username *"
                value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })}
                onFocus={inpFocus} onBlur={inpBlur} />
              <input className={inp} style={inpStyle} placeholder="Senha *" type="password"
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                onFocus={inpFocus} onBlur={inpBlur} />
              <select
                className={`${inp} col-span-2`}
                style={inpStyle}
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as "admin" | "user" })}
                onFocus={inpFocus} onBlur={inpBlur}
              >
                <option value="user">Usuário Regular</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={createUser} disabled={creating} className="action action-solid">
                {creating ? "Criando…" : "Criar Usuário"}
              </button>
              <button onClick={() => setShowForm(false)} className="action action-outline">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* List */}
        <div className="space-y-1.5">
          {loading ? (
            [1, 2].map((i) => (
              <div key={i} className="h-12 rounded animate-pulse" style={{ background: "var(--accent)" }} />
            ))
          ) : users.length === 0 ? (
            <p className="text-[13px] py-4 text-center" style={{ color: "var(--muted-foreground)" }}>
              Nenhum usuário
            </p>
          ) : (
            users.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-3 px-3 py-2.5 rounded"
                style={{
                  background: u.role === "admin" ? "var(--accent)" : "var(--background)",
                  border: "1px solid var(--border)",
                }}
              >
                {/* Avatar */}
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-semibold flex-shrink-0"
                  style={{ background: "var(--muted)", color: "var(--foreground)" }}
                >
                  {u.name.charAt(0).toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-medium truncate" style={{ color: "var(--foreground)" }}>
                      {u.name}
                    </span>
                    {u.role === "admin" && (
                      <Shield size={11} style={{ color: "var(--muted-foreground)", flexShrink: 0 }} />
                    )}
                  </div>
                  <span className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>
                    @{u.username} · {u.email}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <select
                    value={u.role}
                    onChange={(e) => changeRole(u.id, e.target.value as "admin" | "user")}
                    className="text-[12px] px-2 py-1 rounded outline-none"
                    style={{ background: "var(--muted)", border: "1px solid var(--border)", color: "var(--foreground)" }}
                  >
                    <option value="user">Usuário</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    onClick={() => setBadgeTarget(u)}
                    className="p-1.5 rounded transition-colors"
                    style={{ color: "var(--muted-foreground)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "var(--foreground)")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted-foreground)")}
                    title="Badges"
                  >
                    <Award size={14} />
                  </button>
                  {u.id !== me?.id && (
                    <button
                      onClick={() => deleteUser(u.id)}
                      className="p-1.5 rounded transition-colors"
                      style={{ color: "var(--muted-foreground)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--destructive)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted-foreground)")}
                      title="Remover"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Section>

      {/* Badge modal */}
      {badgeTarget && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setBadgeTarget(null); }}
        >
          <div
            className="w-full max-w-sm rounded p-5"
            style={{ background: "var(--popover)", border: "1px solid var(--border)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-[13px] font-semibold" style={{ color: "var(--foreground)" }}>
                Badges — {badgeTarget.name}
              </span>
              <button onClick={() => setBadgeTarget(null)} style={{ color: "var(--muted-foreground)" }}>
                <X size={15} />
              </button>
            </div>

            {/* Existing */}
            {badgeTarget.badges.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {badgeTarget.badges.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px]"
                    style={{ background: "var(--accent)", border: "1px solid var(--border)", color: "var(--foreground)" }}
                  >
                    <span>{b.icon}</span>
                    <span>{b.name}</span>
                    <button
                      onClick={() => removeBadge(badgeTarget.id, b.id)}
                      className="ml-0.5"
                      style={{ color: "var(--muted-foreground)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--destructive)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted-foreground)")}
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <input className={inp} style={inpStyle} placeholder="Nome da badge"
                value={badgeName} onChange={(e) => setBadgeName(e.target.value)}
                onFocus={inpFocus} onBlur={inpBlur} />
              <input className={inp} style={inpStyle} placeholder="Emoji" maxLength={2}
                value={badgeIcon} onChange={(e) => setBadgeIcon(e.target.value)}
                onFocus={inpFocus} onBlur={inpBlur} />
              <button onClick={addBadge} className="action action-solid w-full">
                Adicionar Badge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
