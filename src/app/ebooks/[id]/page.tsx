"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/firebase";
import AvaliacoesDenuncia from "@/components/AvaliacoesDenuncia";
import {
  IconEbook,
  IconFileText,
  IconStar,
  IconUser,
  IconCheck,
  IconZap,
  IconLock,
} from "@/components/Icons";

interface EbookData {
  id: string;
  titulo: string;
  autor: string;
  preco: number | string;
  tipo?: string;
  descricao?: string;
  capaUrl?: string;
  pdfUrl?: string;
  categoria?: string;
  vendedorId?: string;
  vendedorNome?: string;
  vendedorSlug?: string;
}

// Dados de fallback para IDs antigos de teste (e1, e2, etc.)
const mockEbooks: Record<string, EbookData> = {
  e1: {
    id: "e1",
    titulo: "Guia Completo de Investimentos em Moçambique",
    autor: "Especialistas em Finanças Locais",
    categoria: "Finanças",
    preco: 250,
    descricao:
      "Aprenda a multiplicar o seu dinheiro investindo de forma inteligente no mercado moçambicano. Este guia prático cobre taxas de juro, imobiliário, pequenos negócios e tesouro direto local.",
  },
  e2: {
    id: "e2",
    titulo: "Produtividade Máxima: 30 Dias de Transformação",
    autor: "Instituto de Liderança e Eficácia",
    categoria: "Produtividade",
    preco: 180,
    descricao:
      "Técnicas comprovadas de gestão de tempo e foco para você produzir mais trabalhando com menos estresse no dia a dia.",
  },
  e3: {
    id: "e3",
    titulo: "Como Criar o Seu Negócio Online em Moçambique",
    autor: "Empreendedores Digitais de Moçambique",
    categoria: "Empreendedorismo",
    preco: 220,
    descricao:
      "Passo a passo prático para criar sua loja ou prestação de serviços na internet moçambicana, aceitando pagamentos por M-Pesa e e-Mola.",
  },
  e4: {
    id: "e4",
    titulo: "Nutrição e Saúde: Guia Prático para Africanos",
    autor: "Equipa de Nutrição Aplicada",
    categoria: "Saúde",
    preco: 150,
    descricao:
      "Orientações práticas sobre alimentação equilibrada com alimentos locais acessíveis, energia diária e prevenção para toda a família.",
  },
  e5: {
    id: "e5",
    titulo: "Inglês Básico para Negócios: 500 Frases Essenciais",
    autor: "Centro de Línguas Profissionais",
    categoria: "Idiomas",
    preco: 200,
    descricao:
      "Domine expressões usadas em reuniões, e-mails, negociações e atendimento a clientes internacionais com exemplos diretos.",
  },
  e6: {
    id: "e6",
    titulo: "Design Gráfico para Iniciantes com Canva",
    autor: "Estúdio Criativo Digital",
    categoria: "Design",
    preco: 190,
    descricao:
      "Crie artes profissionais para redes sociais, anúncios e apresentações sem precisar de softwares complexos.",
  },
};

