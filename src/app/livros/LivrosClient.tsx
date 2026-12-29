"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FadeIn from "@/components/FadeIn";
import BookMarquee from "@/components/BookMarquee";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/firebase";
import { fetchPublicLivros, type LivroItem } from "@/utils/firestoreRest";
import {
  IconBriefcase,
  IconBrain,
  IconCoins,
  IconMessage,
  IconTarget,
  IconClock,
  IconRocket,
  IconShield,
  IconHeart,
  IconGlobe,
  IconBook,
  IconEbook,
  IconStar,
} from "@/components/Icons";

const categorias = [
  { icon: IconBriefcase, label: "Negócios" },
  { icon: IconBrain, label: "Desenvolvimento Pessoal" },
  { icon: IconCoins, label: "Finanças & Riqueza" },
  { icon: IconGlobe, label: "Marketing Digital" },
  { icon: IconTarget, label: "Vendas & Negociação" },
  { icon: IconShield, label: "Filosofia & Estoicismo" },
  { icon: IconHeart, label: "Inteligência Emocional" },
  { icon: IconClock, label: "Produtividade & Foco" },
  { icon: IconRocket, label: "Liderança & Gestão" },
  { icon: IconMessage, label: "Comunicação & Oratória" },
];

function EstrelaRating({ rating = 5 }: { rating?: number }) {
  return (
    <div style={{ display: "inline-flex", gap: "2px" }}>
      {Array.from({ length: 5 }).map((_, idx) => (
        <IconStar
          key={idx}
          size={13}
          filled={idx < Math.floor(rating)}
          style={{ color: "#c9a84c" }}
        />
      ))}
    </div>
  );
}

