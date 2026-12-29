"use client";

import Link from "next/link";
import Image from "next/image";
import FadeIn from "@/components/FadeIn";
import { IconPlay } from "@/components/Icons";

export interface ShowcaseLivroPreview {
  id: string;
  titulo: string;
  autor: string;
  preco: number;
  categoria?: string;
  capaUrl?: string;
  tipo?: string;
}

export interface ShowcaseCursoPreview {
  id: string;
  titulo: string;
  preco: number;
  categoria?: string;
  capaUrl?: string;
  youtubePlaylistId?: string;
  aulasCount?: number;
}

interface CategoryCardsProps {
  livrosCount?: number;
  ebooksCount?: number;
  cursosCount?: number;
  minPrecoLivro?: number;
  livrosPreview?: ShowcaseLivroPreview[];
  ebooksPreview?: ShowcaseLivroPreview[];
  cursosPreview?: ShowcaseCursoPreview[];
  destaques?: ShowcaseLivroPreview[];
}

const FALLBACK_LIVROS_CAPAS = [
  "/capas/capa_empreendedorismo.jpg",
  "/capas/capa_financas.jpg",
  "/capas/capa_marketing.jpg",
];

const FALLBACK_EBOOKS_CAPAS = [
  "/capas/capa_gestao.jpg",
  "/capas/capa_administracao.jpg",
  "/capas/capa_lideranca-e-gestao-estrategica.jpg",
];

function FannedCovers({
  covers,
  altPrefix,
}: {
  covers: string[];
  altPrefix: string;
}) {
  const c0 = covers[0] || FALLBACK_LIVROS_CAPAS[0];
  const c1 = covers[1] || c0;
  const c2 = covers[2] || covers[0] || FALLBACK_LIVROS_CAPAS[2];

  return (
    <div
      style={{
        position: "relative",
        height: "100%",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(circle at 50% 65%, rgba(201,168,76,0.12) 0%, rgba(11,16,26,0.95) 75%)",
        overflow: "hidden",
        paddingTop: "12px",
      }}
    >
      {/* Capa esquerda */}
      <div
        style={{
          position: "relative",
          width: "74px",
          height: "106px",
          borderRadius: "6px",
          overflow: "hidden",
          transform: "translateX(14px) translateY(8px) rotate(-8deg)",
          boxShadow: "0 10px 24px rgba(0,0,0,0.55)",
          border: "1px solid rgba(255,255,255,0.12)",
          opacity: 0.85,
          zIndex: 1,
          flexShrink: 0,
        }}
      >
        <Image
          src={c1}
          alt={`${altPrefix} em destaque`}
          fill
          unoptimized
          sizes="80px"
          style={{ objectFit: "cover" }}
        />
      </div>

      {/* Capa central */}
      <div
        style={{
          position: "relative",
          width: "86px",
          height: "122px",
          borderRadius: "7px",
          overflow: "hidden",
          transform: "translateY(-2px)",
          boxShadow: "0 16px 32px rgba(0,0,0,0.7)",
          border: "1px solid rgba(201,168,76,0.35)",
          zIndex: 3,
          flexShrink: 0,
        }}
      >
        <Image
          src={c0}
          alt={altPrefix}
          fill
          unoptimized
          sizes="90px"
          style={{ objectFit: "cover" }}
        />
      </div>

      {/* Capa direita */}
      <div
        style={{
          position: "relative",
          width: "74px",
          height: "106px",
          borderRadius: "6px",
          overflow: "hidden",
          transform: "translateX(-14px) translateY(8px) rotate(8deg)",
          boxShadow: "0 10px 24px rgba(0,0,0,0.55)",
          border: "1px solid rgba(255,255,255,0.12)",
          opacity: 0.85,
          zIndex: 2,
          flexShrink: 0,
        }}
      >
        <Image
          src={c2}
          alt={`${altPrefix} adicional`}
          fill
          unoptimized
          sizes="80px"
          style={{ objectFit: "cover" }}
        />
      </div>
    </div>
  );
}