export default function EbookDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const [ebook, setEbook] = useState<EbookData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      try {
        // Tentar buscar no Firestore
        const snap = await getDoc(doc(db, "livros", id));
        if (snap.exists()) {
          setEbook({ id: snap.id, ...snap.data() } as EbookData);
        } else if (mockEbooks[id]) {
          setEbook(mockEbooks[id]);
        }
      } catch (err) {
        console.error("Erro ao carregar e-book:", err);
        if (mockEbooks[id]) {
          setEbook(mockEbooks[id]);
        }
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  if (loading) {
    return (
      <>
        <Header />
        <main
          style={{
            background: "#080c14",
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            color: "#c9a84c",
            padding: "40px 20px",
          }}
        >
          <div style={{ marginBottom: "16px", animation: "pulse 1.5s infinite" }}>
            <IconEbook size={48} />
          </div>
          <p style={{ fontSize: "1.1rem", fontWeight: 600 }}>Carregando e-book...</p>
        </main>
        <Footer />
      </>
    );
  }

  if (!ebook) {
    return (
      <>
        <Header />
        <main
          style={{
            background: "#080c14",
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            color: "#f0f4f8",
            gap: "16px",
            padding: "40px 20px",
            textAlign: "center",
          }}
        >
          <div style={{ color: "#c9a84c", opacity: 0.55, marginBottom: "8px" }}>
            <IconEbook size={56} />
          </div>
          <h2 style={{ fontSize: "1.8rem", color: "#f0f4f8" }}>E-book não encontrado</h2>
          <p style={{ color: "#9baab8", maxWidth: "420px" }}>
            O material digital solicitado não está disponível no catálogo.
          </p>
          <Link
            href="/ebooks"
            style={{
              marginTop: "8px",
              padding: "12px 24px",
              background: "#c9a84c",
              color: "#0a0d14",
              borderRadius: "12px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            ← Voltar aos E-books
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const precoFormatado = typeof ebook.preco === "number" ? `${ebook.preco} MT` : ebook.preco;

  return (
    <>
      <Header />
      <main
        style={{
          background: "#080c14",
          minHeight: "100vh",
          paddingTop: "92px",
          paddingBottom: "80px",
        }}
      >
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 24px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "28px",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <Link
              href="/ebooks"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                color: "#f0f4f8",
                textDecoration: "none",
                fontSize: "0.9rem",
                fontWeight: 600,
                padding: "8px 16px",
                borderRadius: "50px",
                background: "#0d1320",
                border: "1px solid rgba(255,255,255,0.12)",
              }}
            >
              ← Voltar aos E-books
            </Link>

            <div style={{ fontSize: "0.85rem", color: "#9baab8" }}>
              <span>E-books</span>
              <span style={{ margin: "0 8px" }}>/</span>
              <span style={{ color: "#c9a84c", fontWeight: 700 }}>{ebook.categoria || "Geral"}</span>
            </div>
          </div>

          <div
            className="ebook-detail-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "360px 1fr",
              gap: "42px",
              alignItems: "flex-start",
            }}
          >
            {/* Coluna Esquerda */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  aspectRatio: "3 / 4.2",
                  maxHeight: "500px",
                  background: "#101726",
                  borderRadius: "18px",
                  overflow: "hidden",
                  border: "1px solid rgba(255,255,255,0.09)",
                  boxShadow: "0 16px 36px rgba(0, 0, 0, 0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {ebook.capaUrl ? (
                  <img
                    src={ebook.capaUrl}
                    alt={ebook.titulo}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <div style={{ opacity: 0.4, color: "#c9a84c" }}>
                    <IconEbook size={80} />
                  </div>
                )}

                <span
                  style={{
                    position: "absolute",
                    top: "14px",
                    left: "14px",
                    background: "rgba(201,168,76,0.15)",
                    color: "#f0d080",
                    fontSize: "0.75rem",
                    fontWeight: 800,
                    padding: "4px 12px",
                    borderRadius: "50px",
                  }}
                >
                  📱 E-book Digital
                </span>
              </div>

              <div
                style={{
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: "18px",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.35)",
                }}
              >
                <div>
                  <span style={{ color: "#9baab8", fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700 }}>
                    Preço de Acesso
                  </span>
                  <div
                    style={{
                      fontFamily: "var(--font-playfair), Georgia, serif",
                      fontSize: "2.35rem",
                      fontWeight: 800,
                      color: "#c9a84c",
                      lineHeight: 1.1,
                      marginTop: "4px",
                    }}
                  >
                    {precoFormatado}
                  </div>
                </div>

                {ebook.pdfUrl ? (
                  <Link
                    href={`/checkout?livroId=${ebook.id}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "10px",
                      width: "100%",
                      padding: "15px 20px",
                      background: "#c9a84c",
                      color: "#0a0d14",
                      fontWeight: 700,
                      fontSize: "1.02rem",
                      borderRadius: "12px",
                      textDecoration: "none",
                      textAlign: "center",
                    }}
                  >
                    <IconZap size={19} /> Comprar Agora ({precoFormatado})
                  </Link>
                ) : (
                  <button
                    disabled
                    style={{
                      width: "100%",
                      padding: "15px",
                      background: "#101726",
                      color: "#6b7280",
                      borderRadius: "12px",
                      border: "1px solid rgba(255,255,255,0.14)",
                      cursor: "not-allowed",
                      fontWeight: 600,
                    }}
                  >
                    Arquivo Indisponível
                  </button>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "10px", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "0.85rem", color: "#9baab8" }}>
                    <IconCheck size={16} style={{ color: "#c9a84c", flexShrink: 0 }} />
                    <span>Download imediato em PDF</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "0.85rem", color: "#9baab8" }}>
                    <IconCheck size={16} style={{ color: "#c9a84c", flexShrink: 0 }} />
                    <span>Acesso vitalício no celular, tablet e PC</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "0.85rem", color: "#9baab8" }}>
                    <IconLock size={16} style={{ color: "#c9a84c", flexShrink: 0 }} />
                    <span>Pagamento seguro via M-Pesa / e-Mola</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Coluna Direita */}
            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }}>
                  <span
                    style={{
                      display: "inline-block",
                      background: "rgba(201,168,76,0.15)",
                      color: "#f0d080",
                      border: "1px solid rgba(201,168,76,0.3)",
                      padding: "5px 14px",
                      borderRadius: "50px",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {ebook.categoria || "E-book"}
                  </span>

                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      color: "#fbbf24",
                      fontSize: "0.84rem",
                      fontWeight: 700,
                      background: "rgba(245,158,11,0.15)",
                      padding: "5px 12px",
                      borderRadius: "50px",
                    }}
                  >
                    <IconStar size={14} filled style={{ color: "#D97706" }} /> 5.0 (Recomendado)
                  </span>

                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      color: "#9baab8",
                      fontSize: "0.85rem",
                    }}
                  >
                    <IconFileText size={15} /> Formato PDF Digital
                  </span>
                </div>

                <h1
                  style={{
                    fontFamily: "var(--font-playfair), Georgia, serif",
                    fontSize: "clamp(1.9rem, 4vw, 3rem)",
                    fontWeight: 700,
                    color: "#f0f4f8",
                    lineHeight: 1.18,
                    marginBottom: "16px",
                  }}
                >
                  {ebook.titulo}
                </h1>

                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "10px",
                    background: "#0d1320",
                    border: "1px solid rgba(255,255,255,0.09)",
                    padding: "10px 18px",
                    borderRadius: "14px",
                    maxWidth: "100%",
                  }}
                >
                  <div
                    style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "50%",
                      background: "rgba(201,168,76,0.15)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#c9a84c",
                      flexShrink: 0,
                    }}
                  >
                    <IconUser size={18} />
                  </div>
                  <div>
                    <span style={{ display: "block", color: "#6b7280", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>
                      Autor / Publicado por
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <strong style={{ color: "#f0f4f8", fontSize: "1.05rem", fontWeight: 700 }}>
                        {ebook.autor || ebook.vendedorNome || "Autor Especialista"}
                      </strong>
                      <Link
                        href={`/autor/${ebook.vendedorSlug || "sabedoria-digital"}`}
                        style={{
                          fontSize: "0.78rem",
                          color: "#c9a84c",
                          fontWeight: 700,
                          textDecoration: "none",
                        }}
                      >
                        Ver loja do autor →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: "20px",
                  padding: "28px",
                  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.35)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    marginBottom: "18px",
                    paddingBottom: "14px",
                    borderBottom: "1px solid rgba(255,255,255,0.07)",
                  }}
                >
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "10px",
                      background: "rgba(201,168,76,0.15)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#c9a84c",
                    }}
                  >
                    <IconFileText size={20} />
                  </div>
                  <div>
                    <h2
                      style={{
                        fontFamily: "var(--font-playfair), Georgia, serif",
                        fontSize: "1.4rem",
                        fontWeight: 700,
                        color: "#f0f4f8",
                        margin: 0,
                      }}
                    >
                      Descrição do E-book
                    </h2>
                    <span style={{ color: "#6b7280", fontSize: "0.82rem" }}>
                      Conteúdo e objetivo deste material prático
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    color: "#e2e8f0",
                    fontSize: "1.03rem",
                    lineHeight: 1.8,
                    whiteSpace: "pre-line",
                  }}
                >
                  {ebook.descricao && ebook.descricao.trim().length > 0 ? (
                    ebook.descricao
                  ) : (
                    <span style={{ color: "#6b7280", fontStyle: "italic" }}>
                      Nenhuma descrição detalhada foi informada para este e-book no momento.
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "14px",
                }}
              >
                <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "16px 18px" }}>
                  <span style={{ display: "block", color: "#6b7280", fontSize: "0.75rem", textTransform: "uppercase", marginBottom: "4px" }}>
                    Formato do Ficheiro
                  </span>
                  <strong style={{ color: "#f0f4f8", fontSize: "0.94rem" }}>
                    PDF Digital (Leitura Imediata)
                  </strong>
                </div>

                <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "16px 18px" }}>
                  <span style={{ display: "block", color: "#6b7280", fontSize: "0.75rem", textTransform: "uppercase", marginBottom: "4px" }}>
                    Entrega
                  </span>
                  <strong style={{ color: "#c9a84c", fontSize: "0.94rem" }}>
                    Download Imediato após pagamento
                  </strong>
                </div>

                <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "16px 18px" }}>
                  <span style={{ display: "block", color: "#6b7280", fontSize: "0.75rem", textTransform: "uppercase", marginBottom: "4px" }}>
                    Compatibilidade
                  </span>
                  <strong style={{ color: "#f0f4f8", fontSize: "0.94rem" }}>
                    Celular, Computador, Tablet & Kindle
                  </strong>
                </div>
              </div>

              <AvaliacoesDenuncia
                materialId={ebook.id}
                materialTitulo={ebook.titulo}
                materialTipo="ebook"
                vendedorId={ebook.vendedorId}
              />
            </div>
          </div>
        </div>
      </main>
      <Footer />

      <style jsx>{`
        @media (max-width: 860px) {
          .ebook-detail-grid {
            grid-template-columns: 1fr !important;
            gap: 28px !important;
          }
        }
      `}</style>
    </>
  );
}
