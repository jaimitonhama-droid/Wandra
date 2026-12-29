"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/services/firebase";

interface DashboardVenda {
  id: string;
  clienteNome?: string;
  itemTitulo?: string;
  itemTipo?: string;
  valor?: number;
  status?: string;
  data?: string;
}

const QUICK_ACTIONS = [
  { href: "/admin/aprovacoes", label: "Aprovações", icon: "✅", color: "#c9a84c" },
  { href: "/admin/vendedores", label: "Vendedores", icon: "🏪", color: "#c9a84c" },
  { href: "/admin/saques", label: "Saques", icon: "💸", color: "#c9a84c" },
  { href: "/admin/livros/novo", label: "Adicionar Livro", icon: "📚", color: "#c9a84c" },
  { href: "/admin/cursos", label: "Ver Cursos", icon: "🎥", color: "#c9a84c" },
  { href: "/admin/vendas", label: "Relatório de Vendas", icon: "📊", color: "#c9a84c" },
];

export default function AdminDashboard() {
  const [totalLivros, setTotalLivros] = useState(0);
  const [totalReceita, setTotalReceita] = useState(0);
  const [totalVendasAprovadas, setTotalVendasAprovadas] = useState(0);
  const [vendasRecentes, setVendasRecentes] = useState<DashboardVenda[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function carregarResumo() {
      try {
        const [livrosSnap, vendasSnap] = await Promise.all([
          getDocs(collection(db, "livros")),
          getDocs(collection(db, "vendas")),
        ]);
        setTotalLivros(livrosSnap.size);

        const vendasList = vendasSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as DashboardVenda[];
        vendasList.sort((a, b) => (b.data || "").localeCompare(a.data || ""));

        const aprovadas = vendasList.filter((v) => v.status === "aprovado");
        setTotalVendasAprovadas(aprovadas.length);
        setTotalReceita(aprovadas.reduce((acc, v) => acc + (Number(v.valor) || 0), 0));
        setVendasRecentes(vendasList.slice(0, 5));
      } catch (err) {
        console.error("Erro ao carregar métricas do admin:", err);
      } finally {
        setLoading(false);
      }
    }
    carregarResumo();
  }, []);

  const STATS = [
    {
      label: "Receita Aprovada",
      value: loading ? "..." : `${totalReceita.toLocaleString()} MT`,
      change: "Em tempo real",
      positive: true,
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      ),
      color: "#c9a84c",
      bg: "rgba(201,168,76,0.15)",
    },
    {
      label: "Vendas Aprovadas",
      value: loading ? "..." : String(totalVendasAprovadas),
      change: "Confirmadas",
      positive: true,
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
      color: "#f0d080",
      bg: "rgba(201,168,76,0.15)",
    },
    {
      label: "Livros & E-books",
      value: loading ? "..." : String(totalLivros),
      change: "No catálogo",
      positive: true,
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      ),
      color: "#fbbf24",
      bg: "rgba(245,158,11,0.15)",
    },
    {
      label: "Cursos Ativos",
      value: "2",
      change: "Playlists YouTube",
      positive: true,
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
        </svg>
      ),
      color: "#c9a84c",
      bg: "rgba(74,158,255,0.15)",
    },
  ];
  return (
    <div style={{ maxWidth: "1400px", margin: "0 auto" }}>

      {/* Page Header */}
      <div style={{ marginBottom: "32px" }}>
        <h1 style={{ color: "#f0f4f8", fontSize: "28px", fontWeight: "700", margin: 0, lineHeight: 1.2 }}>
          Bom dia, Administrador 👋
        </h1>
        <p style={{ color: "#9baab8", fontSize: "14px", margin: "8px 0 0" }}>
          Aqui está um resumo da sua plataforma hoje.
        </p>
      </div>

      {/* Stats Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px", marginBottom: "32px" }}>
        {STATS.map((stat) => (
          <div
            key={stat.label}
            style={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "16px",
              padding: "24px",
              position: "relative",
              overflow: "hidden",
              boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
              <div style={{ background: stat.bg, color: stat.color, padding: "10px", borderRadius: "12px", display: "flex" }}>
                {stat.icon}
              </div>
              <span style={{
                background: stat.positive ? "rgba(201,168,76,0.15)" : "rgba(239,68,68,0.15)",
                color: stat.positive ? "#f0d080" : "#fca5a5",
                fontSize: "11px", fontWeight: "600", padding: "4px 8px", borderRadius: "20px",
              }}>
                {stat.change}
              </span>
            </div>
            <div style={{ color: "#f0f4f8", fontSize: "26px", fontWeight: "800", lineHeight: 1 }}>{stat.value}</div>
            <div style={{ color: "#9baab8", fontSize: "12px", marginTop: "6px" }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "24px" }}>

        {/* Recent Sales */}
        <div style={{
          background: "#0d1320",
          border: "1px solid rgba(255,255,255,0.09)",
          borderRadius: "16px",
          overflow: "hidden",
          boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
        }}>
          <div style={{ padding: "24px 28px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 style={{ color: "#f0f4f8", fontSize: "16px", fontWeight: "700", margin: 0 }}>Vendas Recentes</h2>
              <p style={{ color: "#9baab8", fontSize: "12px", margin: "4px 0 0" }}>As últimas 5 transações</p>
            </div>
            <Link href="/admin/vendas" style={{ color: "#c9a84c", fontSize: "12px", fontWeight: "700", textDecoration: "none" }}>
              Ver todas →
            </Link>
          </div>
          <div>
            {loading ? (
              <div style={{ padding: "24px 28px", color: "#9baab8", fontSize: "13px" }}>
                Carregando vendas recentes...
              </div>
            ) : vendasRecentes.length === 0 ? (
              <div style={{ padding: "24px 28px", color: "#9baab8", fontSize: "13px" }}>
                Nenhuma venda registrada ainda.
              </div>
            ) : (
              vendasRecentes.map((sale, i) => (
                <div
                  key={sale.id}
                  style={{
                    padding: "16px 28px",
                    borderBottom: i < vendasRecentes.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none",
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                  }}
                >
                  <div style={{
                    width: "40px", height: "40px",
                    background: sale.itemTipo === "curso" ? "rgba(201,168,76,0.15)" : "#080c14",
                    border: "1px solid rgba(255,255,255,0.09)",
                    borderRadius: "10px",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "16px", flexShrink: 0,
                  }}>
                    {sale.itemTipo === "curso" ? "🎥" : "📚"}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: "#f0f4f8", fontSize: "14px", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {sale.clienteNome || "Cliente"}
                    </div>
                    <div style={{ color: "#9baab8", fontSize: "12px", marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {sale.itemTitulo || "Material Digital"}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ color: "#c9a84c", fontSize: "14px", fontWeight: "700" }}>{Number(sale.valor || 0).toLocaleString()} MT</div>
                    <div style={{ color: "#6b7280", fontSize: "11px", marginTop: "2px" }}>
                      {sale.data ? new Date(sale.data).toLocaleDateString("pt-MZ") : sale.status || ""}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>

          {/* Quick Actions */}
          <div style={{
            background: "#0d1320",
            border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: "16px",
            padding: "24px",
            boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
          }}>
            <h2 style={{ color: "#f0f4f8", fontSize: "16px", fontWeight: "700", margin: "0 0 16px" }}>Ações Rápidas</h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              {QUICK_ACTIONS.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "16px 8px",
                    background: "#080c14",
                    border: "1px solid rgba(255,255,255,0.09)",
                    borderRadius: "12px",
                    textDecoration: "none",
                    textAlign: "center",
                    transition: "all 0.2s",
                    cursor: "pointer",
                  }}
                >
                  <span style={{ fontSize: "24px" }}>{action.icon}</span>
                  <span style={{ color: "#f0f4f8", fontSize: "11px", fontWeight: "600", lineHeight: 1.3 }}>{action.label}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Platform Health */}
          <div style={{
            background: "#0d1320",
            border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: "16px",
            padding: "24px",
            boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
          }}>
            <h2 style={{ color: "#f0f4f8", fontSize: "16px", fontWeight: "700", margin: "0 0 20px" }}>Estado da Plataforma</h2>
            {[
              { label: "Base de Dados", status: "Online", ok: true },
              { label: "Armazenamento", status: "Online", ok: true },
              { label: "API YouTube", status: "Ativa", ok: true },
              { label: "UploadThing", status: "Ativo", ok: true },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <span style={{ color: "#9baab8", fontSize: "13px" }}>{item.label}</span>
                <span style={{
                  display: "flex", alignItems: "center", gap: "6px",
                  color: item.ok ? "#c9a84c" : "#fca5a5",
                  fontSize: "12px", fontWeight: "600",
                }}>
                  <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: item.ok ? "#c9a84c" : "#fca5a5", display: "inline-block" }} />
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
