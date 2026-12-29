"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuthProfile } from "@/utils/useAuthProfile";

const NAV_ITEMS = [
  {
    href: "/admin",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
      </svg>
    ),
    label: "Dashboard",
    exact: true,
  },
  {
    href: "/admin/aprovacoes",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
    label: "Aprovações",
  },
  {
    href: "/admin/vendedores",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
    label: "Vendedores",
  },
  {
    href: "/admin/saques",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" />
      </svg>
    ),
    label: "Saques",
  },
  {
    href: "/admin/livros",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
    label: "Livros",
  },
  {
    href: "/admin/cursos",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
      </svg>
    ),
    label: "Cursos",
  },
  {
    href: "/admin/alunos",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
    label: "Alunos",
  },
  {
    href: "/admin/vendas",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
    label: "Vendas",
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { user, loading, isAdmin } = useAuthProfile();

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "#080c14", color: "#c9a84c", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-inter, sans-serif)" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "14px", fontWeight: 600 }}>Verificando permissões de administrador...</div>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div style={{ minHeight: "100vh", background: "#080c14", color: "#f0f4f8", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", fontFamily: "var(--font-inter, sans-serif)" }}>
        <div style={{ maxWidth: "420px", width: "100%", background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "20px", padding: "32px", textAlign: "center", boxShadow: "0 4px 20px rgba(0, 0, 0, 0.35)" }}>
          <div style={{ fontSize: "38px", marginBottom: "12px" }}>🔒</div>
          <h1 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "8px", color: "#f0f4f8" }}>
            Acesso Restrito ao Administrador
          </h1>
          <p style={{ fontSize: "13px", color: "#9baab8", lineHeight: 1.6, marginBottom: "24px" }}>
            {user
              ? `A conta "${user.email}" não tem permissão para aceder ao Painel Administrativo.`
              : "Entre com a sua conta de administrador para gerir o marketplace."}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {!user ? (
              <Link
                href="/entrar?redirect=/admin"
                style={{ padding: "12px 18px", borderRadius: "10px", background: "#c9a84c", color: "#0a0d14", fontWeight: 700, fontSize: "13px", textDecoration: "none" }}
              >
                Entrar como Administrador
              </Link>
            ) : (
              <Link
                href="/minha-conta"
                style={{ padding: "12px 18px", borderRadius: "10px", background: "#c9a84c", color: "#0a0d14", fontWeight: 700, fontSize: "13px", textDecoration: "none" }}
              >
                Ir para Minha Conta
              </Link>
            )}
            <Link
              href="/"
              style={{ padding: "10px 18px", borderRadius: "10px", background: "#080c14", border: "1px solid rgba(255,255,255,0.09)", color: "#9baab8", fontWeight: 600, fontSize: "13px", textDecoration: "none" }}
            >
              Voltar à Loja
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#080c14", fontFamily: "var(--font-inter, sans-serif)" }}>

      {/* ===== SIDEBAR DESKTOP (só aparece em md+) ===== */}
      <aside className="admin-sidebar-desktop" style={{
        width: collapsed ? "72px" : "260px",
        minHeight: "100vh",
        background: "#0d1320",
        borderRight: "1px solid rgba(255,255,255,0.09)",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        position: "fixed",
        top: 0,
        left: 0,
        bottom: 0,
        zIndex: 50,
        overflow: "hidden",
      }}>

        {/* Logo Area */}
        <div style={{
          padding: collapsed ? "24px 16px" : "24px 24px",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          gap: "12px",
          minHeight: "72px",
        }}>
          {!collapsed && (
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{
                width: "36px", height: "36px",
                background: "#080c14",
                border: "1px solid rgba(59, 130, 246, 0.45)",
                borderRadius: "10px",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: "800", color: "#3B82F6", fontSize: "16px", flexShrink: 0,
              }}>K</div>
              <div>
                <div style={{ color: "#FFFFFF", fontWeight: "700", fontSize: "14px", lineHeight: 1.2, letterSpacing: "0.04em" }}>
                  <span style={{ color: "#3B82F6" }}>K</span>HARINA
                </div>
                <div style={{ color: "#c9a84c", fontWeight: "600", fontSize: "11px", lineHeight: 1.2 }}>Painel Admin</div>
              </div>
            </div>
          )}
          {collapsed && (
            <div style={{
              width: "36px", height: "36px",
              background: "#080c14",
              border: "1px solid rgba(59, 130, 246, 0.45)",
              borderRadius: "10px",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: "800", color: "#3B82F6", fontSize: "16px",
            }}>K</div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            style={{
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.09)",
              color: "#9baab8",
              cursor: "pointer",
              borderRadius: "8px",
              width: "32px", height: "32px",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
              transition: "all 0.2s",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>

        {/* Nav Label */}
        {!collapsed && (
          <div style={{ padding: "20px 24px 8px", color: "#6b7280", fontSize: "10px", fontWeight: "700", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Menu Principal
          </div>
        )}

        {/* Navigation */}
        <nav style={{ flex: 1, padding: collapsed ? "16px 12px" : "8px 12px", display: "flex", flexDirection: "column", gap: "4px", overflowY: "auto" }}>
          {NAV_ITEMS.map((item) => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <div key={item.href}>
                <Link
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: collapsed ? "12px" : "11px 14px",
                    borderRadius: "10px",
                    textDecoration: "none",
                    color: isActive ? "#f0d080" : "#9baab8",
                    background: isActive ? "rgba(201,168,76,0.15)" : "transparent",
                    border: isActive ? "1px solid rgba(201,168,76,0.3)" : "1px solid transparent",
                    transition: "all 0.2s",
                    justifyContent: collapsed ? "center" : "flex-start",
                    position: "relative",
                  }}
                >
                  <span style={{ color: isActive ? "#c9a84c" : "inherit", flexShrink: 0 }}>{item.icon}</span>
                  {!collapsed && (
                    <span style={{ fontSize: "14px", fontWeight: isActive ? "700" : "500" }}>{item.label}</span>
                  )}
                  {isActive && !collapsed && (
                    <span style={{
                      marginLeft: "auto",
                      width: "6px", height: "6px",
                      background: "#c9a84c",
                      borderRadius: "50%",
                    }} />
                  )}
                </Link>

                {/* Sub-menus de Vendas */}
                {item.href === "/admin/vendas" && pathname.startsWith("/admin/vendas") && !collapsed && (
                  <div style={{
                    marginLeft: "24px",
                    marginTop: "4px",
                    marginBottom: "4px",
                    paddingLeft: "12px",
                    borderLeft: "1px solid rgba(255,255,255,0.09)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "2px",
                  }}>
                    {[
                      { href: "#metricas", icon: "📊", label: "1. Receita & Métricas" },
                      { href: "#transacoes", icon: "💳", label: "2. Transações (M-Pesa)" },
                      { href: "#pendentes", icon: "⏳", label: "3. Aprovações Pendentes" },
                      { href: "#nova-venda", icon: "➕", label: "4. Registrar Venda", accent: true },
                    ].map((sub) => (
                      <a
                        key={sub.href}
                        href={sub.href}
                        style={{
                          padding: "6px 8px",
                          fontSize: "12px",
                          color: sub.accent ? "#c9a84c" : "#9baab8",
                          textDecoration: "none",
                          borderRadius: "6px",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          fontWeight: sub.accent ? "600" : "400",
                        }}
                      >
                        <span>{sub.icon}</span>
                        <span>{sub.label}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom User Info */}
        <div style={{
          padding: collapsed ? "16px 12px" : "16px 20px",
          borderTop: "1px solid rgba(255,255,255,0.07)",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          justifyContent: collapsed ? "center" : "flex-start",
        }}>
          <div style={{
            width: "36px", height: "36px",
            background: "rgba(201,168,76,0.15)",
            border: "1px solid rgba(201,168,76,0.3)",
            borderRadius: "50%",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#f0d080", fontWeight: "700", fontSize: "14px", flexShrink: 0,
          }}>A</div>
          {!collapsed && (
            <div style={{ minWidth: 0 }}>
              <div style={{ color: "#f0f4f8", fontSize: "13px", fontWeight: "600", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user.displayName || "Administrador"}
              </div>
              <div style={{ color: "#6b7280", fontSize: "11px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user.email}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* ===== MAIN CONTENT ===== */}
      <main className="admin-main-content" style={{
        flex: 1,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}>
        {/* Top Bar */}
        <header style={{
          height: "64px",
          background: "rgba(8, 12, 20, 0.88)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(255,255,255,0.09)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 20px",
          position: "sticky",
          top: 0,
          zIndex: 40,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {/* Logo para mobile (só aparece quando a sidebar está oculta) */}
            <div className="admin-mobile-logo" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div style={{
                width: "30px", height: "30px",
                background: "#080c14",
                border: "1px solid rgba(59, 130, 246, 0.45)",
                borderRadius: "8px",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: "800", color: "#3B82F6", fontSize: "14px",
              }}>K</div>
              <span style={{ color: "#f0f4f8", fontWeight: "700", fontSize: "13px" }}>Admin</span>
            </div>
            <span className="admin-topbar-label" style={{ color: "#6b7280", fontSize: "13px" }}>Painel de</span>
            <span className="admin-topbar-label" style={{ color: "#c9a84c", fontSize: "13px", fontWeight: "700" }}>Administração</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Link href="/" target="_blank" style={{
              display: "flex", alignItems: "center", gap: "6px",
              padding: "7px 14px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: "8px",
              color: "#f0f4f8",
              fontSize: "12px",
              fontWeight: "600",
              textDecoration: "none",
              transition: "all 0.2s",
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              <span className="admin-topbar-ver-site">Ver Site</span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <div style={{ flex: 1, padding: "24px 20px", paddingBottom: "96px" }}>
          {children}
        </div>
      </main>

      {/* ===== BOTTOM NAV MOBILE ===== */}
      <nav className="admin-bottom-nav">
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`admin-bottom-nav-item ${isActive ? "admin-bottom-nav-active" : ""}`}
            >
              <span className="admin-bottom-nav-icon">{item.icon}</span>
              <span className="admin-bottom-nav-label">{item.label}</span>
              {isActive && <span className="admin-bottom-nav-dot" />}
            </Link>
          );
        })}
      </nav>

      <style>{`
        /* ===================== DESKTOP SIDEBAR ===================== */
        .admin-sidebar-desktop {
          display: flex !important;
        }
        .admin-main-content {
          margin-left: ${collapsed ? "72px" : "260px"};
          transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .admin-mobile-logo { display: none; }
        .admin-bottom-nav { display: none; }

        /* ===================== MOBILE (≤ 768px) ===================== */
        @media (max-width: 768px) {
          .admin-sidebar-desktop {
            display: none !important;
          }
          .admin-main-content {
            margin-left: 0 !important;
          }
          .admin-mobile-logo {
            display: flex !important;
          }
          .admin-topbar-label { display: none; }
          .admin-topbar-ver-site { display: none; }

          /* Bottom Nav */
          .admin-bottom-nav {
            display: flex !important;
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            z-index: 100;
            background: rgba(10, 14, 24, 0.96);
            border-top: 1px solid rgba(255,255,255,0.09);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            padding: 6px 8px env(safe-area-inset-bottom, 6px);
            justify-content: flex-start;
            align-items: flex-end;
            overflow-x: auto;
            gap: 2px;
          }

          .admin-bottom-nav-item {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 3px;
            padding: 8px 8px 4px;
            text-decoration: none;
            color: #6b7280;
            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.02em;
            border-radius: 12px;
            transition: all 0.25s ease;
            position: relative;
            min-width: 60px;
            flex-shrink: 0;
          }

          .admin-bottom-nav-active {
            color: #c9a84c !important;
          }

          .admin-bottom-nav-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 38px;
            height: 32px;
            border-radius: 10px;
            background: transparent;
            transition: all 0.25s ease;
          }

          .admin-bottom-nav-active .admin-bottom-nav-icon {
            background: rgba(201,168,76,0.15);
          }

          .admin-bottom-nav-label {
            font-size: 9.5px;
            font-weight: 600;
            white-space: nowrap;
            transition: color 0.2s;
          }

          .admin-bottom-nav-dot {
            position: absolute;
            top: 5px;
            right: 10px;
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: #c9a84c;
          }
        }
      `}</style>
    </div>
  );
}
