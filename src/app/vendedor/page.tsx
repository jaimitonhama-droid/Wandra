"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "@/services/firebase";
import { DEFAULT_MARKETPLACE_CONFIG } from "@/utils/authRoles";
import {
  calcularResumoCarteira,
  formatarDataMz,
  maskEmail,
  SaqueItem,
  VendaMarketplace,
} from "@/utils/marketplace";
import { useAuthProfile } from "@/utils/useAuthProfile";

export default function VendedorDashboardPage() {
  const { user, vendedorProfile } = useAuthProfile();
  const [loading, setLoading] = useState(true);
  const [vendas, setVendas] = useState<VendaMarketplace[]>([]);
  const [saques, setSaques] = useState<SaqueItem[]>([]);
  const [totalProdutos, setTotalProdutos] = useState(0);
  const [totalCursos, setTotalCursos] = useState(0);
  const [garantiaDias, setGarantiaDias] = useState(DEFAULT_MARKETPLACE_CONFIG.garantiaDias);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const [vendasSnap, saquesSnap, livrosSnap, cursosSnap, cfgSnap] = await Promise.all([
          getDocs(query(collection(db, "vendas"), where("vendedorId", "==", user.uid))),
          getDocs(query(collection(db, "saques"), where("vendedorId", "==", user.uid))),
          getDocs(query(collection(db, "livros"), where("vendedorId", "==", user.uid))),
          getDocs(query(collection(db, "cursos"), where("vendedorId", "==", user.uid))),
          getDoc(doc(db, "config", "marketplace")).catch(() => null),
        ]);

        if (!active) return;

        const vendasList = vendasSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<VendaMarketplace, "id">) }))
          .sort((a, b) => (b.data || "").localeCompare(a.data || ""));

        const saquesList = saquesSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SaqueItem, "id">) }))
          .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));

        setVendas(vendasList);
        setSaques(saquesList);
        setTotalProdutos(livrosSnap.size);
        setTotalCursos(cursosSnap.size);

        if (cfgSnap?.exists() && typeof cfgSnap.data().garantiaDias === "number") {
          setGarantiaDias(cfgSnap.data().garantiaDias);
        }
      } catch (err) {
        console.error("Erro ao carregar resumo do vendedor:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const carteira = calcularResumoCarteira(vendas, saques, garantiaDias);
  const vendasAprovadas = vendas.filter((v) => v.status === "aprovado");
  const storefrontUrl =
    typeof window !== "undefined" && vendedorProfile
      ? `${window.location.origin}/autor/${vendedorProfile.slug}`
      : `/autor/${vendedorProfile?.slug || ""}`;

  const handleCopyStoreLink = async () => {
    try {
      await navigator.clipboard.writeText(storefrontUrl);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // ignore
    }
  };

  if (loading) {
    return <p style={{ color: "#9baab8", fontSize: "14px" }}>A carregar dados da sua loja...</p>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Boas-vindas + Acções Rápidas */}
      <div
        style={{
          background: "#0d1320",
          border: "1px solid rgba(255,255,255,0.09)",
          borderRadius: "18px",
          padding: "24px",
          boxShadow: "0 4px 16px rgba(0, 0, 0, 0.35)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <h1 style={{ color: "#f0f4f8", fontSize: "22px", fontWeight: 700, margin: "0 0 6px 0" }}>
            Olá, {vendedorProfile?.nomeLoja || "Autor"}!
          </h1>
          <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
            Gerencie livros, e-books, vídeo-aulas e acompanhe o seu saldo em tempo real.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link
            href="/vendedor/produtos/novo"
            style={{
              padding: "10px 16px",
              borderRadius: "10px",
              background: "#c9a84c",
              color: "#0a0d14",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            + Publicar Livro / E-book
          </Link>
          <Link
            href="/vendedor/cursos/novo"
            style={{
              padding: "10px 16px",
              borderRadius: "10px",
              background: "rgba(201,168,76,0.15)",
              border: "1px solid rgba(201,168,76,0.3)",
              color: "#f0d080",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            + Criar Curso em Vídeo
          </Link>
          <button
            type="button"
            onClick={handleCopyStoreLink}
            style={{
              padding: "10px 14px",
              borderRadius: "10px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "#f0f4f8",
              fontWeight: 600,
              fontSize: "12.5px",
              cursor: "pointer",
            }}
          >
            {copiado ? "✓ Link Copiado!" : "🔗 Copiar Link da Loja"}
          </button>
        </div>
      </div>

      {/* Cards Financeiros */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "14px",
        }}
      >
        {[
          {
            label: "Saldo Disponível",
            value: `${carteira.saldoDisponivel.toFixed(2)} MT`,
            sub: "Pronto para sacar",
            color: "#c9a84c",
          },
          {
            label: `Em Garantia (${garantiaDias}d)`,
            value: `${carteira.saldoPendente.toFixed(2)} MT`,
            sub: "Liberação automática",
            color: "#fbbf24",
          },
          {
            label: "Vendas Aprovadas",
            value: `${vendasAprovadas.length}`,
            sub: `Receita líquida: ${carteira.totalGanhoLiquido.toFixed(0)} MT`,
            color: "#f0f4f8",
          },
          {
            label: "Catálogo Publicado",
            value: `${totalProdutos + totalCursos}`,
            sub: `${totalProdutos} livros/e-books · ${totalCursos} cursos`,
            color: "#f0f4f8",
          },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "16px",
              padding: "18px",
              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.35)",
            }}
          >
            <div style={{ color: "#9baab8", fontSize: "12px", marginBottom: "6px" }}>{card.label}</div>
            <div style={{ color: card.color, fontSize: "22px", fontWeight: 800, marginBottom: "4px" }}>
              {card.value}
            </div>
            <div style={{ color: "#6b7280", fontSize: "11.5px" }}>{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Últimas Vendas */}
      <div
        style={{
          background: "#0d1320",
          border: "1px solid rgba(255,255,255,0.09)",
          borderRadius: "18px",
          padding: "20px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <h2 style={{ color: "#f0f4f8", fontSize: "16px", fontWeight: 700, margin: 0 }}>
            Últimas Vendas dos Seus Produtos
          </h2>
          <Link href="/vendedor/vendas" style={{ color: "#c9a84c", fontSize: "12.5px", fontWeight: 700, textDecoration: "none" }}>
            Ver todas →
          </Link>
        </div>

        {vendas.length === 0 ? (
          <p style={{ color: "#6b7280", fontSize: "13px", margin: 0 }}>
            Ainda não registou vendas. Partilhe o link da sua loja pública para começar a vender!
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.07)", color: "#9baab8", textAlign: "left" }}>
                  <th style={{ padding: "8px 10px" }}>Produto</th>
                  <th style={{ padding: "8px 10px" }}>Comprador</th>
                  <th style={{ padding: "8px 10px" }}>Bruto</th>
                  <th style={{ padding: "8px 10px" }}>Seu Ganho</th>
                  <th style={{ padding: "8px 10px" }}>Estado</th>
                  <th style={{ padding: "8px 10px" }}>Data</th>
                </tr>
              </thead>
              <tbody>
                {vendas.slice(0, 8).map((v) => {
                  const bruto = v.valorBruto ?? v.valor ?? 0;
                  const liquido = v.valorLiquidoVendedor ?? bruto;
                  return (
                    <tr key={v.id} style={{ borderBottom: "1px solid #101726" }}>
                      <td style={{ padding: "10px", color: "#f0f4f8", fontWeight: 600 }}>
                        {v.itemTitulo || "Material"}
                      </td>
                      <td style={{ padding: "10px", color: "#9baab8" }}>{maskEmail(v.clienteEmail)}</td>
                      <td style={{ padding: "10px", color: "#cbd5e1" }}>{bruto.toFixed(0)} MT</td>
                      <td style={{ padding: "10px", color: "#c9a84c", fontWeight: 700 }}>{liquido.toFixed(2)} MT</td>
                      <td style={{ padding: "10px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: "999px",
                            background:
                              v.status === "aprovado"
                                ? "rgba(201,168,76,0.15)"
                                : v.status === "rejeitado"
                                ? "rgba(239,68,68,0.15)"
                                : "rgba(245,158,11,0.15)",
                            color:
                              v.status === "aprovado"
                                ? "#f0d080"
                                : v.status === "rejeitado"
                                ? "#fca5a5"
                                : "#fbbf24",
                          }}
                        >
                          {v.status}
                        </span>
                      </td>
                      <td style={{ padding: "10px", color: "#6b7280", fontSize: "12px" }}>
                        {formatarDataMz(v.data)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
