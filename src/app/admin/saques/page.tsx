"use client";

import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, updateDoc } from "firebase/firestore";
import { db } from "@/services/firebase";
import { DEFAULT_MARKETPLACE_CONFIG } from "@/utils/authRoles";
import {
  calcularResumoCarteira,
  formatarDataMz,
  SaqueItem,
  VendaMarketplace,
} from "@/utils/marketplace";

export default function AdminSaquesPage() {
  const [saques, setSaques] = useState<SaqueItem[]>([]);
  const [vendas, setVendas] = useState<VendaMarketplace[]>([]);
  const [garantiaDias, setGarantiaDias] = useState(DEFAULT_MARKETPLACE_CONFIG.garantiaDias);
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const fetchSaquesData = async () => {
    const [sSnap, vSnap, cSnap] = await Promise.all([
      getDocs(collection(db, "saques")),
      getDocs(collection(db, "vendas")),
      getDoc(doc(db, "config", "marketplace")).catch(() => null),
    ]);
    return {
      saquesList: sSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<SaqueItem, "id">) }))
        .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || "")),
      vendasList: vSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<VendaMarketplace, "id">),
      })),
      dias:
        cSnap?.exists() && typeof cSnap.data().garantiaDias === "number"
          ? cSnap.data().garantiaDias
          : DEFAULT_MARKETPLACE_CONFIG.garantiaDias,
    };
  };

  const carregar = async () => {
    setLoading(true);
    try {
      const res = await fetchSaquesData();
      setSaques(res.saquesList);
      setVendas(res.vendasList);
      setGarantiaDias(res.dias);
    } catch (err) {
      console.error("Erro ao carregar saques:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchSaquesData()
      .then((res) => {
        if (!active) return;
        setSaques(res.saquesList);
        setVendas(res.vendasList);
        setGarantiaDias(res.dias);
      })
      .catch((err) => console.error("Erro ao carregar saques:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleMarcarPago = async (saque: SaqueItem) => {
    const comprovativo = (refs[saque.id] || "").trim();
    if (!comprovativo) {
      alert("Digite a referência da transferência M-Pesa / e-Mola antes de confirmar.");
      return;
    }
    try {
      await updateDoc(doc(db, "saques", saque.id), {
        status: "pago",
        comprovativoRef: comprovativo,
        processadoEm: new Date().toISOString(),
      });
      await carregar();
    } catch (err) {
      alert("Erro ao atualizar saque.");
      console.error(err);
    }
  };

  const handleRejeitar = async (saque: SaqueItem) => {
    const obs = (refs[saque.id] || "").trim() || "Dados incompatíveis ou saldo insuficiente.";
    try {
      await updateDoc(doc(db, "saques", saque.id), {
        status: "rejeitado",
        observacao: obs,
        processadoEm: new Date().toISOString(),
      });
      await carregar();
    } catch (err) {
      alert("Erro ao rejeitar saque.");
      console.error(err);
    }
  };

  const getSaldoVerificado = (vendedorId: string) => {
    const vSeller = vendas.filter((v) => v.vendedorId === vendedorId);
    const sSeller = saques.filter((s) => s.vendedorId === vendedorId);
    return calcularResumoCarteira(vSeller, sSeller, garantiaDias);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div>
        <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
          Gestão de Saques & Repasses
        </h1>
        <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
          Valide o saldo do vendedor, faça a transferência via M-Pesa/e-Mola e registe a referência da operação.
        </p>
      </div>

      {loading ? (
        <p style={{ color: "#9baab8" }}>A carregar pedidos de saque...</p>
      ) : saques.length === 0 ? (
        <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "16px", padding: "36px", textAlign: "center", color: "#9baab8" }}>
          Nenhum pedido de saque registado ainda.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {saques.map((s) => {
            const resumo = getSaldoVerificado(s.vendedorId);
            return (
              <div
                key={s.id}
                style={{
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: "16px",
                  padding: "18px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "14px", flexWrap: "wrap" }}>
                  <div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background:
                          s.status === "pago"
                            ? "rgba(201,168,76,0.15)"
                            : s.status === "rejeitado"
                            ? "rgba(239,68,68,0.15)"
                            : "rgba(245,158,11,0.15)",
                        color:
                          s.status === "pago"
                            ? "#f0d080"
                            : s.status === "rejeitado"
                            ? "#fca5a5"
                            : "#fbbf24",
                      }}
                    >
                      {s.status}
                    </span>
                    <h3 style={{ color: "#f0f4f8", fontSize: "16px", margin: "6px 0 4px 0" }}>
                      {s.vendedorNome} — <strong style={{ color: "#c9a84c" }}>{s.valor.toFixed(2)} MT</strong>
                    </h3>
                    <div style={{ color: "#cbd5e1", fontSize: "13px" }}>
                      Enviar via <strong>{s.metodo}</strong> para <strong style={{ color: "#f0d080" }}>{s.numeroDestino}</strong> ({s.nomeTitular})
                    </div>
                    <div style={{ color: "#9baab8", fontSize: "12px", marginTop: "4px" }}>
                      Pedido em {formatarDataMz(s.criadoEm)} · Receita líquida total: {resumo.totalGanhoLiquido.toFixed(2)} MT · Já pago: {resumo.totalSacado.toFixed(2)} MT
                    </div>
                  </div>
                </div>

                {s.status === "pendente" ? (
                  <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", paddingTop: "10px", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                    <input
                      type="text"
                      placeholder="Referência da transação M-Pesa / e-Mola (ou motivo de recusa)..."
                      value={refs[s.id] || ""}
                      onChange={(e) => setRefs({ ...refs, [s.id]: e.target.value })}
                      style={{
                        flex: "1 1 260px",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        background: "#080c14",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "#f0f4f8",
                        fontSize: "12.5px",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleMarcarPago(s)}
                      style={{
                        padding: "9px 14px",
                        borderRadius: "8px",
                        background: "#c9a84c",
                        color: "#0a0d14",
                        border: "none",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                      }}
                    >
                      ✓ Marcar como Pago
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRejeitar(s)}
                      style={{
                        padding: "9px 14px",
                        borderRadius: "8px",
                        background: "rgba(239,68,68,0.15)",
                        color: "#fca5a5",
                        border: "1px solid rgba(239,68,68,0.35)",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                      }}
                    >
                      ✕ Recusar
                    </button>
                  </div>
                ) : (
                  <div style={{ color: "#9baab8", fontSize: "12.5px" }}>
                    {s.comprovativoRef ? `Comprovativo: ${s.comprovativoRef}` : s.observacao || ""}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