function LivrosClientInner({ initialLivros }: { initialLivros: LivroItem[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryParam = searchParams.get("q") || "";
  const [livros, setLivros] = useState<LivroItem[]>(initialLivros);
  const [loading, setLoading] = useState(initialLivros.length === 0);
  const [erro, setErro] = useState<string | null>(null);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);
  const [tipoFiltro, setTipoFiltro] = useState<"todos" | "livro" | "ebook">("todos");
  const [prevQueryParam, setPrevQueryParam] = useState(queryParam);
  const [busca, setBusca] = useState(queryParam);
  const [reloadTick, setReloadTick] = useState(0);

  if (prevQueryParam !== queryParam) {
    setPrevQueryParam(queryParam);
    setBusca(queryParam);
  }

  useEffect(() => {
    if (initialLivros.length > 0 && reloadTick === 0) return;

    let ativo = true;
    async function buscarLivros() {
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
        if (!ativo) return;
        setLivros(lista);
        setErro(null);
      } catch (err) {
        console.error("Erro ao buscar livros:", err);
        if (ativo) {
          setErro("Não foi possível carregar os livros neste momento. Tente novamente.");
        }
      } finally {
        if (ativo) setLoading(false);
      }
    }
    buscarLivros();
    return () => {
      ativo = false;
    };
  }, [initialLivros.length, reloadTick]);

  const handleRecarregar = () => {
    setLoading(true);
    setErro(null);
    setReloadTick((n) => n + 1);
  };

  return (
    <>
      <Header />
      <main style={{ background: "#0a0d14", minHeight: "100vh" }}>
        {/* ===== HERO SEM VELAS + ESTEIRA DE LIVROS REAIS ===== */}
        <section
          className="livros-hero"
          style={{
            position: "relative",
            background:
              "linear-gradient(155deg, #090d16 0%, #0f1b2d 48%, #0a0d14 100%)",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "-20%",
              right: "-5%",
              width: "520px",
              height: "520px",
              borderRadius: "50%",
              background:
                "radial-gradient(circle, rgba(201,168,76,0.12) 0%, transparent 65%)",
              pointerEvents: "none",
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
                color: "#c9a84c",
                fontSize: "0.78rem",
                fontWeight: 700,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                marginBottom: "10px",
              }}
            >
              Livraria Digital KHARINA
            </p>
            <h1
              style={{
                fontFamily: "var(--font-playfair), Georgia, serif",
                fontSize: "clamp(1.9rem, 4.6vw, 3.2rem)",
                fontWeight: 700,
                color: "#f0f4f8",
                lineHeight: 1.15,
                marginBottom: "14px",
              }}
            >
              Obras que transformam
              <br />
              <span style={{ color: "#c9a84c" }}>mentes e vidas.</span>
            </h1>
            <p
              style={{
                color: "rgba(240,244,248,0.72)",
                fontSize: "0.98rem",
                maxWidth: "500px",
                lineHeight: 1.65,
                marginBottom: "24px",
              }}
            >
              {livros.length > 0
                ? `${livros.length} livros e guias digitais em PDF.`
                : "Livros e guias digitais em PDF."}{" "}
              Download imediato, acesso vitalício e pagamento local via M-Pesa ou e-Mola.
            </p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <Link href="#colecao" className="btn-primary">
                Ver Colecção Completa
              </Link>
              <Link href="/" className="btn-outline" style={{ fontSize: "0.88rem" }}>
                ← Voltar ao Início
              </Link>
            </div>
          </div>

          {/* Esteira / Rodapé do Hero com 6 livros reais deslizando suavemente */}
          {(() => {
            const priorityKeys = [
              "o homem mais rico da babilônia",
              "os segredos da mente milionária",
              "meditações",
              "manual de empreendedorismo",
              "planejamento financeiro",
              "marketing digital",
            ];
            const comCapa = livros.filter((l) => Boolean(l.capaUrl));
            const escolhidos: LivroItem[] = [];
            for (const key of priorityKeys) {
              const match = comCapa.find((l) =>
                l.titulo.toLowerCase().includes(key)
              );
              if (match && !escolhidos.some((e) => e.id === match.id)) {
                escolhidos.push(match);
              }
            }
            for (const item of comCapa) {
              if (escolhidos.length >= 6) break;
              if (!escolhidos.some((e) => e.id === item.id)) {
                escolhidos.push(item);
              }
            }
            return (
              <BookMarquee
                items={escolhidos.map((item) => ({
                  id: item.id,
                  href: `/livros/${item.id}`,
                  titulo: item.titulo,
                  preco: item.preco,
                  capaUrl: item.capaUrl,
                }))}
              />
            );
          })()}
        </section>

        {/* ===== CATEGORIAS ===== */}
        <section className="livros-filtros" style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <FadeIn>
            <h2
              style={{
                fontFamily: "var(--font-playfair), Georgia, serif",
                fontSize: "1.4rem",
                fontWeight: 700,
                color: "#f0f4f8",
                marginBottom: "20px",
              }}
            >
              Navegar por Categoria
            </h2>
          </FadeIn>
          <FadeIn delay={80}>
            <div
              style={{
                display: "flex",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <button
                id="cat-livros-todos"
                onClick={() => setCategoriaSelecionada(null)}
                style={{
                  background: !categoriaSelecionada ? "rgba(201,168,76,0.18)" : "rgba(255,255,255,0.05)",
                  border: `1px solid ${!categoriaSelecionada ? "#c9a84c" : "rgba(255,255,255,0.1)"}`,
                  borderRadius: "50px",
                  padding: "8px 18px",
                  color: !categoriaSelecionada ? "#c9a84c" : "rgba(240,244,248,0.75)",
                  fontSize: "0.88rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontWeight: !categoriaSelecionada ? 700 : 500,
                  transition: "all 0.2s ease",
                }}
              >
                Todos
              </button>
              {categorias.map((cat, i) => {
                const ativo = categoriaSelecionada === cat.label;
                return (
                  <button
                    key={cat.label}
                    id={`cat-livros-${i}`}
                    onClick={() => setCategoriaSelecionada(ativo ? null : cat.label)}
                    style={{
                      background: ativo ? "rgba(201,168,76,0.18)" : "rgba(255,255,255,0.05)",
                      border: `1px solid ${ativo ? "#c9a84c" : "rgba(255,255,255,0.1)"}`,
                      borderRadius: "50px",
                      padding: "8px 18px",
                      color: ativo ? "#c9a84c" : "rgba(240,244,248,0.75)",
                      fontSize: "0.88rem",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontWeight: ativo ? 700 : 500,
                      transition: "all 0.2s ease",
                    }}
                  >
                    <cat.icon size={16} /> {cat.label}
                  </button>
                );
              })}
            </div>
          </FadeIn>
        </section>

        {/* ===== DESTAQUES ===== */}
        <section
          id="colecao"
          className="livros-colecao-sec"
          style={{ maxWidth: "1200px", margin: "0 auto" }}
        >
          <FadeIn>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "28px",
                flexWrap: "wrap",
                gap: "16px",
              }}
            >
              <h2
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontSize: "1.6rem",
                  fontWeight: 700,
                  color: "#f0f4f8",
                  margin: 0,
                }}
              >
                Catálogo de Obras
              </h2>

              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <div style={{ position: "relative" }}>
                  <input
                    type="search"
                    placeholder="Filtrar por título ou autor..."
                    value={busca}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBusca(val);
                      if (!val && queryParam) {
                        router.replace("/livros", { scroll: false });
                      }
                    }}
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.12)",
                      borderRadius: "50px",
                      padding: "6px 14px",
                      color: "#f0f4f8",
                      fontSize: "0.82rem",
                      outline: "none",
                      minWidth: "200px",
                    }}
                  />
                </div>

                {/* Abas de Tipo: Todos | Livros | E-books */}
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={() => setTipoFiltro("todos")}
                    style={{
                      background: tipoFiltro === "todos" ? "rgba(201,168,76,0.2)" : "rgba(255,255,255,0.05)",
                      border: `1px solid ${tipoFiltro === "todos" ? "#c9a84c" : "rgba(255,255,255,0.1)"}`,
                      borderRadius: "50px",
                      padding: "6px 16px",
                      color: tipoFiltro === "todos" ? "#c9a84c" : "rgba(240,244,248,0.6)",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      fontWeight: tipoFiltro === "todos" ? 700 : 500,
                    }}
                  >
                    Todos
                  </button>
                  <button
                    onClick={() => setTipoFiltro("livro")}
                    style={{
                      background: tipoFiltro === "livro" ? "rgba(201,168,76,0.2)" : "rgba(255,255,255,0.05)",
                      border: `1px solid ${tipoFiltro === "livro" ? "#c9a84c" : "rgba(255,255,255,0.1)"}`,
                      borderRadius: "50px",
                      padding: "6px 16px",
                      color: tipoFiltro === "livro" ? "#c9a84c" : "rgba(240,244,248,0.6)",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      fontWeight: tipoFiltro === "livro" ? 700 : 500,
                    }}
                  >
                    Livros
                  </button>
                  <button
                    onClick={() => setTipoFiltro("ebook")}
                    style={{
                      background: tipoFiltro === "ebook" ? "rgba(52,211,153,0.2)" : "rgba(255,255,255,0.05)",
                      border: `1px solid ${tipoFiltro === "ebook" ? "#34d399" : "rgba(255,255,255,0.1)"}`,
                      borderRadius: "50px",
                      padding: "6px 16px",
                      color: tipoFiltro === "ebook" ? "#34d399" : "rgba(240,244,248,0.6)",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      fontWeight: tipoFiltro === "ebook" ? 700 : 500,
                    }}
                  >
                    E-books
                  </button>
                </div>
              </div>
            </div>
          </FadeIn>

          {loading ? (
            <div style={{ textAlign: "center", padding: "60px 0", color: "#c9a84c" }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}>
                <IconBook size={32} />
              </div>
              <p style={{ fontSize: "1rem" }}>Carregando acervo de livros...</p>
            </div>
          ) : erro ? (
            <div
              style={{
                textAlign: "center",
                padding: "48px 20px",
                background: "rgba(239,68,68,0.08)",
                borderRadius: "16px",
                border: "1px solid rgba(239,68,68,0.25)",
              }}
            >
              <p style={{ color: "#fca5a5", fontSize: "0.95rem", marginBottom: "16px" }}>{erro}</p>
              <button
                onClick={handleRecarregar}
                style={{
                  background: "#c9a84c",
                  color: "#0a0d14",
                  border: "none",
                  borderRadius: "50px",
                  padding: "10px 24px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Tentar novamente
              </button>
            </div>
          ) : (() => {
            const termo = busca.trim().toLowerCase();
            const livrosFiltrados = livros.filter((l) => {
              const matchCat = categoriaSelecionada
                ? l.categoria?.toLowerCase() === categoriaSelecionada.toLowerCase()
                : true;
              const matchTipo = tipoFiltro === "todos"
                ? true
                : (l.tipo || "livro") === tipoFiltro;
              const matchBusca = !termo
                ? true
                : (l.titulo || "").toLowerCase().includes(termo) ||
                  (l.autor || "").toLowerCase().includes(termo) ||
                  (l.categoria || "").toLowerCase().includes(termo);
              return matchCat && matchTipo && matchBusca;
            });

            if (livrosFiltrados.length === 0) {
              return (
                <div
                  style={{
                    textAlign: "center",
                    padding: "60px 20px",
                    background: "rgba(255,255,255,0.02)",
                    borderRadius: "16px",
                    border: "1px dashed rgba(255,255,255,0.1)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px", color: "rgba(201,168,76,0.5)" }}>
                    {tipoFiltro === "ebook" ? <IconEbook size={48} /> : <IconBook size={48} />}
                  </div>
                  <h3 style={{ color: "#f0f4f8", fontSize: "1.2rem", marginBottom: "8px" }}>
                    Nenhum {tipoFiltro === "ebook" ? "e-book" : "livro"} encontrado
                  </h3>
                  <p style={{ color: "rgba(240,244,248,0.5)", fontSize: "0.9rem" }}>
                    {termo || categoriaSelecionada
                      ? "Não há títulos que correspondam aos filtros aplicados."
                      : "Novas obras serão adicionadas em breve."}
                  </p>
                </div>
              );
            }

            return (
              <div
                className="livros-catalogo-grid"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                  gap: "24px",
                }}
              >
                {livrosFiltrados.map((livro) => {
                  const isEbook = livro.tipo === "ebook";
                  return (
                    <Link
                      key={livro.id}
                      href={`/livros/${livro.id}`}
                      id={`livro-${livro.id}`}
                      style={{ textDecoration: "none", display: "block" }}
                    >
                      <div
                        style={{
                          background: "rgba(255,255,255,0.04)",
                          border: isEbook ? "1px solid rgba(52,211,153,0.25)" : "1px solid rgba(255,255,255,0.07)",
                          borderRadius: "16px",
                          overflow: "hidden",
                          transition: "all 0.35s ease",
                        }}
                        onMouseEnter={(e) => {
                          const el = e.currentTarget as HTMLElement;
                          el.style.transform = "translateY(-6px)";
                          el.style.borderColor = isEbook ? "#34d399" : "rgba(201,168,76,0.5)";
                          el.style.boxShadow = "0 20px 40px rgba(0,0,0,0.5)";
                        }}
                        onMouseLeave={(e) => {
                          const el = e.currentTarget as HTMLElement;
                          el.style.transform = "translateY(0)";
                          el.style.borderColor = isEbook ? "rgba(52,211,153,0.25)" : "rgba(255,255,255,0.07)";
                          el.style.boxShadow = "none";
                        }}
                      >
                        <div
                          className="livro-card-capa"
                          style={{
                            height: "280px",
                            position: "relative",
                            background: isEbook ? "#0b1612" : "#161b26",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            overflow: "hidden",
                          }}
                        >
                          {livro.capaUrl ? (
                            <img
                              src={livro.capaUrl}
                              alt={livro.titulo}
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                          ) : (
                            <div style={{ opacity: 0.35, color: isEbook ? "#34d399" : "#c9a84c" }}>
                              {isEbook ? <IconEbook size={54} /> : <IconBook size={54} />}
                            </div>
                          )}
                          <span
                            style={{
                              position: "absolute",
                              top: "12px",
                              left: "12px",
                              background: isEbook ? "rgba(52,211,153,0.9)" : "rgba(201,168,76,0.9)",
                              color: "#0a0d14",
                              fontSize: "0.7rem",
                              fontWeight: 800,
                              letterSpacing: "0.05em",
                              padding: "3px 10px",
                              borderRadius: "50px",
                            }}
                          >
                            {isEbook ? "E-book" : "Livro"}
                          </span>
                        </div>

                        <div className="livro-card-info" style={{ padding: "18px" }}>
                          <p
                            style={{
                              color: isEbook ? "#34d399" : "#c9a84c",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              letterSpacing: "0.08em",
                              textTransform: "uppercase",
                              marginBottom: "6px",
                            }}
                          >
                            {livro.categoria || (isEbook ? "E-book" : "Livro")}
                          </p>
                          <h3
                            style={{
                              fontFamily: "var(--font-playfair), Georgia, serif",
                              color: "#f0f4f8",
                              fontSize: "1.05rem",
                              fontWeight: 700,
                              marginBottom: "4px",
                              lineHeight: 1.3,
                            }}
                          >
                            {livro.titulo}
                          </h3>
                          <p
                            style={{
                              color: "#9baab8",
                              fontSize: "0.85rem",
                              marginBottom: "12px",
                            }}
                          >
                            {livro.autor}
                          </p>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              marginBottom: "14px",
                            }}
                          >
                            <EstrelaRating rating={5} />
                            <span style={{ color: "#5a6a7a", fontSize: "0.75rem" }}>
                              (Novo)
                            </span>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <span
                              style={{
                                fontFamily: "var(--font-playfair), Georgia, serif",
                                color: isEbook ? "#34d399" : "#c9a84c",
                                fontSize: "1.2rem",
                                fontWeight: 700,
                              }}
                            >
                              {livro.preco} MT
                            </span>
                            <span style={{ color: "#5a6a7a", fontSize: "0.75rem" }}>
                              {isEbook ? "E-book Digital" : "Livro Digital"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            );
          })()}
        </section>

        <style>{`
          .livros-hero {
            height: auto;
            padding: 112px 40px 28px;
          }
          .livros-filtros {
            padding: 32px 40px 0;
          }
          .livros-colecao-sec {
            padding: 48px 40px 80px;
          }
          @media (max-width: 768px) {
            .livros-hero {
              height: auto !important;
              min-height: 0 !important;
              padding: 88px 16px 22px !important;
            }
            .livros-filtros {
              padding: 24px 16px 0 !important;
            }
            .livros-colecao-sec {
              padding: 24px 12px 50px !important;
            }
            .livros-catalogo-grid {
              grid-template-columns: repeat(2, 1fr) !important;
              gap: 12px !important;
            }
            .livro-card-capa {
              height: 185px !important;
            }
            .livro-card-info {
              padding: 12px 10px !important;
            }
            .livro-card-info h3 {
              font-size: 0.9rem !important;
              line-height: 1.25 !important;
            }
            .livro-card-info p {
              font-size: 0.75rem !important;
            }
          }
        `}</style>
      </main>
      <Footer />
    </>
  );
}

export default function LivrosClient({ initialLivros }: { initialLivros: LivroItem[] }) {
  return (
    <Suspense fallback={<div style={{ background: "#0a0d14", minHeight: "100vh" }} />}>
      <LivrosClientInner initialLivros={initialLivros} />
    </Suspense>
  );
}

