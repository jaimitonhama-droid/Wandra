"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuthProfile } from "@/utils/useAuthProfile";

const VENDEDOR_NAV = [
  { href: "/vendedor", label: "Visão Geral", exact: true, icon: "📊" },
  { href: "/vendedor/produtos", label: "Livros & E-books", exact: false, icon: "📚" },
  { href: "/vendedor/cursos", label: "Vídeo-Aulas", exact: false, icon: "🎬" },
  { href: "/vendedor/vendas", label: "Vendas", exact: false, icon: "🧾" },
  { href: "/vendedor/financeiro", label: "Carteira", exact: false, icon: "💰" },
  { href: "/vendedor/perfil", label: "Perfil", exact: false, icon: "🏪" },
];

export default function VendedorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { user, loading, isVendedor, vendedorProfile } = useAuthProfile();

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#080c14",
          color: "#c9a84c",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: 600,
        }}
      >
        A carregar painel do vendedor...
      </div>
    );
  }

  if (!user) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#080c14",
          color: "#f0f4f8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            background: "#0d1320",
            border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: "20px",
            padding: "32px",
            textAlign: "center",
            boxShadow: "0 10px 28px rgba(0, 0, 0, 0.35)",
          }}
        >
          <div style={{ fontSize: "38px", marginBottom: "12px" }}>🏪</div>
          <h1 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "8px", color: "#f0f4f8" }}>
            Área Exclusiva para Vendedores
          </h1>
          <p style={{ fontSize: "13px", color: "#9baab8", lineHeight: 1.6, marginBottom: "24px" }}>
            Entre na sua conta para gerir os seus livros, vídeo-aulas, vendas e levantamentos.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <Link
              href="/entrar?redirect=/vendedor"
              style={{
                padding: "12px 18px",
                borderRadius: "10px",
                background: "#c9a84c",
                color: "#0a0d14",
                fontWeight: 700,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              Entrar na Minha Conta
            </Link>
            <Link
              href="/quero-vender"
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
                fontWeight: 600,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              Ainda não vendo — Quero Começar
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isVendedor || !vendedorProfile) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#080c14",
          color: "#f0f4f8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "440px",
            width: "100%",
            background: "#0d1320",
            border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: "20px",
            padding: "32px",
            textAlign: "center",
            boxShadow: "0 10px 28px rgba(0, 0, 0, 0.35)",
          }}
        >
          <div style={{ fontSize: "38px", marginBottom: "12px" }}>🚀</div>
          <h1 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "8px", color: "#f0f4f8" }}>
            Active a sua Conta de Vendedor
          </h1>
          <p style={{ fontSize: "13px", color: "#9baab8", lineHeight: 1.6, marginBottom: "24px" }}>
            A sua conta ({user.email}) ainda é apenas de comprador. Complete o perfil de vendedor em 1 minuto para publicar livros e cursos.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <Link
              href="/quero-vender"
              style={{
                padding: "12px 18px",
                borderRadius: "10px",
                background: "#c9a84c",
                color: "#0a0d14",
                fontWeight: 700,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              Configurar Minha Loja Grátis →
            </Link>
            <Link
              href="/minha-conta"
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#9baab8",
                fontWeight: 600,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              Voltar para Minha Conta
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#080c14" }}>
      {/* SIDEBAR DESKTOP */}
      <aside
        className="seller-sidebar-desktop"
        style={{
          width: collapsed ? "74px" : "256px",
          minHeight: "100vh",
          background: "#0d1320",
          borderRight: "1px solid rgba(255,255,255,0.09)",
          display: "flex",
          flexDirection: "column",
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 50,
          transition: "width 0.25s ease",
        }}
      >
        <div
          style={{
            padding: collapsed ? "20px 14px" : "20px 20px",
            borderBottom: "1px solid rgba(255,255,255,0.07)",
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            gap: "10px",
          }}
        >
          {!collapsed && (
            <div style={{ minWidth: 0 }}>
              <div style={{ color: "#f0f4f8", fontWeight: 700, fontSize: "14px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {vendedorProfile.nomeLoja}
              </div>
              <div style={{ color: "#c9a84c", fontWeight: 700, fontSize: "11px" }}>
                Painel do Vendedor
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            style={{
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "#9baab8",
              borderRadius: "8px",
              width: "30px",
              height: "30px",
              cursor: "pointer",
              flexShrink: 0,
            }}
            aria-label="Alternar barra lateral"
          >
            ☰
          </button>
        </div>

        <nav style={{ flex: 1, padding: "14px 10px", display: "flex", flexDirection: "column", gap: "4px" }}>
          {VENDEDOR_NAV.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: collapsed ? "center" : "flex-start",
                  gap: "10px",
                  padding: collapsed ? "11px" : "10px 14px",
                  borderRadius: "10px",
                  textDecoration: "none",
                  fontSize: "13.5px",
                  fontWeight: active ? 700 : 500,
                  color: active ? "#f0d080" : "#9baab8",
                  background: active ? "rgba(201,168,76,0.15)" : "transparent",
                  border: active ? "1px solid rgba(201,168,76,0.3)" : "1px solid transparent",
                }}
              >
                <span>{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div
          style={{
            padding: "14px 12px",
            borderTop: "1px solid rgba(255,255,255,0.07)",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          {!collapsed && (
            <>
              <Link
                href={`/autor/${vendedorProfile.slug}`}
                target="_blank"
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  background: "rgba(201,168,76,0.15)",
                  border: "1px solid rgba(201,168,76,0.3)",
                  color: "#f0d080",
                  fontSize: "12px",
                  fontWeight: 700,
                  textDecoration: "none",
                  textAlign: "center",
                }}
              >
                🌐 Ver Minha Loja Pública
              </Link>
              <Link
                href="/minha-conta"
                style={{
                  padding: "7px 12px",
                  borderRadius: "8px",
                  color: "#9baab8",
                  fontSize: "12px",
                  textDecoration: "none",
                  textAlign: "center",
                }}
              >
                📚 Minha Conta de Aluno
              </Link>
            </>
          )}
        </div>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <main
        className="seller-main-content"
        style={{ flex: 1, minHeight: "100vh", display: "flex", flexDirection: "column" }}
      >
        <header
          style={{
            height: "62px",
            background: "rgba(8, 12, 20, 0.88)",
            backdropFilter: "blur(12px)",
            borderBottom: "1px solid rgba(255,255,255,0.09)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 20px",
            position: "sticky",
            top: 0,
            zIndex: 40,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ color: "#f0f4f8", fontWeight: 700, fontSize: "14px" }}>
              🏪 {vendedorProfile.nomeLoja}
            </span>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "3px 9px",
                borderRadius: "999px",
                background:
                  vendedorProfile.status === "ativo"
                    ? "rgba(201,168,76,0.15)"
                    : vendedorProfile.status === "suspenso"
                    ? "rgba(239,68,68,0.15)"
                    : "rgba(245,158,11,0.15)",
                color:
                  vendedorProfile.status === "ativo"
                    ? "#f0d080"
                    : vendedorProfile.status === "suspenso"
                    ? "#fca5a5"
                    : "#fbbf24",
              }}
            >
              {vendedorProfile.status === "ativo"
                ? "Loja Activa"
                : vendedorProfile.status === "suspenso"
                ? "Conta Suspensa"
                : "Aguardando Aprovação"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Link
              href={`/autor/${vendedorProfile.slug}`}
              style={{
                padding: "6px 12px",
                borderRadius: "8px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.12)",
                color: "#f0f4f8",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Vitrine
            </Link>
            <Link
              href="/"
              style={{
                padding: "6px 12px",
                borderRadius: "8px",
                background: "rgba(201,168,76,0.15)",
                color: "#f0d080",
                fontSize: "12px",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Loja Principal
            </Link>
          </div>
        </header>

        {vendedorProfile.status !== "ativo" && (
          <div
            style={{
              margin: "16px 20px 0",
              padding: "12px 16px",
              borderRadius: "12px",
              background:
                vendedorProfile.status === "suspenso" ? "rgba(239,68,68,0.12)" : "rgba(245,158,11,0.12)",
              border:
                vendedorProfile.status === "suspenso"
                  ? "1px solid rgba(239,68,68,0.35)"
                  : "1px solid rgba(245,158,11,0.35)",
              color: vendedorProfile.status === "suspenso" ? "#fca5a5" : "#fbbf24",
              fontSize: "13px",
            }}
          >
            {vendedorProfile.status === "suspenso"
              ? "A sua conta de vendedor está suspensa pela administração. Os seus novos envios não serão aprovados até regularização."
              : "O seu cadastro de vendedor está em análise pela administração. Já pode preparar os seus rascunhos ou enviar obras para moderação."}
          </div>
        )}

        <div style={{ flex: 1, padding: "22px 20px 96px", maxWidth: "1200px", width: "100%" }}>
          {children}
        </div>
      </main>

      {/* MOBILE BOTTOM NAV */}
      <nav className="seller-bottom-nav">
        {VENDEDOR_NAV.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`seller-bottom-item ${active ? "active" : ""}`}
            >
              <span style={{ fontSize: "16px" }}>{item.icon}</span>
              <span style={{ fontSize: "9.5px", fontWeight: 600 }}>
                {item.label.split(" ")[0]}
              </span>
            </Link>
          );
        })}
      </nav>

      <style>{`
        .seller-main-content {
          margin-left: ${collapsed ? "74px" : "256px"};
          transition: margin-left 0.25s ease;
        }
        .seller-bottom-nav { display: none; }
        @media (max-width: 768px) {
          .seller-sidebar-desktop { display: none !important; }
          .seller-main-content { margin-left: 0 !important; }
          .seller-bottom-nav {
            display: flex !important;
            position: fixed;
            bottom: 0; left: 0; right: 0; z-index: 100;
            background: rgba(10, 14, 24, 0.96);
            border-top: 1px solid rgba(255,255,255,0.09);
            padding: 6px 4px env(safe-area-inset-bottom, 6px);
            justify-content: space-around;
          }
          .seller-bottom-item {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 2px;
            padding: 6px 8px;
            text-decoration: none;
            color: #9baab8;
            border-radius: 10px;
          }
          .seller-bottom-item.active {
            color: #f0d080;
            background: rgba(201,168,76,0.15);
            font-weight: 700;
          }
        }
      `}</style>
    </div>
  );
}
