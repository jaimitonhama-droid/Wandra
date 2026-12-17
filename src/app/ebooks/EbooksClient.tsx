"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FadeIn from "@/components/FadeIn";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/firebase";
import { fetchPublicLivros, type LivroItem } from "@/utils/firestoreRest";
import { IconEbook, IconZap } from "@/components/Icons";

const categoriasEbook = [
  "Todos",
  "Negócios",
  "Desenvolvimento Pessoal",
  "Finanças & Riqueza",
  "Marketing Digital",
  "Vendas & Negociação",
  "Filosofia & Estoicismo",
  "Inteligência Emocional",
  "Produtividade & Foco",
  "Liderança & Gestão",
  "Comunicação & Oratória",
];

export default function EbooksClient({ initialEbooks }: { initialEbooks: LivroItem[] }) {
  const [realEbooks, setRealEbooks] = useState<LivroItem[]>(initialEbooks);
  const [loading, setLoading] = useState(initialEbooks.length === 0);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState("Todos");

  useEffect(() => {
    if (initialEbooks.length > 0) return;

    let ativo = true;
    async function carregarEbooks() {
      try {
        let lista = await fetchPublicLivros();
        if (lista.length === 0) {
          const snapshot = await getDocs(collection(db, "livros"));
          lista = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as LivroItem[];
          lista.sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
        }
        if (ativo) {
          setRealEbooks(lista.filter((l) => l.tipo === "ebook"));
        }
      } catch (err) {
        console.error("Erro ao carregar ebooks:", err);
      } finally {
        if (ativo) setLoading(false);
      }
    }
    carregarEbooks();
    return () => {
      ativo = false;
    };
  }, [initialEbooks.length]);

  const realEbooksFiltrados =
    categoriaSelecionada === "Todos"
      ? realEbooks
      : realEbooks.filter(
          (reb) => (reb.categoria || "").toLowerCase() === categoriaSelecionada.toLowerCase()
        );

  return (
    <>
      <Header />
      <main style={{ background: "#0a0e0a", minHeight: "100vh" }}>
        {/* ===== HERO ===== */}
        <section
          className="ebooks-page-hero"
          style={{
            position: "relative",
            display: "flex",
            alignItems: "flex-end",
            overflow: "hidden",
          }}
        >
          <Image
            src="/hero_ebooks.jpg"
            alt="Loja de E-books"
            fill
            priority
            style={{ objectFit: "cover" }}
            sizes="100vw"
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(10,14,10,0.45) 0%, rgba(10,14,10,0.88) 60%, rgba(10,14,10,1) 100%)",
            }}
          />
          <div
            style={{
              position: "relative",
              zIndex: 1,
              maxWidth: "1200px",
              margin: "0 auto",
              width: "100%",
            }}
          >
            <p
              style={{
                color: "#34d399",
                fontSize: "0.8rem",
                fontWeight: 700,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                marginBottom: "12px",
              }}
            >
              Loja de E-books
            </p>
            <h1
              style={{
                fontFamily: "var(--font-playfair), Georgia, serif",
                fontSize: "clamp(2rem, 5vw, 3.5rem)",
                fontWeight: 700,
                color: "#f0f4f8",
                lineHeight: 1.15,
                marginBottom: "16px",
                textShadow: "0 2px 20px rgba(0,0,0,0.6)",
              }}
            >
              Conhecimento prático.
              <br />
              <span style={{ color: "#34d399" }}>Resultados imediatos.</span>
            </h1>
            <p
              style={{
                color: "rgba(240,244,248,0.78)",
                fontSize: "1rem",
                maxWidth: "480px",
                lineHeight: 1.7,
                marginBottom: "28px",
              }}
            >
              Guias práticos escritos por especialistas. Conteúdo directo,
              aplicável e acessível. Download imediato após a compra.
            </p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <Link
                href="#ebooks"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "14px 32px",
                  background: "linear-gradient(135deg, #16a34a, #34d399)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  borderRadius: "50px",
                  textDecoration: "none",
                }}
              >
                Explorar E-books
              </Link>
              <Link
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "13px 28px",
                  background: "rgba(255,255,255,0.08)",
                  color: "#f0f4f8",
                  fontWeight: 600,
                  fontSize: "0.88rem",
                  borderRadius: "50px",
                  textDecoration: "none",
                  border: "1px solid rgba(255,255,255,0.18)",
                }}
              >
                ← Voltar ao Início
              </Link>
            </div>
          </div>
        </section>

        {/* ===== FILTROS ===== */}
        <section className="ebooks-page-filtros" style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <FadeIn>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {categoriasEbook.map((cat, i) => {
                const ativo = categoriaSelecionada === cat;
                return (
                  <button
                    key={cat}
                    id={`cat-ebook-${i}`}
                    onClick={() => setCategoriaSelecionada(cat)}
                    style={{
                      background: ativo ? "rgba(52,211,153,0.16)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${ativo ? "rgba(52,211,153,0.55)" : "rgba(255,255,255,0.08)"}`,
                      borderRadius: "50px",
                      padding: "8px 18px",
                      color: ativo ? "#34d399" : "rgba(240,244,248,0.65)",
                      fontWeight: ativo ? 700 : 500,
                      fontSize: "0.85rem",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </FadeIn>
        </section>

        {/* ===== GRELHA DE EBOOKS ===== */}
        <section
          id="ebooks"
          className="ebooks-page-grid-sec"
          style={{ maxWidth: "1200px", margin: "0 auto" }}
        >
          {loading ? (
            <div style={{ textAlign: "center", padding: "48px 0", color: "#34d399" }}>
              Carregando e-books da plataforma...
            </div>
          ) : realEbooksFiltrados.length > 0 ? (
            <div style={{ marginBottom: "48px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "20px" }}>
                <IconZap size={20} className="text-emerald-400" />
                <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#34d399", fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>
                  E-books Disponíveis
                </h2>
              </div>
              <div
                className="ebooks-grid-2cols"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                  gap: "20px",
                }}
              >
                {realEbooksFiltrados.map((reb) => (
                  <Link key={reb.id} id={`ebook-${reb.id}`} href={`/livros/${reb.id}`} style={{ textDecoration: "none", display: "block", height: "100%" }}>
                    <div
                      style={{
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(52,211,153,0.3)",
                        borderRadius: "18px",
                        overflow: "hidden",
                        transition: "all 0.35s ease",
                        display: "flex",
                        flexDirection: "column",
                        height: "100%",
                      }}
                    >
                      <div style={{ height: "220px", position: "relative", background: "#0b1612" }}>
                        {reb.capaUrl ? (
                          <img src={reb.capaUrl} alt={reb.titulo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                          <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#34d399", opacity: 0.4 }}>
                            <IconEbook size={44} />
                          </div>
                        )}
                        <span style={{
                          position: "absolute",
                          top: "10px",
                          left: "10px",
                          background: "#34d399",
                          color: "#060910",
                          fontSize: "0.7rem",
                          fontWeight: 800,
                          padding: "3px 10px",
                          borderRadius: "50px",
                        }}>
                          E-book
                        </span>
                      </div>
                      <div style={{ padding: "18px", flex: 1, display: "flex", flexDirection: "column" }}>
                        <span style={{ color: "#34d399", fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", marginBottom: "6px" }}>
                          {reb.categoria || "E-book"}
                        </span>
                        <h3 style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#f0f4f8", fontSize: "1.05rem", fontWeight: 700, margin: "0 0 8px" }}>
                          {reb.titulo}
                        </h3>
                        <p style={{ color: "#9baab8", fontSize: "0.85rem", margin: "0 0 16px" }}>
                          {reb.autor}
                        </p>
                        <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                          <span style={{ color: "#34d399", fontWeight: 700, fontSize: "1.15rem" }}>
                            {reb.preco} MT
                          </span>
                          <span style={{ background: "rgba(52,211,153,0.15)", color: "#34d399", border: "1px solid rgba(52,211,153,0.3)", padding: "4px 12px", borderRadius: "50px", fontSize: "0.75rem", fontWeight: 600 }}>
                            Acessar →
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div style={{
              textAlign: "center",
              padding: "60px 20px",
              background: "rgba(255,255,255,0.02)",
              borderRadius: "16px",
              border: "1px dashed rgba(52,211,153,0.2)",
            }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px", color: "rgba(52,211,153,0.5)" }}>
                <IconEbook size={48} />
              </div>
              <h3 style={{ color: "#f0f4f8", fontSize: "1.2rem", marginBottom: "8px" }}>
                Nenhum e-book encontrado nesta categoria
              </h3>
              <p style={{ color: "rgba(240,244,248,0.6)", fontSize: "0.9rem", marginBottom: "18px" }}>
                Selecione &ldquo;Todos&rdquo; para ver os e-books disponíveis ou explore a livraria completa.
              </p>
              <button
                onClick={() => setCategoriaSelecionada("Todos")}
                style={{
                  background: "#34d399",
                  color: "#060910",
                  border: "none",
                  borderRadius: "50px",
                  padding: "10px 22px",
                  fontWeight: 700,
                  cursor: "pointer",
                  marginRight: "10px",
                }}
              >
                Ver Todos E-books
              </button>
              <Link
                href="/livros"
                style={{
                  display: "inline-block",
                  padding: "10px 22px",
                  borderRadius: "50px",
                  border: "1px solid rgba(255,255,255,0.18)",
                  color: "#f0f4f8",
                  textDecoration: "none",
                  fontSize: "0.9rem",
                  fontWeight: 600,
                }}
              >
                Ir para Livros →
              </Link>
            </div>
          )}
        </section>

        <style>{`
          .ebooks-page-hero {
            height: 440px;
            padding: 0 40px 60px;
          }
          .ebooks-page-filtros {
            padding: 36px 40px 0;
          }
          .ebooks-page-grid-sec {
            padding: 32px 40px 80px;
          }
          @media (max-width: 768px) {
            .ebooks-page-hero {
              height: auto !important;
              min-height: 320px !important;
              padding: 90px 16px 36px !important;
            }
            .ebooks-page-filtros {
              padding: 24px 16px 0 !important;
            }
            .ebooks-page-grid-sec {
              padding: 24px 12px 50px !important;
            }
            .ebooks-grid-2cols {
              grid-template-columns: repeat(2, 1fr) !important;
              gap: 12px !important;
            }
          }
        `}</style>
      </main>
      <Footer />
    </>
  );
}

