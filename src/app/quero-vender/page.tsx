"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import { DEFAULT_MARKETPLACE_CONFIG, MarketplaceConfig } from "@/utils/authRoles";
import { calcularComissao, slugifyStoreName } from "@/utils/marketplace";
import { useAuthProfile } from "@/utils/useAuthProfile";

export default function QueroVenderPage() {
  const router = useRouter();
  const { user, loading, isVendedor, vendedorProfile, refreshProfile } = useAuthProfile();
  const [config, setConfig] = useState<MarketplaceConfig>(DEFAULT_MARKETPLACE_CONFIG);

  // Simulador de ganhos
  const [simPreco, setSimPreco] = useState(150);
  const [simVendasMes, setSimVendasMes] = useState(25);

  // Formulário de cadastro de vendedor
  const [nomeLojaInput, setNomeLojaInput] = useState<string | null>(null);
  const [especialidade, setEspecialidade] = useState("Livros Digitais & Educação");
  const [cidade, setCidade] = useState("Maputo");
  const [bio, setBio] = useState("");
  const [whatsappContato, setWhatsappContato] = useState("");
  const [metodoSaque, setMetodoSaque] = useState<"M-Pesa" | "e-Mola">("M-Pesa");
  const [numeroSaque, setNumeroSaque] = useState("");
  const [nomeTitularInput, setNomeTitularInput] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const nomeLoja =
    nomeLojaInput !== null
      ? nomeLojaInput
      : user?.displayName || user?.email?.split("@")[0] || "";
  const nomeTitular =
    nomeTitularInput !== null ? nomeTitularInput : user?.displayName || "";

  useEffect(() => {
    getDoc(doc(db, "config", "marketplace"))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setConfig({
            comissaoPadrao:
              typeof d.comissaoPadrao === "number" ? d.comissaoPadrao : 20,
            aprovacaoAutomaticaVendedor: Boolean(d.aprovacaoAutomaticaVendedor),
            garantiaDias: typeof d.garantiaDias === "number" ? d.garantiaDias : 3,
            saqueMinimo: typeof d.saqueMinimo === "number" ? d.saqueMinimo : 250,
          });
        }
      })
      .catch(() => {});
  }, []);

  const simSplit = calcularComissao(simPreco, config.comissaoPadrao);
  const simReceitaMes = simSplit.valorLiquidoVendedor * simVendasMes;

  const handleRegistrarVendedor = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!user) {
      router.push("/criar-conta?redirect=/quero-vender");
      return;
    }

    if (nomeLoja.trim().length < 3) {
      setErro("Informe o nome do seu perfil/loja com pelo menos 3 caracteres.");
      return;
    }

    const limpo = numeroSaque.replace(/\D/g, "");
    if (limpo.length < 9) {
      setErro("Informe um número válido de M-Pesa ou e-Mola (9 dígitos).");
      return;
    }

    setSubmitting(true);
    try {
      const baseSlug = slugifyStoreName(nomeLoja.trim()) || `autor-${user.uid.slice(0, 6)}`;
      let finalSlug = baseSlug;
      const slugSnap = await getDocs(
        query(collection(db, "vendedores"), where("slug", "==", baseSlug))
      );
      if (!slugSnap.empty && slugSnap.docs[0].id !== user.uid) {
        finalSlug = `${baseSlug}-${user.uid.slice(0, 4).toLowerCase()}`;
      }

      const nowIso = new Date().toISOString();
      const statusInicial = config.aprovacaoAutomaticaVendedor ? "ativo" : "pendente";

      await setDoc(doc(db, "vendedores", user.uid), {
        usuarioId: user.uid,
        nomeLoja: nomeLoja.trim(),
        slug: finalSlug,
        bio: bio.trim(),
        especialidade: especialidade.trim(),
        cidade: cidade.trim(),
        whatsappContato: whatsappContato.replace(/\D/g, ""),
        status: statusInicial,
        totalVendas: 0,
        criadoEm: nowIso,
        atualizadoEm: nowIso,
      });

      await setDoc(doc(db, "vendedores_financeiro", user.uid), {
        vendedorId: user.uid,
        metodoSaque,
        numeroSaque: limpo,
        nomeTitular: nomeTitular.trim() || nomeLoja.trim(),
        atualizadoEm: nowIso,
      });

      await setDoc(
        doc(db, "usuarios", user.uid),
        {
          uid: user.uid,
          nome: user.displayName || nomeLoja.trim(),
          email: user.email || "",
          role: "vendedor",
          atualizadoEm: nowIso,
        },
        { merge: true }
      );

      await refreshProfile();
      router.push("/vendedor");
    } catch (err) {
      console.error("Erro ao activar conta de vendedor:", err);
      setErro("Não foi possível concluir o registo agora. Verifique os dados e tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Header />
      <main style={{ background: "#080c14", minHeight: "100vh", paddingTop: "96px", paddingBottom: "80px" }}>
        <section style={{ maxWidth: "1120px", margin: "0 auto", padding: "24px 20px" }}>
          <div style={{ textAlign: "center", maxWidth: "760px", margin: "0 auto 44px" }}>
            <span
              style={{
                display: "inline-block",
                padding: "6px 16px",
                borderRadius: "999px",
                background: "rgba(201,168,76,0.15)",
                border: "1px solid rgba(201,168,76,0.3)",
                color: "#f0d080",
                fontSize: "0.78rem",
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                marginBottom: "14px",
              }}
            >
              Marketplace KHARINA · Moçambique
            </span>
            <h1
              style={{
                fontFamily: "var(--font-playfair), Georgia, serif",
                fontSize: "clamp(2rem, 4.5vw, 3.2rem)",
                fontWeight: 800,
                color: "#f0f4f8",
                lineHeight: 1.15,
                marginBottom: "14px",
              }}
            >
              Venda os seus <span style={{ color: "#c9a84c" }}>Livros, E-books e Vídeo-Aulas</span> com M-Pesa e e-Mola
            </h1>
            <p style={{ color: "#9baab8", fontSize: "1.03rem", lineHeight: 1.65 }}>
              Publique o seu conhecimento sem custos mensais. Nós tratamos da vitrine, do checkout automático em Meticais, da entrega segura dos PDFs e dos pagamentos em Moçambique.
            </p>
          </div>

          {/* 3 Benefícios */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "18px",
              marginBottom: "40px",
            }}
          >
            {[
              {
                icon: "📲",
                title: "Checkout Automático M-Pesa & e-Mola",
                desc: "O seu cliente paga direto no celular e recebe acesso imediato ao PDF ou às aulas em vídeo.",
              },
              {
                icon: "💸",
                title: `Você fica com ${100 - config.comissaoPadrao}% por Venda`,
                desc: `Sem mensalidade nem taxa de adesão. Apenas ${config.comissaoPadrao}% quando vender (inclui custos da gateway).`,
              },
              {
                icon: "🏪",
                title: "Página Pública de Autor",
                desc: "Recebe o seu link próprio (/autor/seu-nome) para divulgar no WhatsApp, TikTok, Instagram e Facebook.",
              },
            ].map((b) => (
              <div
                key={b.title}
                style={{
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: "18px",
                  padding: "24px",
                  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.35)",
                }}
              >
                <div style={{ fontSize: "1.8rem", marginBottom: "10px" }}>{b.icon}</div>
                <h3 style={{ color: "#f0f4f8", fontSize: "1.02rem", fontWeight: 700, marginBottom: "6px" }}>
                  {b.title}
                </h3>
                <p style={{ color: "#9baab8", fontSize: "0.88rem", lineHeight: 1.55, margin: 0 }}>
                  {b.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Grid Simulador + Registo */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
              gap: "24px",
              alignItems: "start",
            }}
          >
            {/* Simulador de Ganhos */}
            <div
              style={{
                background: "#0d1320",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "22px",
                padding: "28px",
                boxShadow: "0 6px 20px rgba(0, 0, 0, 0.35)",
              }}
            >
              <h2
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  color: "#f0f4f8",
                  fontSize: "1.45rem",
                  marginBottom: "8px",
                }}
              >
                Simulador de Ganhos
              </h2>
              <p style={{ color: "#9baab8", fontSize: "0.86rem", marginBottom: "24px" }}>
                Veja quanto pode faturar por mês vendendo na plataforma.
              </p>

              <div style={{ marginBottom: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "8px" }}>
                  <span style={{ color: "#9baab8" }}>Preço do produto:</span>
                  <strong style={{ color: "#f0f4f8" }}>{simPreco} MT</strong>
                </div>
                <input
                  type="range"
                  min={25}
                  max={2500}
                  step={25}
                  value={simPreco}
                  onChange={(e) => setSimPreco(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#c9a84c" }}
                />
              </div>

              <div style={{ marginBottom: "24px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "8px" }}>
                  <span style={{ color: "#9baab8" }}>Vendas por mês:</span>
                  <strong style={{ color: "#c9a84c" }}>{simVendasMes} vendas</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={200}
                  step={1}
                  value={simVendasMes}
                  onChange={(e) => setSimVendasMes(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#c9a84c" }}
                />
              </div>

              <div
                style={{
                  padding: "18px",
                  borderRadius: "14px",
                  background: "#080c14",
                  border: "1px solid rgba(255,255,255,0.09)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem" }}>
                  <span style={{ color: "#9baab8" }}>Você recebe por cada venda ({100 - config.comissaoPadrao}%):</span>
                  <strong style={{ color: "#f0f4f8" }}>{simSplit.valorLiquidoVendedor.toFixed(2)} MT</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem" }}>
                  <span style={{ color: "#9baab8" }}>Taxa do marketplace ({config.comissaoPadrao}%):</span>
                  <span style={{ color: "#9baab8" }}>{simSplit.valorPlataforma.toFixed(2)} MT</span>
                </div>
                <div style={{ borderTop: "1px solid rgba(255,255,255,0.09)", paddingTop: "12px", display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ color: "#9baab8", fontSize: "0.9rem" }}>Ganho líquido mensal:</span>
                  <strong style={{ color: "#c9a84c", fontSize: "1.65rem", fontWeight: 800 }}>
                    {simReceitaMes.toLocaleString("pt-PT", { maximumFractionDigits: 0 })} MT
                  </strong>
                </div>
              </div>

              <p style={{ color: "#6b7280", fontSize: "0.78rem", marginTop: "14px", marginBottom: 0 }}>
                Saque mínimo de {config.saqueMinimo} MT após {config.garantiaDias} dias de garantia por venda.
              </p>
            </div>

            {/* Painel de Cadastro / Status */}
            <div
              style={{
                background: "#0d1320",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "22px",
                padding: "28px",
                boxShadow: "0 6px 20px rgba(0, 0, 0, 0.35)",
              }}
            >
              {loading ? (
                <p style={{ color: "#9baab8", fontSize: "0.9rem" }}>A verificar sessão...</p>
              ) : isVendedor && vendedorProfile ? (
                <div>
                  <div style={{ fontSize: "2rem", marginBottom: "10px" }}>🏪</div>
                  <h2 style={{ color: "#f0f4f8", fontSize: "1.35rem", fontWeight: 700, marginBottom: "8px" }}>
                    A sua loja &ldquo;{vendedorProfile.nomeLoja}&rdquo; já está criada!
                  </h2>
                  <p style={{ color: "#9baab8", fontSize: "0.9rem", lineHeight: 1.6, marginBottom: "20px" }}>
                    Estado da conta:{" "}
                    <strong style={{ color: vendedorProfile.status === "ativo" ? "#c9a84c" : "#fbbf24" }}>
                      {vendedorProfile.status === "ativo"
                        ? "Activa e Aprovada"
                        : vendedorProfile.status === "suspenso"
                        ? "Suspensa"
                        : "Em Análise pela Administração"}
                    </strong>
                    . Já pode aceder ao seu painel para publicar livros, e-books ou cursos.
                  </p>
                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <Link
                      href="/vendedor"
                      style={{
                        padding: "12px 22px",
                        borderRadius: "12px",
                        background: "#c9a84c",
                        color: "#0a0d14",
                        fontWeight: 700,
                        fontSize: "0.9rem",
                        textDecoration: "none",
                      }}
                    >
                      Abrir Painel do Vendedor →
                    </Link>
                    <Link
                      href={`/autor/${vendedorProfile.slug}`}
                      style={{
                        padding: "12px 20px",
                        borderRadius: "12px",
                        background: "#080c14",
                        border: "1px solid rgba(255,255,255,0.12)",
                        color: "#f0f4f8",
                        fontWeight: 600,
                        fontSize: "0.88rem",
                        textDecoration: "none",
                      }}
                    >
                      Ver Página Pública
                    </Link>
                  </div>
                </div>
              ) : !user ? (
                <div>
                  <h2
                    style={{
                      fontFamily: "var(--font-playfair), Georgia, serif",
                      color: "#f0f4f8",
                      fontSize: "1.4rem",
                      marginBottom: "10px",
                    }}
                  >
                    Comece em 2 minutos
                  </h2>
                  <p style={{ color: "#9baab8", fontSize: "0.92rem", lineHeight: 1.6, marginBottom: "22px" }}>
                    Crie a sua conta gratuita (ou entre se já tiver uma conta de leitor) para configurar a sua página de autor e os dados de recebimento M-Pesa / e-Mola.
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <Link
                      href="/criar-conta?redirect=/quero-vender"
                      style={{
                        textAlign: "center",
                        padding: "14px",
                        borderRadius: "12px",
                        background: "#c9a84c",
                        color: "#0a0d14",
                        fontWeight: 700,
                        fontSize: "0.95rem",
                        textDecoration: "none",
                      }}
                    >
                      Criar Conta e Virar Vendedor
                    </Link>
                    <Link
                      href="/entrar?redirect=/quero-vender"
                      style={{
                        textAlign: "center",
                        padding: "13px",
                        borderRadius: "12px",
                        background: "#080c14",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "#f0f4f8",
                        fontWeight: 600,
                        fontSize: "0.9rem",
                        textDecoration: "none",
                      }}
                    >
                      Já tenho conta — Entrar
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRegistrarVendedor} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  <div>
                    <h2
                      style={{
                        fontFamily: "var(--font-playfair), Georgia, serif",
                        color: "#f0f4f8",
                        fontSize: "1.4rem",
                        marginBottom: "4px",
                      }}
                    >
                      Activar Perfil de Vendedor
                    </h2>
                    <p style={{ color: "#9baab8", fontSize: "0.84rem", margin: 0 }}>
                      Sessão iniciada como <strong style={{ color: "#c9a84c" }}>{user.email}</strong>
                    </p>
                  </div>

                  {erro && (
                    <div
                      style={{
                        padding: "10px 14px",
                        borderRadius: "10px",
                        background: "rgba(239,68,68,0.12)",
                        border: "1px solid rgba(239,68,68,0.35)",
                        color: "#fca5a5",
                        fontSize: "0.82rem",
                      }}
                    >
                      {erro}
                    </div>
                  )}

                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
                      Nome de Autor / Loja Pública *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Academia Moz ou João Silva"
                      value={nomeLoja}
                      onChange={(e) => setNomeLojaInput(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "11px 13px",
                        borderRadius: "10px",
                        background: "#080c14",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "#f0f4f8",
                        fontSize: "0.9rem",
                        outline: "none",
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
                        Especialidade
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Negócios, Educação"
                        value={especialidade}
                        onChange={(e) => setEspecialidade(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "11px 13px",
                          borderRadius: "10px",
                          background: "#080c14",
                          border: "1px solid rgba(255,255,255,0.14)",
                          color: "#f0f4f8",
                          fontSize: "0.88rem",
                          outline: "none",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
                        Cidade
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Maputo, Beira, Nampula"
                        value={cidade}
                        onChange={(e) => setCidade(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "11px 13px",
                          borderRadius: "10px",
                          background: "#080c14",
                          border: "1px solid rgba(255,255,255,0.14)",
                          color: "#f0f4f8",
                          fontSize: "0.88rem",
                          outline: "none",
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
                      Biografia curta (aparece na sua página pública)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Conte aos alunos quem você é e sobre o que publica..."
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 13px",
                        borderRadius: "10px",
                        background: "#080c14",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "#f0f4f8",
                        fontSize: "0.88rem",
                        outline: "none",
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
                        Receber Saques via *
                      </label>
                      <select
                        value={metodoSaque}
                        onChange={(e) => setMetodoSaque(e.target.value as "M-Pesa" | "e-Mola")}
                        style={{
                          width: "100%",
                          padding: "11px 13px",
                          borderRadius: "10px",
                          background: "#080c14",
                          border: "1px solid rgba(255,255,255,0.14)",
                          color: "#f0f4f8",
                          fontSize: "0.88rem",
                        }}
                      >
                        <option value="M-Pesa">M-Pesa</option>
                        <option value="e-Mola">e-Mola</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
                        Número {metodoSaque} *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder={metodoSaque === "M-Pesa" ? "84 XXX XXXX" : "86 XXX XXXX"}
                        value={numeroSaque}
                        onChange={(e) => setNumeroSaque(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "11px 13px",
                          borderRadius: "10px",
                          background: "#080c14",
                          border: "1px solid rgba(255,255,255,0.14)",
                          color: "#f0f4f8",
                          fontSize: "0.88rem",
                          outline: "none",
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
                        Titular da Conta Móvel *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Nome completo no M-Pesa/e-Mola"
                        value={nomeTitular}
                        onChange={(e) => setNomeTitularInput(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "11px 13px",
                          borderRadius: "10px",
                          background: "#080c14",
                          border: "1px solid rgba(255,255,255,0.14)",
                          color: "#f0f4f8",
                          fontSize: "0.88rem",
                          outline: "none",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
                        WhatsApp (contacto admin)
                      </label>
                      <input
                        type="tel"
                        placeholder="84 XXX XXXX"
                        value={whatsappContato}
                        onChange={(e) => setWhatsappContato(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "11px 13px",
                          borderRadius: "10px",
                          background: "#080c14",
                          border: "1px solid rgba(255,255,255,0.14)",
                          color: "#f0f4f8",
                          fontSize: "0.88rem",
                          outline: "none",
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      marginTop: "6px",
                      padding: "14px",
                      borderRadius: "12px",
                      background: "#c9a84c",
                      color: "#0a0d14",
                      fontWeight: 700,
                      fontSize: "0.95rem",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    {submitting ? "A activar loja..." : "Concluir Cadastro e Abrir Painel →"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
