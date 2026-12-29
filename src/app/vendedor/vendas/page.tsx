"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/services/firebase";
import { formatarDataMz, maskEmail, VendaMarketplace } from "@/utils/marketplace";
import { useAuthProfile } from "@/utils/useAuthProfile";

export default function VendedorVendasPage() {
  const { user } = useAuthProfile();
  const [vendas, setVendas] = useState<VendaMarketplace[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState<"todos" | "aprovado" | "pendente" | "rejeitado">("todos");
  const [busca, setBusca] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const snap = await getDocs(
          query(collection(db, "vendas"), where("vendedorId", "==", user.uid))
        );
        if (!active) return;
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<VendaMarketplace, "id">) }))
          .sort((a, b) => (b.data || "").localeCompare(a.data || ""));
        setVendas(list);
      } catch (err) {
        console.error("Erro ao carregar vendas do vendedor:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const filtradas = vendas.filter((v) => {
    if (filtro !== "todos" && v.status !== filtro) return false;
    if (busca.trim()) {
      const q = busca.trim().toLowerCase();
      return (
        (v.itemTitulo || "").toLowerCase().includes(q) ||
        (v.referencia || "").toLowerCase().includes(q) ||
        (v.clienteNome || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const aprovadas = filtradas.filter((v) => v.status === "aprovado");
  const brutoTotal = aprovadas.reduce((acc, v) => acc + (v.valorBruto ?? v.valor ?? 0), 0);
  const liquidoTotal = aprovadas.reduce(
    (acc, v) => acc + (v.valorLiquidoVendedor ?? v.valor ?? 0),
    0
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div>
        <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
          Histórico de Vendas
        </h1>
        <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
          Acompanhe todos os pedidos dos seus produtos, comissões e ganhos líquidos.
        </p>
      </div>

      {/* Filtros + Totais */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {(["todos", "aprovado", "pendente", "rejeitado"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFiltro(st)}
              style={{
                padding: "7px 14px",
                borderRadius: "999px",
                border: filtro === st ? "1px solid #c9a84c" : "1px solid rgba(255,255,255,0.14)",
                background: filtro === st ? "#c9a84c" : "#0d1320",
                color: filtro === st ? "#0a0d14" : "#cbd5e1",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: "pointer",
                textTransform: "capitalize",
              }}
            >
              {st}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Pesquisar título ou referência..."
          style={{
            padding: "8px 14px",
            borderRadius: "10px",
            background: "#0d1320",
            border: "1px solid rgba(255,255,255,0.14)",
            color: "#f0f4f8",
            fontSize: "13px",
            minWidth: "220px",
          }}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
        <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "14px 16px" }}>
          <div style={{ fontSize: "11.5px", color: "#9baab8" }}>Pedidos Aprovados</div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: "#f0f4f8" }}>{aprovadas.length}</div>
        </div>
        <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "14px 16px" }}>
          <div style={{ fontSize: "11.5px", color: "#9baab8" }}>Valor Bruto Vendido</div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: "#f0f4f8" }}>{brutoTotal.toFixed(0)} MT</div>
        </div>
        <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "14px 16px" }}>
          <div style={{ fontSize: "11.5px", color: "#9baab8" }}>Seu Recebimento Líquido</div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: "#c9a84c" }}>{liquidoTotal.toFixed(2)} MT</div>
        </div>
      </div>

      <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "16px", padding: "18px", overflowX: "auto" }}>
        {loading ? (
          <p style={{ color: "#9baab8" }}>A carregar vendas...</p>
        ) : filtradas.length === 0 ? (
          <p style={{ color: "#6b7280", margin: 0 }}>Nenhuma venda encontrada.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.07)", color: "#9baab8", textAlign: "left" }}>
                <th style={{ padding: "8px 10px" }}>Produto</th>
                <th style={{ padding: "8px 10px" }}>Comprador</th>
                <th style={{ padding: "8px 10px" }}>Método</th>
                <th style={{ padding: "8px 10px" }}>Bruto</th>
                <th style={{ padding: "8px 10px" }}>Taxa</th>
                <th style={{ padding: "8px 10px" }}>Líquido</th>
                <th style={{ padding: "8px 10px" }}>Estado</th>
                <th style={{ padding: "8px 10px" }}>Data</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map((v) => {
                const bruto = v.valorBruto ?? v.valor ?? 0;
                const taxa = v.valorPlataforma ?? 0;
                const liq = v.valorLiquidoVendedor ?? bruto - taxa;
                return (
                  <tr key={v.id} style={{ borderBottom: "1px solid #101726" }}>
                    <td style={{ padding: "10px", color: "#f0f4f8", fontWeight: 600 }}>{v.itemTitulo}</td>
                    <td style={{ padding: "10px", color: "#9baab8" }}>
                      {v.clienteNome || "Cliente"} ({maskEmail(v.clienteEmail)})
                    </td>
                    <td style={{ padding: "10px", color: "#cbd5e1" }}>{v.metodoPagamento || "M-Pesa"}</td>
                    <td style={{ padding: "10px", color: "#cbd5e1" }}>{bruto.toFixed(0)} MT</td>
                    <td style={{ padding: "10px", color: "#6b7280" }}>-{taxa.toFixed(2)} MT</td>
                    <td style={{ padding: "10px", color: "#c9a84c", fontWeight: 700 }}>{liq.toFixed(2)} MT</td>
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
        )}
      </div>
    </div>
  );
}
