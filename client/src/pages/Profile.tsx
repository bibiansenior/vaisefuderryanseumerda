import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import QRCode from "react-qr-code";
import { Upload, Save } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { toast } from "sonner";
import Avatar from "@/components/Avatar";

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const [, navigate] = useLocation();
  const [name, setName] = useState(user?.name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatar, setAvatar] = useState(user?.avatar ?? "");
  const [saving, setSaving] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorSetupSecret, setTwoFactorSetupSecret] = useState("");
  const [twoFactorOtpauthUrl, setTwoFactorOtpauthUrl] = useState("");
  const [twoFactorOtp, setTwoFactorOtp] = useState("");
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const [twoFactorMessage, setTwoFactorMessage] = useState("");

  if (!user) return null;

  const uploadAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 2_000_000) { toast.error("Máximo 2MB"); return; }
    const r = new FileReader();
    r.onload = (ev) => setAvatar(ev.target?.result as string);
    r.readAsDataURL(f);
  };

  const loadTwoFactorStatus = async () => {
    try {
      const res = await api.get("/auth/2fa/status");
      setTwoFactorEnabled(Boolean(res.data.twoFactorEnabled));
    } catch {
      setTwoFactorEnabled(false);
    }
  };

  useEffect(() => {
    loadTwoFactorStatus();
  }, []);

  const startTwoFactorSetup = async () => {
    setTwoFactorLoading(true);
    try {
      const res = await api.post("/auth/2fa/setup");
      setTwoFactorSetupSecret(res.data.secret);
      setTwoFactorOtpauthUrl(res.data.otpauthUrl || "");
      setTwoFactorMessage("Use um app de autenticação e insira o código mostrado abaixo.");
    } catch {
      toast.error("Erro ao iniciar 2FA");
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const confirmTwoFactor = async () => {
    if (!twoFactorOtp.trim()) {
      toast.error("Digite o código 2FA");
      return;
    }
    setTwoFactorLoading(true);
    try {
      await api.post("/auth/2fa/confirm", { otp: twoFactorOtp });
      setTwoFactorEnabled(true);
      setTwoFactorSetupSecret("");
      setTwoFactorOtp("");
      setTwoFactorMessage("");
      toast.success("2FA ativado. Faça logout e entre novamente para exigir o código.");
      logout();
      navigate("/login");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Erro ao confirmar 2FA");
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const disableTwoFactor = async () => {
    const password = window.prompt("Digite sua senha para desativar o 2FA");
    if (!password) return;
    setTwoFactorLoading(true);
    try {
      await api.post("/auth/2fa/disable", { password });
      setTwoFactorEnabled(false);
      setTwoFactorSetupSecret("");
      setTwoFactorOtp("");
      setTwoFactorMessage("");
      toast.success("2FA desativado");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Erro ao desativar 2FA");
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await updateProfile({ name, bio, avatar });
      toast.success("Perfil atualizado");
    } catch {
      toast.error("Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  const row = (label: string, content: React.ReactNode) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{label}</label>
      {content}
    </div>
  );

  return (
    <div style={{ maxWidth: 440, margin: "0 auto", display: "flex", flexDirection: "column", gap: 12 }}>
      <div>
        <h1 className="page-title">Perfil</h1>
        <p className="page-sub">Personalize sua conta</p>
      </div>

      <div className="surface" style={{ padding: 16 }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", marginBottom: 12, letterSpacing: "0.04em", textTransform: "uppercase" }}>Foto</p>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Avatar name={name} src={avatar || undefined} size={48} />
          <div>
            <label className="action action-outline" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>
              <Upload size={12} />
              Alterar foto
              <input type="file" accept="image/*" onChange={uploadAvatar} style={{ display: "none" }} />
            </label>
            <p style={{ fontSize: 11, color: "var(--muted-foreground)", marginTop: 5 }}>PNG, JPG. Máx 2MB.</p>
          </div>
        </div>
      </div>

      <div className="surface" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", letterSpacing: "0.04em", textTransform: "uppercase" }}>Informações</p>
        {row("Nome", (
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
        ))}
        {row("Bio", (
          <textarea
            className="field"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Conte algo sobre você…"
            rows={3}
            style={{ resize: "none" }}
          />
        ))}
        {row("Username", (
          <input className="field" value={user.username} disabled />
        ))}
        {row("Email", (
          <input className="field" value={user.email} disabled />
        ))}
        {row("Cargo", (
          <input className="field" value={user.role === "admin" ? "Administrador" : "Usuário"} disabled />
        ))}
      </div>

      <div className="surface" style={{ padding: 16, marginTop: 16 }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", marginBottom: 10, letterSpacing: "0.04em", textTransform: "uppercase" }}>Autenticação de dois fatores</p>
        <p style={{ fontSize: 13, color: "var(--foreground)", marginBottom: 12 }}>
          {twoFactorEnabled ? "2FA está ativo para sua conta." : "Proteja sua conta com código de autenticação."}
        </p>
        {twoFactorSetupSecret ? (
          <div style={{ display: "grid", gap: 10 }}>
            {twoFactorOtpauthUrl && (
              <div style={{ display: "flex", justifyContent: "center", padding: 16, borderRadius: 16, background: "var(--background)" }}>
                <QRCode value={twoFactorOtpauthUrl} size={180} />
              </div>
            )}
            <div style={{ padding: 12, border: "1px solid var(--border)", borderRadius: 12, background: "var(--background)" }}>
              <p style={{ fontSize: 12, color: "var(--muted-foreground)", marginBottom: 6 }}>Código secreto</p>
              <p style={{ fontSize: 14, fontWeight: 600, wordBreak: "break-all" }}>{twoFactorSetupSecret}</p>
            </div>
            <input
              className="field"
              placeholder="Código 2FA"
              value={twoFactorOtp}
              onChange={(e) => setTwoFactorOtp(e.target.value)}
            />
            <button onClick={confirmTwoFactor} disabled={twoFactorLoading} className="action action-solid">
              {twoFactorLoading ? "Confirmando…" : "Confirmar 2FA"}
            </button>
            <p style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{twoFactorMessage}</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <button onClick={startTwoFactorSetup} disabled={twoFactorLoading} className="action action-solid">
              {twoFactorLoading ? "Carregando…" : twoFactorEnabled ? "Reconfigurar 2FA" : "Ativar 2FA"}
            </button>
            {twoFactorEnabled && (
              <button onClick={disableTwoFactor} disabled={twoFactorLoading} className="action action-ghost">
                Desativar 2FA
              </button>
            )}
          </div>
        )}
      </div>

      {user.badges.length > 0 && (
        <div className="surface" style={{ padding: 16 }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", marginBottom: 10, letterSpacing: "0.04em", textTransform: "uppercase" }}>Badges</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {user.badges.map((b) => (
              <div
                key={b.id}
                style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 9px", background: "var(--accent)", border: "1px solid var(--border)", borderRadius: 999, fontSize: 12, color: "var(--foreground)" }}
              >
                {b.image ? <img src={b.image} alt={b.name} style={{ width: 13, height: 13, borderRadius: "50%" }} /> : <span>{b.icon}</span>}
                {b.name}
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={save}
        disabled={saving}
        className="action action-solid"
        style={{ width: "100%", padding: "8px 12px" }}
      >
        {saving ? (
          <span className="spin" style={{ width: 13, height: 13, borderRadius: "50%", border: "1.5px solid var(--primary-foreground)", borderTopColor: "transparent", display: "inline-block" }} />
        ) : (
          <Save size={13} />
        )}
        {saving ? "Salvando…" : "Salvar"}
      </button>
    </div>
  );
}
