"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FadeIn from "@/components/FadeIn";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/firebase";
import {
  fetchPublicCursos,
  fetchPublicLivros,
  type LivroItem,
} from "@/utils/firestoreRest";
import { CursoMarketplace } from "@/utils/marketplace";
import { IconVideo, IconEbook, IconBook } from "@/components/Icons";

const cursosFallback: CursoMarketplace[] = [
  {
    id: "PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH",
    titulo: "Curso de FOREX 2026 - Do Zero para Iniciantes",
    nivel: "Iniciante",
    categoria: "Trading & Investimentos",
    preco: 950,
    capaUrl: "https://img.youtube.com/vi/d3f6dgIAInI/hqdefault.jpg",
    modulos: [
      {
        id: "mod-1",
        titulo: "Aulas",
        aulas: [{ id: "d3f6dgIAInI", titulo: "Aula 1", youtubeId: "d3f6dgIAInI" }],
      },
    ],
    vendedorId: "sabedoria-oficial",
    vendedorNome: "KHARINA",
    vendedorSlug: "sabedoria-digital",
    statusModeracao: "aprovado",
    ativo: true,
    criadoEm: "",
  },
  {
    id: "PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS",
    titulo: "Curso de Dropshipping Nacional em Moçambique",
    nivel: "Intermédio",
    categoria: "E-commerce & Negócios",
    preco: 950,
    capaUrl: "https://img.youtube.com/vi/o05s1jny60A/hqdefault.jpg",
    modulos: [
      {
        id: "mod-1",
        titulo: "Aulas",
        aulas: [{ id: "o05s1jny60A", titulo: "Aula 1", youtubeId: "o05s1jny60A" }],
      },
    ],
    vendedorId: "sabedoria-oficial",
    vendedorNome: "KHARINA",
    vendedorSlug: "sabedoria-digital",
    statusModeracao: "aprovado",
    ativo: true,
    criadoEm: "",
  },
];

