"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import { DEFAULT_MARKETPLACE_CONFIG, MarketplaceConfig } from "@/utils/authRoles";
import {
  calcularResumoCarteira,
  formatarDataMz,
  SaqueItem,
  VendaMarketplace,
  VendedorFinanceiro,
} from "@/utils/marketplace";
import { useAuthProfile } from "@/utils/useAuthProfile";

export default function VendedorFinanceiroPage() {
  const { user, vendedorProfile } = useAuthProfile();
  const [loading, setLoading] = useState(true);
  const [vendas, setVendas] = useState<VendaMarketplace[]>([]);
  const [saques, setSaques] = useState<SaqueItem[]>([]);
  const [fin, setFin] = useState<VendedorFinanceiro | null>(null);
  const [config, setConfig] = useState<MarketplaceConfig>(DEFAULT_MARKETPLACE_CONFIG);

  const [valorSaque, setValorSaque] = useState("");
  const [solicitando, setSolicitando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const fetchFinanceiroData = async (uid: string) => {
    const [vSnap, sSnap, fSnap, cSnap] = await Promise.all([
      getDocs(query(collection(db, "vendas"), where("vendedorId", "==", uid))),
      getDocs(query(collection(db, "saques"), where("vendedorId", "==", uid))),
      getDoc(doc(db, "vendedores_financeiro", uid)).catch(() => null),
      getDoc(doc(db, "config", "marketplace")).catch(() => null),
    ]);

    let cfg = DEFAULT_MARKETPLACE_CONFIG;
    if (cSnap?.exists()) {
      const d = cSnap.data();
      cfg = {
        comissaoPadrao: typeof d.comissaoPadrao === "number" ? d.comissaoPadrao : 20,
        aprovacaoAutomaticaVendedor: Boolean(d.aprovacaoAutomaticaVendedor),
        garantiaDias: typeof d.garantiaDias === "number" ? d.garantiaDias : 3,
        saqueMinimo: typeof d.saqueMinimo === "number" ? d.saqueMinimo : 250,
      };
    }

    return {
      vendasList: vSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<VendaMarketplace, "id">),
      })),
      saquesList: sSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<SaqueItem, "id">) }))
        .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || "")),
      finData: fSnap?.exists() ? (fSnap.data() as VendedorFinanceiro) : null,
      cfg,
    };
  };

  const carregar = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetchFinanceiroData(user.uid);
      setVendas(res.vendasList);
      setSaques(res.saquesList);
      if (res.finData) setFin(res.finData);
      setConfig(res.cfg);
    } catch (err) {
      console.error("Erro ao carregar carteira:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchFinanceiroData(user.uid)
      .then((res) => {
        if (!active) return;
        setVendas(res.vendasList);
        setSaques(res.saquesList);
        if (res.finData) setFin(res.finData);
        setConfig(res.cfg);
      })
      .catch((err) => console.error("Erro ao carregar carteira:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const carteira = calcularResumoCarteira(vendas, saques, config.garantiaDias);

  const handleSolicitarSaque = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErro(null);

    if (!user || !vendedorProfile) return;
    if (!fin?.numeroSaque) {
      setErro("Configure primeiro o seu número de M-Pesa ou e-Mola em Perfil.");
      return;
    }

    const valor = Number(valorSaque);
    if (!Number.isFinite(valor) || valor < config.saqueMinimo) {
      setErro(`O valor mínimo para saque é ${config.saqueMinimo} MT.`);
      return;
    }
    if (valor > carteira.saldoDisponivel) {
      setErro("O valor pedido excede o seu saldo disponível.");
      return;
    }

    setSolicitando(true);
    try {
      await addDoc(collection(db, "saques"), {
        vendedorId: user.uid,
        vendedorNome: vendedorProfile.nomeLoja,
        valor: Number(valor.toFixed(2)),
        metodo: fin.metodoSaque,
        numeroDestino: fin.numeroSaque,
        nomeTitular: fin.nomeTitular || vendedorProfile.nomeLoja,
        status: "pendente",
        criadoEm: new Date().toISOString(),
      });
      setValorSaque("");
      setMsg("Pedido de saque registado! O administrador irá transferir para a sua conta móvel em breve.");
      await carregar();
    } catch (err) {
      console.error("Erro ao solicitar saque:", err);
      setErro("Não foi possível registar o pedido de saque.");
    } finally {
      setSolicitando(false);
    }
  };

  if (loading) {
    return <p style={{ color: "#9baab8" }}>A carregar carteira...</p>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
      <div>
        <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
          Carteira & Levantamentos
        </h1>
        <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
          Os valores de vendas ficam disponíveis {config.garantiaDias} dias após a aprovação da compra.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: "14px" }}>
        {[
          { label: "Disponível p/ Saque", val: `${carteira.saldoDisponivel.toFixed(2)} MT`, color: "#c9a84c" },
          { label: `Em Garantia (${config.garantiaDias}d)`, val: `${carteira.saldoPendente.toFixed(2)} MT`, color: "#fbbf24" },
          { label: "Total Líquido Ganho", val: `${carteira.totalGanhoLiquido.toFixed(2)} MT`, color: "#f0f4f8" },
          { label: "Já Sacado / Pendente", val: `${(carteira.totalSacado + carteira.saquesPendentes).toFixed(2)} MT`, color: "#9baab8" },
        ].map((c) => (
          <div
            key={c.label}
            style={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "16px",
              padding: "18px",
            }}
          >
            <div style={{ fontSize: "12px", color: "#9baab8", marginBottom: "6px" }}>{c.label}</div>
            <div style={{ fontSize: "21px", fontWeight: 800, color: c.color }}>{c.val}</div>
          </div>
        ))}
      </div>

      {/* Formulário de Saque */}
      <div
        style={{
          background: "#0d1320",
          border: "1px solid rgba(201,168,76,0.3)",
          borderRadius: "18px",
          padding: "22px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
          <h2 style={{ color: "#f0f4f8", fontSize: "16px", margin: 0 }}>Solicitar Saque via M-Pesa / e-Mola</h2>
          <Link href="/vendedor/perfil" style={{ color: "#c9a84c", fontSize: "12.5px", fontWeight: 600, textDecoration: "none" }}>
            Alterar conta de destino →
          </Link>
        </div>

        {fin ? (
          <p style={{ color: "#cbd5e1", fontSize: "13px", marginBottom: "14px" }}>
            Destino configurado: <strong>{fin.metodoSaque}</strong> ·{" "}
            <strong style={{ color: "#c9a84c" }}>{fin.numeroSaque}</strong> ({fin.nomeTitular})
          </p>
        ) : (
          <p style={{ color: "#fbbf24", fontSize: "13px", marginBottom: "14px" }}>
            Configure os seus dados M-Pesa/e-Mola em Perfil antes de solicitar um levantamento.
          </p>
        )}

        {erro && (
          <div style={{ padding: "10px 14px", borderRadius: "10px", background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.35)", color: "#fca5a5", fontSize: "13px", marginBottom: "12px" }}>
            {erro}
          </div>
        )}
        {msg && (
          <div style={{ padding: "10px 14px", borderRadius: "10px", background: "rgba(201,168,76,0.15)", border: "1px solid rgba(201,168,76,0.3)", color: "#f0d080", fontSize: "13px", marginBottom: "12px" }}>
            {msg}
          </div>
        )}

        <form onSubmit={handleSolicitarSaque} style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="number"
            min={config.saqueMinimo}
            max={Math.max(config.saqueMinimo, Math.floor(carteira.saldoDisponivel))}
            step="1"
            placeholder={`Mínimo ${config.saqueMinimo} MT`}
            value={valorSaque}
            onChange={(e) => setValorSaque(e.target.value)}
            style={{
              flex: "1 1 200px",
              padding: "11px 14px",
              borderRadius: "10px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
              fontSize: "14px",
            }}
          />
          <button
            type="submit"
            disabled={solicitando || carteira.saldoDisponivel < config.saqueMinimo}
            style={{
              padding: "12px 22px",
              borderRadius: "10px",
              background: "#c9a84c",
              color: "#0a0d14",
              fontWeight: 700,
              fontSize: "13.5px",
              border: "none",
              cursor: "pointer",
              opacity: carteira.saldoDisponivel < config.saqueMinimo ? 0.5 : 1,
            }}
          >
            {solicitando ? "A registar..." : "Pedir Levantamento"}
          </button>
        </form>
      </div>

      {/* Histórico de Saques */}
      <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "18px", padding: "20px", overflowX: "auto" }}>
        <h2 style={{ color: "#f0f4f8", fontSize: "16px", margin: "0 0 14px 0" }}>Histórico de Saques</h2>
        {saques.length === 0 ? (
          <p style={{ color: "#6b7280", fontSize: "13px", margin: 0 }}>
            Ainda não solicitou nenhum levantamento.
          </p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.07)", color: "#9baab8", textAlign: "left" }}>
                <th style={{ padding: "8px 10px" }}>Data</th>
                <th style={{ padding: "8px 10px" }}>Destino</th>
                <th style={{ padding: "8px 10px" }}>Valor</th>
                <th style={{ padding: "8px 10px" }}>Estado</th>
                <th style={{ padding: "8px 10px" }}>Comprovativo / Obs</th>
              </tr>
            </thead>
            <tbody>
              {saques.map((s) => (
                <tr key={s.id} style={{ borderBottom: "1px solid #101726" }}>
                  <td style={{ padding: "10px", color: "#9baab8" }}>{formatarDataMz(s.criadoEm)}</td>
                  <td style={{ padding: "10px", color: "#f0f4f8" }}>
                    {s.metodo} · {s.numeroDestino}
                  </td>
                  <td style={{ padding: "10px", color: "#c9a84c", fontWeight: 700 }}>{s.valor.toFixed(2)} MT</td>
                  <td style={{ padding: "10px" }}>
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
                  </td>
                  <td style={{ padding: "10px", color: "#9baab8", fontSize: "12px" }}>
                    {s.comprovativoRef || s.observacao || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
