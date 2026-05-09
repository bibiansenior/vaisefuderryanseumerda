import React, { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [requires2fa, setRequires2fa] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const [, navigate] = useLocation();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Preencha todos os campos");
      return;
    }

    setError("");
    setLoading(true);
    const r = await login(username, password, otp.trim() ? otp : undefined);
    if (r.success) {
      navigate("/");
    } else if (r.requires2fa) {
      setRequires2fa(true);
      setError(r.error || "Código 2FA necessário");
    } else {
      setError(r.error || "Credenciais inválidas");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 16px", background: "var(--background)" }}>
      <div style={{ width: "100%", maxWidth: 320 }}>
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <div style={{ width: 18, height: 18, borderRadius: 3, background: "var(--foreground)", flexShrink: 0 }} />
            <span style={{ fontSize: 14, fontWeight: 600, letterSpacing: "-0.04em", color: "var(--foreground)" }}>
              outsidehub
            </span>
          </div>
          <p style={{ fontSize: 13, color: "var(--muted-foreground)" }}>
            Entre na sua conta para continuar.
          </p>
        </div>

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <label style={{ display: "block", fontSize: 12, color: "var(--muted-foreground)", marginBottom: 5 }}>
              Usuário
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="seu_usuário"
              autoComplete="username"
              autoFocus
              className="field"
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, color: "var(--muted-foreground)", marginBottom: 5 }}>
              Senha
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className="field"
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, color: "var(--muted-foreground)", marginBottom: 5 }}>
              Código 2FA
            </label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="000000"
              autoComplete="one-time-code"
              className="field"
            />
            <p style={{ fontSize: 11, color: "var(--muted-foreground)", marginTop: 4 }}>
              {requires2fa
                ? "Insira o código do seu app de autenticação para continuar."
                : "Se sua conta usar 2FA, informe o código aqui. Caso contrário, deixe em branco."}
            </p>
          </div>

          {error && (
            <p style={{ fontSize: 12, color: "var(--destructive)", marginTop: 2 }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="action action-solid"
            style={{ marginTop: 4, width: "100%", padding: "8px 12px" }}
          >
            {loading && (
              <span
                className="spin"
                style={{ width: 13, height: 13, borderRadius: "50%", border: "1.5px solid var(--primary-foreground)", borderTopColor: "transparent", display: "inline-block" }}
              />
            )}
            {loading ? (requires2fa ? "Validando…" : "Entrando…") : requires2fa ? "Entrar com 2FA" : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