export default function CursosClient({
  initialMateriais,
  initialCursos,
}: {
  initialMateriais: LivroItem[];
  initialCursos: CursoMarketplace[];
}) {
  const [materiais, setMateriais] = useState<LivroItem[]>(initialMateriais);
  const [cursos, setCursos] = useState<CursoMarketplace[]>(
    initialCursos.length > 0 ? initialCursos : cursosFallback
  );
  const [loading, setLoading] = useState(initialMateriais.length === 0);
  const [filtroCurso, setFiltroCurso] = useState("Todos");

  useEffect(() => {
    let ativo = true;
    async function carregarExtra() {
      try {
        if (initialMateriais.length === 0) {
          let lista = await fetchPublicLivros();
          if (lista.length === 0) {
            const snapshot = await getDocs(collection(db, "livros"));
            lista = snapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            })) as LivroItem[];
            lista.sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
          }
          if (ativo) setMateriais(lista);
        }
        if (initialCursos.length === 0) {
          const cs = await fetchPublicCursos();
          if (ativo && cs.length > 0) setCursos(cs);
        }
      } catch (err) {
        console.error("Erro ao carregar catálogo:", err);
      } finally {
        if (ativo) setLoading(false);
      }
    }
    void carregarExtra();
    return () => {
      ativo = false;
    };
  }, [initialMateriais.length, initialCursos.length]);

  const categoriasCursos = [
    "Todos",
    ...Array.from(new Set(cursos.map((c) => c.categoria).filter(Boolean))),
  ];

  const cursosFiltrados =
    filtroCurso === "Todos"
      ? cursos
      : cursos.filter((c) => c.categoria === filtroCurso || c.nivel === filtroCurso);

  const ebooks = materiais.filter((m) => m.tipo === "ebook");
  const livros = materiais.filter((m) => (m.tipo || "livro") === "livro");

  return (
    <>
      <Header />
      <main style={{ background: "#080c14", minHeight: "100vh", paddingTop: "88px" }}>
        {/* ===== HERO CLEAN ===== */}
        <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "18px 24px 0" }}>
          <div
            style={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "20px",
              padding: "32px",
              boxShadow: "0 4px 18px rgba(0, 0, 0, 0.35)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "24px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ flex: "1 1 420px" }}>
              <span
                style={{
                  display: "inline-block",
                  background: "rgba(201,168,76,0.15)",
                  color: "#f0d080",
                  padding: "4px 12px",
                  borderRadius: "999px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  marginBottom: "12px",
                }}
              >
                Academia de Vídeo-Aulas
              </span>
              <h1
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontSize: "clamp(1.75rem, 4vw, 2.75rem)",
                  fontWeight: 700,
                  color: "#f0f4f8",
                  lineHeight: 1.15,
                  marginBottom: "12px",
                }}
              >
                Aprenda habilidades{" "}
                <span style={{ color: "#c9a84c" }}>que geram resultados.</span>
              </h1>
              <p
                style={{
                  color: "#9baab8",
                  fontSize: "0.96rem",
                  maxWidth: "520px",
                  lineHeight: 1.65,
                  marginBottom: "20px",
                }}
              >
                Cursos práticos em vídeo ministrados por criadores e especialistas. Assista ao seu ritmo no computador ou celular.
              </p>

              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <Link href="#cursos" className="btn-primary">
                  <IconVideo size={16} /> Ver Vídeo-Aulas
                </Link>
                <Link href="#ebooks" className="btn-outline">
                  <IconEbook size={16} /> E-books
                </Link>
                <Link href="#livros" className="btn-outline">
                  <IconBook size={16} /> Livros
                </Link>
              </div>
            </div>

            <div
              style={{
                position: "relative",
                width: "260px",
                height: "180px",
                borderRadius: "16px",
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.09)",
                flexShrink: 0,
              }}
              className="hidden-mobile"
            >
              <Image src="/hero_cursos.jpg" alt="Plataforma de Cursos" fill priority style={{ objectFit: "cover" }} />
            </div>
          </div>
        </section>

        {/* ===== FILTROS ===== */}
        <section className="cursos-filtros" style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <FadeIn>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {categoriasCursos.map((f, i) => {
                const ativo = filtroCurso === f;
                return (
                  <button
                    key={f}
                    id={`filtro-curso-${i}`}
                    onClick={() => setFiltroCurso(f)}
                    style={{
                      background: ativo ? "#c9a84c" : "#0d1320",
                      border: `1px solid ${ativo ? "#c9a84c" : "rgba(255,255,255,0.14)"}`,
                      borderRadius: "50px",
                      padding: "8px 18px",
                      color: ativo ? "#0a0d14" : "#cbd5e1",
                      fontWeight: ativo ? 700 : 500,
                      fontSize: "0.85rem",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                    }}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </FadeIn>
        </section>

        {/* ===== GRELHA DE CURSOS ===== */}
        <section
          id="cursos"
          className="cursos-grid-sec"
          style={{ maxWidth: "1200px", margin: "0 auto" }}
        >
          <div className="cursos-grid">
            {cursosFiltrados.map((curso) => {
              const firstVideoId =
                curso.modulos?.[0]?.aulas?.[0]?.youtubeId || "d3f6dgIAInI";
              const totalAulas = (curso.modulos || []).reduce(
                (acc, m) => acc + (m.aulas?.length || 0),
                0
              );
              const capa =
                curso.capaUrl ||
                `https://img.youtube.com/vi/${firstVideoId}/hqdefault.jpg`;

              return (
                <Link
                  key={curso.id}
                  href={`/cursos/${curso.id}`}
                  id={`curso-${curso.id}`}
                  style={{ textDecoration: "none", display: "block", height: "100%" }}
                >
                  <div
                    style={{
                      background: "#0d1320",
                      border: "1px solid rgba(255,255,255,0.09)",
                      borderRadius: "18px",
                      overflow: "hidden",
                      transition: "all 0.25s ease",
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      boxShadow: "0 4px 16px rgba(0, 0, 0, 0.35)",
                    }}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(-5px)";
                      el.style.borderColor = "#c9a84c";
                      el.style.boxShadow = "0 14px 28px rgba(0, 0, 0, 0.35)";
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(0)";
                      el.style.borderColor = "rgba(255,255,255,0.09)";
                      el.style.boxShadow = "0 4px 16px rgba(0, 0, 0, 0.35)";
                    }}
                  >
                    <div
                      style={{
                        height: "170px",
                        position: "relative",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "#101726",
                      }}
                    >
                      <Image
                        src={capa}
                        alt={curso.titulo}
                        fill
                        unoptimized
                        style={{ objectFit: "cover" }}
                      />
                      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.22)" }} />

                      <span
                        style={{
                          position: "absolute",
                          top: "10px",
                          left: "10px",
                          background: "rgba(201,168,76,0.15)",
                          color: "#f0d080",
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          padding: "3px 10px",
                          borderRadius: "999px",
                        }}
                      >
                        {curso.categoria}
                      </span>

                      <div
                        style={{
                          position: "absolute",
                          width: "48px",
                          height: "48px",
                          borderRadius: "50%",
                          background: "#c9a84c",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: "0 4px 15px rgba(201, 168, 76, 0.45)",
                        }}
                      >
                        <div
                          style={{
                            width: 0,
                            height: 0,
                            borderTop: "8px solid transparent",
                            borderBottom: "8px solid transparent",
                            borderLeft: "14px solid white",
                            marginLeft: "4px",
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ padding: "16px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}>
                      <div>
                        <h3 style={{ color: "#f0f4f8", fontSize: "1rem", fontWeight: 700, margin: "0 0 6px 0", lineHeight: 1.35 }}>
                          {curso.titulo}
                        </h3>
                        <p style={{ color: "#9baab8", fontSize: "0.78rem", margin: 0 }}>
                          Por {curso.vendedorNome || "KHARINA"} · {totalAulas} {totalAulas === 1 ? "aula" : "aulas"}
                        </p>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "10px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                        <span style={{ color: "#c9a84c", fontWeight: 800, fontSize: "1.08rem" }}>
                          {Number(curso.preco).toLocaleString()} MT
                        </span>
                        <span style={{ color: "#c9a84c", fontSize: "0.8rem", fontWeight: 700 }}>
                          Ver Curso →
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ===== SECÇÃO DEDICADA DE E-BOOKS PUBLICADOS ===== */}
        <section
          id="ebooks"
          className="ebooks-sec"
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            borderTop: "1px solid rgba(255,255,255,0.09)",
          }}
        >
          <FadeIn>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "28px", flexWrap: "wrap", gap: "16px" }}>
              <div>
                <p style={{ color: "#c9a84c", fontSize: "0.78rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: "6px" }}>
                  Biblioteca Prática
                </p>
                <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "clamp(1.5rem, 3.2vw, 2.2rem)", fontWeight: 700, color: "#f0f4f8", margin: 0 }}>
                  E-books Publicados
                </h2>
                <p style={{ color: "#9baab8", fontSize: "0.94rem", margin: "6px 0 0" }}>
                  Guias rápidos e manuais práticos em formato digital.
                </p>
              </div>
              <Link
                href="/ebooks"
                style={{
                  color: "#f0d080",
                  fontSize: "0.88rem",
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 16px",
                  borderRadius: "50px",
                  background: "rgba(201,168,76,0.15)",
                  border: "1px solid rgba(201,168,76,0.3)",
                }}
              >
                Ver todos os E-books →
              </Link>
            </div>
          </FadeIn>

          {loading ? (
            <div style={{ textAlign: "center", padding: "40px", color: "#c9a84c" }}>Carregando e-books...</div>
          ) : ebooks.length === 0 ? (
            <div style={{
              background: "#0d1320",
              border: "1px dashed rgba(255,255,255,0.14)",
              borderRadius: "16px",
              padding: "48px 24px",
              textAlign: "center",
            }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px", color: "#c9a84c", opacity: 0.5 }}>
                <IconEbook size={44} />
              </div>
              <h3 style={{ color: "#f0f4f8", fontSize: "1.1rem", marginBottom: "6px" }}>Nenhum e-book publicado ainda</h3>
              <p style={{ color: "#9baab8", fontSize: "0.9rem", maxWidth: "450px", margin: "0 auto" }}>
                Novos guias e e-books serão disponibilizados aqui em breve.
              </p>
            </div>
          ) : (
            <div className="ebooks-grid">
              {ebooks.map((ebook) => (
                <Link key={ebook.id} href={`/livros/${ebook.id}`} style={{ textDecoration: "none", display: "block" }}>
                  <div
                    style={{
                      background: "#0d1320",
                      border: "1px solid rgba(255,255,255,0.09)",
                      borderRadius: "16px",
                      overflow: "hidden",
                      transition: "all 0.25s ease",
                      boxShadow: "0 4px 14px rgba(0, 0, 0, 0.35)",
                    }}
                  >
                    <div className="ebook-card-capa" style={{ height: "240px", position: "relative", background: "#101726" }}>
                      {ebook.capaUrl ? (
                        <img src={ebook.capaUrl} alt={ebook.titulo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#c9a84c", opacity: 0.4 }}>
                          <IconEbook size={48} />
                        </div>
                      )}
                      <span style={{
                        position: "absolute",
                        top: "10px",
                        left: "10px",
                        background: "rgba(201,168,76,0.15)",
                        color: "#f0d080",
                        fontSize: "0.72rem",
                        fontWeight: 800,
                        padding: "3px 10px",
                        borderRadius: "50px",
                      }}>
                        E-book
                      </span>
                    </div>
                    <div style={{ padding: "18px" }}>
                      <div style={{ fontSize: "0.72rem", color: "#c9a84c", fontWeight: 700, textTransform: "uppercase", marginBottom: "4px" }}>
                        {ebook.categoria || "E-book"}
                      </div>
                      <h3 style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#f0f4f8", fontSize: "1.05rem", fontWeight: 700, margin: "0 0 6px" }}>
                        {ebook.titulo}
                      </h3>
                      <p style={{ color: "#9baab8", fontSize: "0.85rem", margin: "0 0 14px" }}>
                        {ebook.autor}
                      </p>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                        <span style={{ color: "#c9a84c", fontWeight: 800, fontSize: "1.15rem" }}>
                          {ebook.preco} MT
                        </span>
                        <span style={{ color: "#c9a84c", fontSize: "0.78rem", fontWeight: 700 }}>
                          Acessar →
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* ===== SECÇÃO DEDICADA DE LIVROS PUBLICADOS ===== */}
        <section
          id="livros"
          className="livros-sec"
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            borderTop: "1px solid rgba(255,255,255,0.09)",
          }}
        >
          <FadeIn>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "28px", flexWrap: "wrap", gap: "16px" }}>
              <div>
                <p style={{ color: "#c9a84c", fontSize: "0.78rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: "6px" }}>
                  Acervo Literário
                </p>
                <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", fontSize: "clamp(1.5rem, 3.2vw, 2.2rem)", fontWeight: 700, color: "#f0f4f8", margin: 0 }}>
                  Livros Publicados
                </h2>
                <p style={{ color: "#9baab8", fontSize: "0.94rem", margin: "6px 0 0" }}>
                  Obras completas e livros fundamentais para o seu crescimento.
                </p>
              </div>
              <Link
                href="/livros"
                style={{
                  color: "#f0d080",
                  fontSize: "0.88rem",
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 16px",
                  borderRadius: "50px",
                  background: "rgba(201,168,76,0.15)",
                  border: "1px solid rgba(201,168,76,0.3)",
                }}
              >
                Ver todos os Livros →
              </Link>
            </div>
          </FadeIn>

          {loading ? (
            <div style={{ textAlign: "center", padding: "40px", color: "#c9a84c" }}>Carregando livros...</div>
          ) : livros.length === 0 ? (
            <div style={{
              background: "#0d1320",
              border: "1px dashed rgba(255,255,255,0.14)",
              borderRadius: "16px",
              padding: "48px 24px",
              textAlign: "center",
            }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px", color: "#c9a84c", opacity: 0.5 }}>
                <IconBook size={44} />
              </div>
              <h3 style={{ color: "#f0f4f8", fontSize: "1.1rem", marginBottom: "6px" }}>Nenhum livro publicado ainda</h3>
              <p style={{ color: "#9baab8", fontSize: "0.9rem", maxWidth: "450px", margin: "0 auto" }}>
                Novos livros serão disponibilizados aqui em breve.
              </p>
            </div>
          ) : (
            <div className="livros-grid">
              {livros.map((livro) => (
                <Link key={livro.id} href={`/livros/${livro.id}`} style={{ textDecoration: "none", display: "block" }}>
                  <div
                    style={{
                      background: "#0d1320",
                      border: "1px solid rgba(255,255,255,0.09)",
                      borderRadius: "16px",
                      overflow: "hidden",
                      transition: "all 0.25s ease",
                      boxShadow: "0 4px 14px rgba(0, 0, 0, 0.35)",
                    }}
                  >
                    <div className="livro-card-capa" style={{ height: "240px", position: "relative", background: "#101726" }}>
                      {livro.capaUrl ? (
                        <img src={livro.capaUrl} alt={livro.titulo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#c9a84c", opacity: 0.4 }}>
                          <IconBook size={48} />
                        </div>
                      )}
                      <span style={{
                        position: "absolute",
                        top: "10px",
                        left: "10px",
                        background: "rgba(245,158,11,0.15)",
                        color: "#fbbf24",
                        fontSize: "0.72rem",
                        fontWeight: 800,
                        padding: "3px 10px",
                        borderRadius: "50px",
                      }}>
                        Livro
                      </span>
                    </div>
                    <div style={{ padding: "18px" }}>
                      <div style={{ fontSize: "0.72rem", color: "#c9a84c", fontWeight: 700, textTransform: "uppercase", marginBottom: "4px" }}>
                        {livro.categoria || "Livro"}
                      </div>
                      <h3 style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#f0f4f8", fontSize: "1.05rem", fontWeight: 700, margin: "0 0 6px" }}>
                        {livro.titulo}
                      </h3>
                      <p style={{ color: "#9baab8", fontSize: "0.85rem", margin: "0 0 14px" }}>
                        {livro.autor}
                      </p>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                        <span style={{ color: "#c9a84c", fontWeight: 800, fontSize: "1.15rem" }}>
                          {livro.preco} MT
                        </span>
                        <span style={{ color: "#c9a84c", fontSize: "0.78rem", fontWeight: 700 }}>
                          Acessar →
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <style>{`
          .cursos-filtros { padding: 28px 24px 0; }
          .cursos-grid-sec { padding: 28px 24px 56px; }
          .ebooks-sec { padding: 48px 24px; }
          .livros-sec { padding: 48px 24px 80px; }
          .cursos-grid, .ebooks-grid, .livros-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 20px;
          }
          @media (max-width: 768px) {
            .cursos-filtros { padding: 20px 16px 0 !important; }
            .cursos-grid-sec { padding: 20px 16px 36px !important; }
            .ebooks-sec { padding: 32px 16px !important; }
            .livros-sec { padding: 32px 16px 48px !important; }
            .cursos-grid { grid-template-columns: 1fr !important; gap: 16px !important; }
            .ebooks-grid, .livros-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 12px !important; }
            .livro-card-capa, .ebook-card-capa { height: 180px !important; }
          }
        `}</style>
      </main>
      <Footer />
    </>
  );
}
