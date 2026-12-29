"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import { DEFAULT_MARKETPLACE_CONFIG, MarketplaceConfig } from "@/utils/authRoles";
import {
  StatusVendedor,
  VendedorFinanceiro,
  VendedorPublico,
} from "@/utils/marketplace";

interface VendedorRow extends VendedorPublico {
  financeiro?: VendedorFinanceiro;
}

export default function AdminVendedoresPage() {
  const [vendedores, setVendedores] = useState<VendedorRow[]>([]);
  const [config, setConfig] = useState<MarketplaceConfig>(DEFAULT_MARKETPLACE_CONFIG);
  const [loading, setLoading] = useState(true);
  const [salvandoConfig, setSalvandoConfig] = useState(false);
  const [comissaoEdits, setComissaoEdits] = useState<Record<string, string>>({});

  const fetchVendedoresData = async () => {
    const [vSnap, fSnap, cSnap] = await Promise.all([
      getDocs(collection(db, "vendedores")),
      getDocs(collection(db, "vendedores_financeiro")),
      getDoc(doc(db, "config", "marketplace")).catch(() => null),
    ]);

    const finMap: Record<string, VendedorFinanceiro> = {};
    fSnap.docs.forEach((d) => {
      finMap[d.id] = d.data() as VendedorFinanceiro;
    });

    const list: VendedorRow[] = vSnap.docs
      .map((d) => {
        const data = d.data() as Omit<VendedorPublico, "id">;
        return {
          id: d.id,
          ...data,
          financeiro: finMap[d.id],
        };
      })
      .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));

    const editInit: Record<string, string> = {};
    list.forEach((v) => {
      if (typeof v.financeiro?.comissaoPercentual === "number") {
        editInit[v.id] = String(v.financeiro.comissaoPercentual);
      }
    });

    let cfg = DEFAULT_MARKETPLACE_CONFIG;
    if (cSnap?.exists()) {
      const cd = cSnap.data();
      cfg = {
        comissaoPadrao: typeof cd.comissaoPadrao === "number" ? cd.comissaoPadrao : 20,
        aprovacaoAutomaticaVendedor: Boolean(cd.aprovacaoAutomaticaVendedor),
        garantiaDias: typeof cd.garantiaDias === "number" ? cd.garantiaDias : 3,
        saqueMinimo: typeof cd.saqueMinimo === "number" ? cd.saqueMinimo : 250,
      };
    }

    return { list, editInit, cfg };
  };

  const carregar = async () => {
    setLoading(true);
    try {
      const res = await fetchVendedoresData();
      setVendedores(res.list);
      setComissaoEdits(res.editInit);
      setConfig(res.cfg);
    } catch (err) {
      console.error("Erro ao carregar vendedores:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchVendedoresData()
      .then((res) => {
        if (!active) return;
        setVendedores(res.list);
        setComissaoEdits(res.editInit);
        setConfig(res.cfg);
      })
      .catch((err) => console.error("Erro ao carregar vendedores:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoConfig(true);
    try {
      await setDoc(
        doc(db, "config", "marketplace"),
        {
          ...config,
          atualizadoEm: new Date().toISOString(),
        },
        { merge: true }
      );
      alert("Configurações globais do marketplace atualizadas!");
    } catch (err) {
      alert("Erro ao guardar configurações.");
      console.error(err);
    } finally {
      setSalvandoConfig(false);
    }
  };

  const handleSetStatus = async (sellerId: string, status: StatusVendedor) => {
    try {
      await updateDoc(doc(db, "vendedores", sellerId), {
        status,
        atualizadoEm: new Date().toISOString(),
      });
      await carregar();
    } catch (err) {
      alert("Erro ao atualizar estado do vendedor.");
      console.error(err);
    }
  };

  const handleSaveComissaoSeller = async (sellerId: string) => {
    const raw = (comissaoEdits[sellerId] || "").trim();
    const valor = raw === "" ? null : Number(raw);
    if (valor !== null && (!Number.isFinite(valor) || valor < 0 || valor > 80)) {
      alert("Informe uma comissão válida entre 0% e 80%, ou deixe vazio para usar a taxa padrão.");
      return;
    }
    try {
      await setDoc(
        doc(db, "vendedores_financeiro", sellerId),
        {
          vendedorId: sellerId,
          comissaoPercentual: valor,
          atualizadoEm: new Date().toISOString(),
        },
        { merge: true }
      );
      alert("Comissão do vendedor atualizada.");
      await carregar();
    } catch (err) {
      alert("Erro ao atualizar comissão.");
      console.error(err);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div>
        <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
          Vendedores & Regras do Marketplace
        </h1>
        <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
          Gerencie criadores inscritos, taxas individuais e parâmetros globais da plataforma.
        </p>
      </div>

      {/* Config Global */}
      <form
        onSubmit={handleSaveConfig}
        style={{
          background: "#0d1320",
          border: "1px solid rgba(255,255,255,0.09)",
          borderRadius: "16px",
          padding: "20px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "14px",
          alignItems: "end",
          boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div>
          <label style={{ display: "block", fontSize: "11.5px", color: "#9baab8", marginBottom: "5px", fontWeight: 600 }}>
            Comissão Padrão (%)
          </label>
          <input
            type="number"
            min={0}
            max={80}
            value={config.comissaoPadrao}
            onChange={(e) => setConfig({ ...config, comissaoPadrao: Number(e.target.value) })}
            style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", background: "#080c14", border: "1px solid rgba(255,255,255,0.14)", color: "#f0f4f8" }}
          />
        </div>
        <div>
          <label style={{ display: "block", fontSize: "11.5px", color: "#9baab8", marginBottom: "5px", fontWeight: 600 }}>
            Dias de Garantia (Retenção)
          </label>
          <input
            type="number"
            min={0}
            max={30}
            value={config.garantiaDias}
            onChange={(e) => setConfig({ ...config, garantiaDias: Number(e.target.value) })}
            style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", background: "#080c14", border: "1px solid rgba(255,255,255,0.14)", color: "#f0f4f8" }}
          />
        </div>
        <div>
          <label style={{ display: "block", fontSize: "11.5px", color: "#9baab8", marginBottom: "5px", fontWeight: 600 }}>
            Saque Mínimo (MT)
          </label>
          <input
            type="number"
            min={50}
            value={config.saqueMinimo}
            onChange={(e) => setConfig({ ...config, saqueMinimo: Number(e.target.value) })}
            style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", background: "#080c14", border: "1px solid rgba(255,255,255,0.14)", color: "#f0f4f8" }}
          />
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#cbd5e1", fontSize: "12.5px", paddingBottom: "8px", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={config.aprovacaoAutomaticaVendedor}
            onChange={(e) => setConfig({ ...config, aprovacaoAutomaticaVendedor: e.target.checked })}
          />
          Auto-aprovar novos vendedores
        </label>
        <button
          type="submit"
          disabled={salvandoConfig}
          style={{
            padding: "10px 16px",
            borderRadius: "10px",
            background: "#c9a84c",
            color: "#0a0d14",
            fontWeight: 700,
            fontSize: "13px",
            border: "none",
            cursor: "pointer",
          }}
        >
          {salvandoConfig ? "Guardando..." : "Guardar Regras"}
        </button>
      </form>

      {/* Lista de Vendedores */}
      {loading ? (
        <p style={{ color: "#9baab8" }}>A carregar vendedores...</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {vendedores.map((v) => (
            <div
              key={v.id}
              style={{
                background: "#0d1320",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "16px",
                padding: "18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "16px",
                flexWrap: "wrap",
                boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
              }}
            >
              <div style={{ flex: "1 1 280px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                  <h3 style={{ color: "#f0f4f8", fontSize: "16px", margin: 0 }}>{v.nomeLoja}</h3>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "999px",
                      background:
                        v.status === "ativo"
                          ? "rgba(201,168,76,0.15)"
                          : v.status === "suspenso"
                          ? "rgba(239,68,68,0.15)"
                          : "rgba(245,158,11,0.15)",
                      color:
                        v.status === "ativo"
                          ? "#f0d080"
                          : v.status === "suspenso"
                          ? "#fca5a5"
                          : "#fbbf24",
                    }}
                  >
                    {v.status}
                  </span>
                </div>
                <div style={{ color: "#9baab8", fontSize: "12.5px" }}>
                  Slug:{" "}
                  <Link href={`/autor/${v.slug}`} target="_blank" style={{ color: "#c9a84c", fontWeight: 600 }}>
                    /autor/{v.slug}
                  </Link>{" "}
                  · {v.cidade || "Moçambique"} · {v.totalVendas || 0} vendas
                </div>
                {v.financeiro && (
                  <div style={{ color: "#c9a84c", fontSize: "12px", marginTop: "4px", fontWeight: 600 }}>
                    Saque: {v.financeiro.metodoSaque} · {v.financeiro.numeroSaque} ({v.financeiro.nomeTitular})
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                {v.id !== "sabedoria-oficial" && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <input
                      type="number"
                      placeholder={`${config.comissaoPadrao}%`}
                      value={comissaoEdits[v.id] ?? ""}
                      onChange={(e) => setComissaoEdits({ ...comissaoEdits, [v.id]: e.target.value })}
                      style={{
                        width: "70px",
                        padding: "7px 8px",
                        borderRadius: "8px",
                        background: "#080c14",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "#f0f4f8",
                        fontSize: "12px",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveComissaoSeller(v.id)}
                      style={{
                        padding: "7px 10px",
                        borderRadius: "8px",
                        background: "#080c14",
                        color: "#f0f4f8",
                        border: "1px solid rgba(255,255,255,0.14)",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Taxa %
                    </button>
                  </div>
                )}

                {v.id !== "sabedoria-oficial" && v.status !== "ativo" && (
                  <button
                    type="button"
                    onClick={() => handleSetStatus(v.id, "ativo")}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "8px",
                      background: "#c9a84c",
                      color: "#0a0d14",
                      border: "none",
                      fontWeight: 700,
                      fontSize: "12.5px",
                      cursor: "pointer",
                    }}
                  >
                    ✓ Aprovar
                  </button>
                )}

                {v.id !== "sabedoria-oficial" && v.status !== "suspenso" && (
                  <button
                    type="button"
                    onClick={() => handleSetStatus(v.id, "suspenso")}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "8px",
                      background: "rgba(239,68,68,0.15)",
                      color: "#fca5a5",
                      border: "1px solid rgba(239,68,68,0.35)",
                      fontWeight: 700,
                      fontSize: "12.5px",
                      cursor: "pointer",
                    }}
                  >
                    Suspender
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
