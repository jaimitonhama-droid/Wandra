"use client";

import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LivroItem } from "@/utils/firestoreRest";
import { CursoMarketplace, VendedorPublico } from "@/utils/marketplace";
import { IconBook, IconEbook, IconVideo, IconUser } from "@/components/Icons";

interface Props {
  vendedor: VendedorPublico;
  livros: LivroItem[];
  cursos: CursoMarketplace[];
}

export default function AutorClient({ vendedor, livros, cursos }: Props) {
  const onlyLivros = livros.filter((l) => (l.tipo || "livro") !== "ebook");
  const onlyEbooks = livros.filter((l) => l.tipo === "ebook");
  const totalObras = livros.length + cursos.length;

  return (
    <>
      <Header />
      <main style={{ background: "#080c14", minHeight: "100vh", paddingTop: "92px", paddingBottom: "80px" }}>
        <section style={{ maxWidth: "1100px", margin: "0 auto", padding: "16px 20px 0" }}>
          <div
            style={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "20px",
              padding: "32px",
              boxShadow: "0 4px 18px rgba(0, 0, 0, 0.35)",
              display: "flex",
              gap: "24px",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                width: "84px",
                height: "84px",
                borderRadius: "22px",
                background: "#c9a84c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "2.1rem",
                fontWeight: 800,
                color: "#0a0d14",
                flexShrink: 0,
                position: "relative",
                overflow: "hidden",
              }}
            >
              {vendedor.avatarUrl ? (
                <Image src={vendedor.avatarUrl} alt={vendedor.nomeLoja} fill className="object-cover" unoptimized />
              ) : (
                vendedor.nomeLoja.charAt(0).toUpperCase()
              )}
            </div>

            <div style={{ flex: "1 1 280px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "6px" }}>
                <span
                  style={{
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    color: "#f0d080",
                    background: "rgba(201,168,76,0.15)",
                    border: "1px solid rgba(201,168,76,0.3)",
                    padding: "3px 11px",
                    borderRadius: "999px",
                    textTransform: "uppercase",
                  }}
                >
                  Criador Verificado
                </span>
                {vendedor.cidade && (
                  <span style={{ fontSize: "0.82rem", color: "#9baab8" }}>📍 {vendedor.cidade}</span>
                )}
              </div>

              <h1
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
                  color: "#f0f4f8",
                  margin: "0 0 6px 0",
                }}
              >
                {vendedor.nomeLoja}
              </h1>

              {vendedor.especialidade && (
                <p style={{ color: "#c9a84c", fontSize: "0.9rem", fontWeight: 700, marginBottom: "6px" }}>
                  {vendedor.especialidade}
                </p>
              )}

              {vendedor.bio && (
                <p style={{ color: "#9baab8", fontSize: "0.94rem", lineHeight: 1.6, maxWidth: "680px", margin: 0 }}>
                  {vendedor.bio}
                </p>
              )}
            </div>

            <div
              style={{
                display: "flex",
                gap: "16px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "16px",
                padding: "16px 22px",
              }}
            >
              <div style={{ textAlign: "center" }}>
                <div style={{ color: "#f0f4f8", fontSize: "1.4rem", fontWeight: 800 }}>{totalObras}</div>
                <div style={{ color: "#9baab8", fontSize: "0.75rem" }}>Publicações</div>
              </div>
              <div style={{ width: "1px", background: "rgba(255,255,255,0.09)" }} />
              <div style={{ textAlign: "center" }}>
                <div style={{ color: "#c9a84c", fontSize: "1.4rem", fontWeight: 800 }}>{cursos.length}</div>
                <div style={{ color: "#9baab8", fontSize: "0.75rem" }}>Cursos</div>
              </div>
            </div>
          </div>
        </section>

        <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "32px 20px", display: "flex", flexDirection: "column", gap: "40px" }}>
          {totalObras === 0 && (
            <div style={{ textAlign: "center", padding: "60px 20px", background: "#0d1320", borderRadius: "18px", border: "1px solid rgba(255,255,255,0.09)" }}>
              <IconUser size={36} style={{ color: "#c9a84c", margin: "0 auto 12px" }} />
              <h2 style={{ color: "#f0f4f8", fontSize: "1.2rem" }}>Nenhum material publicado ainda</h2>
              <p style={{ color: "#9baab8", fontSize: "0.9rem" }}>
                Este autor está a preparar os primeiros lançamentos para a loja.
              </p>
            </div>
          )}

          {cursos.length > 0 && (
            <section>
              <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#f0f4f8", fontSize: "1.45rem", marginBottom: "18px", display: "flex", alignItems: "center", gap: "10px" }}>
                <IconVideo size={20} style={{ color: "#c9a84c" }} /> Vídeo-Aulas & Cursos ({cursos.length})
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "18px" }}>
                {cursos.map((curso) => (
                  <Link
                    key={curso.id}
                    href={`/cursos/${curso.id}`}
                    style={{
                      textDecoration: "none",
                      background: "#0d1320",
                      border: "1px solid rgba(255,255,255,0.09)",
                      borderRadius: "16px",
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                      boxShadow: "0 4px 14px rgba(0, 0, 0, 0.35)",
                    }}
                  >
                    <div style={{ position: "relative", height: "155px", background: "#101726" }}>
                      {curso.capaUrl && (
                        <Image src={curso.capaUrl} alt={curso.titulo} fill className="object-cover" unoptimized />
                      )}
                    </div>
                    <div style={{ padding: "16px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
                      <div>
                        <span style={{ fontSize: "0.72rem", color: "#c9a84c", fontWeight: 700, textTransform: "uppercase" }}>
                          {curso.categoria}
                        </span>
                        <h3 style={{ color: "#f0f4f8", fontSize: "1rem", fontWeight: 700, margin: "4px 0 0 0" }}>
                          {curso.titulo}
                        </h3>
                      </div>
                      <div style={{ color: "#c9a84c", fontWeight: 800, fontSize: "1.05rem" }}>
                        {Number(curso.preco).toLocaleString()} MT
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(onlyLivros.length > 0 || onlyEbooks.length > 0) && (
            <section>
              <h2 style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#f0f4f8", fontSize: "1.45rem", marginBottom: "18px", display: "flex", alignItems: "center", gap: "10px" }}>
                <IconBook size={20} style={{ color: "#c9a84c" }} /> Livros & E-books ({onlyLivros.length + onlyEbooks.length})
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "18px" }}>
                {[...onlyLivros, ...onlyEbooks].map((item) => {
                  const isEb = item.tipo === "ebook";
                  return (
                    <Link
                      key={item.id}
                      href={isEb ? `/ebooks/${item.id}` : `/livros/${item.id}`}
                      style={{
                        textDecoration: "none",
                        background: "#0d1320",
                        border: "1px solid rgba(255,255,255,0.09)",
                        borderRadius: "16px",
                        overflow: "hidden",
                        display: "flex",
                        flexDirection: "column",
                        boxShadow: "0 4px 14px rgba(0, 0, 0, 0.35)",
                      }}
                    >
                      <div style={{ position: "relative", height: "230px", background: "#101726", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {item.capaUrl ? (
                          <Image src={item.capaUrl} alt={item.titulo} fill className="object-cover" unoptimized />
                        ) : (
                          isEb ? <IconEbook size={40} style={{ color: "#c9a84c" }} /> : <IconBook size={40} style={{ color: "#c9a84c" }} />
                        )}
                      </div>
                      <div style={{ padding: "14px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "8px" }}>
                        <div>
                          <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", color: "#c9a84c" }}>
                            {isEb ? "E-book" : "Livro Digital"} · {item.categoria || "Geral"}
                          </span>
                          <h3 style={{ color: "#f0f4f8", fontSize: "0.95rem", fontWeight: 700, margin: "4px 0 0 0" }}>
                            {item.titulo}
                          </h3>
                        </div>
                        <div style={{ color: "#c9a84c", fontWeight: 800, fontSize: "1rem" }}>
                          {Number(item.preco).toLocaleString()} MT
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