export default function CategoryCards({
  livrosCount = 0,
  ebooksCount = 0,
  cursosCount = 0,
  minPrecoLivro = 15,
  livrosPreview = [],
  ebooksPreview = [],
  cursosPreview = [],
  destaques = [],
}: CategoryCardsProps) {
  const livrosCovers = [
    ...livrosPreview.map((l) => l.capaUrl).filter((u): u is string => Boolean(u)),
    ...FALLBACK_LIVROS_CAPAS,
  ].slice(0, 3);

  const ebooksCovers = [
    ...ebooksPreview.map((e) => e.capaUrl).filter((u): u is string => Boolean(u)),
    ...FALLBACK_EBOOKS_CAPAS,
  ].slice(0, 3);

  const cursoCapa =
    cursosPreview[0]?.capaUrl || "https://img.youtube.com/vi/d3f6dgIAInI/hqdefault.jpg";
  const cursoTitulo =
    cursosPreview[0]?.titulo || "Aulas práticas passo a passo";

  const cards = [
    {
      id: "livros",
      href: "/livros",
      title: "Livros Digitais",
      description:
        "Obras completas em PDF para ler no telemóvel ou computador, mesmo offline depois de baixar.",
      footerText:
        livrosCount > 0
          ? `${livrosCount} títulos · Desde ${minPrecoLivro} MT`
          : `10 categorias · Desde ${minPrecoLivro} MT`,
      cta: "Ver livros →",
      visual: <FannedCovers covers={livrosCovers} altPrefix="Capa de livro KHARINA" />,
    },
    {
      id: "cursos",
      href: "/cursos",
      title: "Vídeo-Aulas",
      description:
        "Cursos gravados passo a passo para assistir ao teu ritmo e aplicar o conteúdo no mesmo dia.",
      footerText:
        cursosCount > 0
          ? `${cursosCount} ${cursosCount === 1 ? "curso ativo" : "cursos ativos"} · Acesso vitalício`
          : "Acesso vitalício · M-Pesa e e-Mola",
      cta: "Ver aulas →",
      visual: (
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            background: "#0b101a",
            padding: "16px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "100%",
              borderRadius: "10px",
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.12)",
              boxShadow: "0 12px 26px rgba(0,0,0,0.5)",
            }}
          >
            <Image
              src={cursoCapa}
              alt={cursoTitulo}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 340px"
              style={{ objectFit: "cover" }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(to top, rgba(8,12,20,0.88) 0%, rgba(8,12,20,0.28) 55%, rgba(8,12,20,0.12) 100%)",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -56%)",
                width: "42px",
                height: "42px",
                borderRadius: "50%",
                background: "rgba(10, 13, 20, 0.8)",
                border: "1px solid rgba(255,255,255,0.28)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#f0f4f8",
              }}
            >
              <IconPlay size={16} style={{ marginLeft: "2px" }} />
            </div>
            <div
              style={{
                position: "absolute",
                bottom: "10px",
                left: "12px",
                right: "12px",
                fontSize: "0.74rem",
                color: "rgba(240,244,248,0.88)",
                fontWeight: 600,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {cursoTitulo}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "ebooks",
      href: "/ebooks",
      title: "E-books",
      description:
        "Guias curtos e práticos para resolver dúvidas específicas e aplicar no dia a dia sem rodeios.",
      footerText:
        ebooksCount > 0
          ? `${ebooksCount} guias práticos · Download em PDF`
          : "Leitura rápida · Download imediato",
      cta: "Ver e-books →",
      visual: <FannedCovers covers={ebooksCovers} altPrefix="Capa de e-book KHARINA" />,
    },
  ];

  return (
    <section
      id="categorias"
      className="category-section"
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
      }}
    >
      {/* Título da Secção */}
      <FadeIn>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <h2
            style={{
              fontFamily: "var(--font-playfair), Georgia, serif",
              fontSize: "clamp(1.6rem, 3.5vw, 2.35rem)",
              fontWeight: 700,
              color: "#f0f4f8",
              lineHeight: 1.2,
              marginBottom: "10px",
            }}
          >
            Como deseja aprender hoje?
          </h2>
          <p
            style={{
              color: "#9baab8",
              fontSize: "0.95rem",
              maxWidth: "480px",
              margin: "0 auto",
              lineHeight: 1.6,
            }}
          >
            Escolha o formato ideal para a sua rotina — com entrega direta após confirmação.
          </p>
        </div>
      </FadeIn>

      {/* Grid de 3 Formatos */}
      <div className="category-grid">
        {cards.map((cat) => (
          <Link
            key={cat.id}
            href={cat.href}
            id={`card-${cat.id}`}
            style={{
              textDecoration: "none",
              display: "flex",
              flexDirection: "column",
              borderRadius: "16px",
              overflow: "hidden",
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.08)",
              transition: "transform 0.28s ease, border-color 0.28s ease, box-shadow 0.28s ease",
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.transform = "translateY(-4px)";
              el.style.borderColor = "rgba(201,168,76,0.38)";
              el.style.boxShadow = "0 18px 36px rgba(0,0,0,0.4)";
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.transform = "translateY(0)";
              el.style.borderColor = "rgba(255,255,255,0.08)";
              el.style.boxShadow = "none";
            }}
          >
            <div className="category-card-img">{cat.visual}</div>

            <div className="category-card-body">
              <h3
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontSize: "1.28rem",
                  fontWeight: 700,
                  color: "#f0f4f8",
                  marginBottom: "8px",
                  lineHeight: 1.25,
                }}
              >
                {cat.title}
              </h3>
              <p
                style={{
                  color: "#9baab8",
                  fontSize: "0.87rem",
                  lineHeight: 1.6,
                  marginBottom: "18px",
                  flex: 1,
                }}
              >
                {cat.description}
              </p>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  paddingTop: "14px",
                  borderTop: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <span style={{ fontSize: "0.78rem", color: "#9baab8", fontWeight: 500 }}>
                  {cat.footerText}
                </span>
                <span
                  style={{
                    color: "#c9a84c",
                    fontWeight: 700,
                    fontSize: "0.84rem",
                    whiteSpace: "nowrap",
                  }}
                >
                  {cat.cta}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Livros reais em destaque na página inicial */}
      {destaques.length > 0 && (
        <div style={{ marginTop: "64px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "16px",
              flexWrap: "wrap",
              marginBottom: "24px",
            }}
          >
            <div>
              <h3
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontSize: "clamp(1.25rem, 2.5vw, 1.7rem)",
                  fontWeight: 700,
                  color: "#f0f4f8",
                  margin: "0 0 4px 0",
                }}
              >
                Obras em destaque no catálogo
              </h3>
              <p style={{ color: "#9baab8", fontSize: "0.86rem", margin: 0 }}>
                Títulos reais disponíveis agora para leitura em PDF.
              </p>
            </div>
            <Link
              href="/livros"
              style={{
                color: "#c9a84c",
                fontSize: "0.86rem",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Ver catálogo completo →
            </Link>
          </div>

          <div className="destaques-grid">
            {destaques.map((livro) => (
              <Link
                key={livro.id}
                href={`/livros/${livro.id}`}
                style={{
                  textDecoration: "none",
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "14px",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  transition: "transform 0.22s ease, border-color 0.22s ease",
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = "translateY(-3px)";
                  el.style.borderColor = "rgba(201,168,76,0.35)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = "translateY(0)";
                  el.style.borderColor = "rgba(255,255,255,0.08)";
                }}
              >
                <div
                  style={{
                    position: "relative",
                    height: "200px",
                    background: "#080c14",
                    borderBottom: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  {livro.capaUrl ? (
                    <Image
                      src={livro.capaUrl}
                      alt={livro.titulo}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 50vw, 270px"
                      style={{ objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      style={{
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#9baab8",
                        fontSize: "0.85rem",
                      }}
                    >
                      Livro PDF
                    </div>
                  )}
                </div>
                <div style={{ padding: "14px 16px 16px", display: "flex", flexDirection: "column", flex: 1 }}>
                  <span
                    style={{
                      fontSize: "0.7rem",
                      color: "#9baab8",
                      marginBottom: "4px",
                    }}
                  >
                    {livro.categoria || "Livro Digital"}
                  </span>
                  <h4
                    style={{
                      fontSize: "0.95rem",
                      fontWeight: 700,
                      color: "#f0f4f8",
                      lineHeight: 1.3,
                      margin: "0 0 4px 0",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {livro.titulo}
                  </h4>
                  <p
                    style={{
                      fontSize: "0.78rem",
                      color: "#6b7280",
                      margin: "0 0 12px 0",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {livro.autor}
                  </p>
                  <div
                    style={{
                      marginTop: "auto",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span style={{ color: "#c9a84c", fontWeight: 800, fontSize: "0.98rem" }}>
                      {Number(livro.preco || 0).toLocaleString()} MT
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "#cbd5e1", fontWeight: 600 }}>
                      Abrir →
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .category-section {
          padding: 52px 40px 72px;
        }
        .category-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 24px;
        }
        .category-card-img {
          height: 176px;
          border-bottom: 1px solid rgba(255,255,255,0.06);
        }
        .category-card-body {
          padding: 20px 22px 20px;
          display: flex;
          flex-direction: column;
          flex: 1;
        }
        .destaques-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
        }
        @media (max-width: 1024px) {
          .destaques-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 768px) {
          .category-section {
            padding: 36px 16px 48px !important;
          }
          .category-grid {
            grid-template-columns: 1fr !important;
            gap: 18px !important;
          }
          .category-card-img {
            height: 158px !important;
          }
          .category-card-body {
            padding: 18px 16px 16px !important;
          }
          .destaques-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 12px !important;
          }
        }
      `}</style>
    </section>
  );
}
