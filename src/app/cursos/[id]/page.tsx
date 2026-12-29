import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AvaliacoesDenuncia from "@/components/AvaliacoesDenuncia";
import { IconBook, IconStar, IconPlay, IconUser } from "@/components/Icons";
import { getPlaylistVideos } from "@/services/youtube";
import { fetchCursoById } from "@/utils/firestoreRest";

export const dynamic = "force-dynamic";

export default async function CursoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const curso = await fetchCursoById(id);

  if (!curso) {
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
            padding: "40px 20px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "2.5rem", marginBottom: "12px" }}>🎓</div>
          <h1 style={{ fontSize: "1.6rem", marginBottom: "8px" }}>Curso não encontrado</h1>
          <p style={{ color: "#9baab8", marginBottom: "20px" }}>
            Este curso pode ter sido removido ou ainda estar em moderação.
          </p>
          <Link
            href="/cursos"
            style={{
              padding: "12px 24px",
              borderRadius: "12px",
              background: "#c9a84c",
              color: "#0a0d14",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Ver Todos os Cursos
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  let modulos = curso.modulos || [];
  const totalAulasFirestore = modulos.reduce((acc, m) => acc + (m.aulas?.length || 0), 0);

  if (totalAulasFirestore <= 1 && curso.youtubePlaylistId) {
    const videos = await getPlaylistVideos(curso.youtubePlaylistId).catch(() => []);
    if (videos.length > 0) {
      modulos = [
        {
          id: "mod-1",
          titulo: "Conteúdo Programático do Curso",
          aulas: videos.map(
            (v: { id: string; titulo: string; youtubeId: string; duracao?: string }, idx: number) => ({
              id: v.id,
              titulo: v.titulo,
              youtubeId: v.youtubeId,
              duracao: v.duracao,
              gratuita: idx === 0,
            })
          ),
        },
      ];
    }
  }

  const totalAulas = modulos.reduce((acc, m) => acc + (m.aulas?.length || 0), 0);
  const primeiraAula = modulos[0]?.aulas?.[0];
  const heroYoutubeId = primeiraAula?.youtubeId || "d3f6dgIAInI";
  const capa =
    curso.capaUrl || `https://img.youtube.com/vi/${heroYoutubeId}/hqdefault.jpg`;

  return (
    <>
      <Header />
      <main style={{ background: "#080c14", minHeight: "100vh", paddingTop: "88px" }}>
        <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px 24px 0" }}>
          <div
            style={{
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "22px",
              padding: "36px",
              boxShadow: "0 6px 22px rgba(0, 0, 0, 0.35)",
              display: "flex",
              gap: "40px",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            {/* Info Principal */}
            <div style={{ flex: "1 1 480px" }}>
              <div
                style={{
                  display: "inline-block",
                  background: "rgba(201,168,76,0.15)",
                  color: "#f0d080",
                  padding: "5px 14px",
                  borderRadius: "50px",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  marginBottom: "14px",
                }}
              >
                {curso.categoria} {curso.nivel ? `· ${curso.nivel}` : ""}
              </div>
              <h1
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontSize: "clamp(1.85rem, 4vw, 2.8rem)",
                  fontWeight: 700,
                  color: "#f0f4f8",
                  lineHeight: 1.18,
                  marginBottom: "16px",
                }}
              >
                {curso.titulo}
              </h1>

              {/* Link para Página do Instrutor / Vendedor */}
              <div style={{ marginBottom: "18px" }}>
                <Link
                  href={`/autor/${curso.vendedorSlug || "sabedoria-digital"}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "8px 16px",
                    borderRadius: "12px",
                    background: "#080c14",
                    border: "1px solid rgba(255,255,255,0.09)",
                    color: "#f0f4f8",
                    textDecoration: "none",
                    fontSize: "0.88rem",
                    fontWeight: 600,
                  }}
                >
                  <IconUser size={16} style={{ color: "#c9a84c" }} />
                  <span>Instrutor: {curso.vendedorNome || "KHARINA"}</span>
                  <span style={{ color: "#c9a84c", fontSize: "0.78rem", fontWeight: 700 }}>Ver loja →</span>
                </Link>
              </div>

              <p
                style={{
                  color: "#9baab8",
                  fontSize: "1rem",
                  lineHeight: 1.7,
                  marginBottom: "20px",
                }}
              >
                {curso.descricao || curso.subtitulo || "Formação prática estruturada em módulos e vídeo-aulas exclusivas."}
              </p>

              <div style={{ display: "flex", gap: "20px", color: "#9baab8", fontSize: "0.9rem", alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <IconBook size={16} style={{ color: "#c9a84c" }} /> {totalAulas} {totalAulas === 1 ? "aula" : "aulas"} em vídeo
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#D97706", fontWeight: 600 }}>
                  <IconStar size={16} filled />{" "}
                  {curso.avaliacaoMedia ? `${curso.avaliacaoMedia.toFixed(1)} (${curso.totalAvaliacoes || 1})` : "Curso Verificado"}
                </span>
              </div>
            </div>

            {/* Cartão de Compra */}
            <div
              style={{
                flex: "1 1 320px",
                maxWidth: "390px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "20px",
                padding: "24px",
              }}
            >
              <div
                style={{
                  height: "185px",
                  background: "rgba(255,255,255,0.09)",
                  borderRadius: "12px",
                  marginBottom: "18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <Image
                  src={capa}
                  alt={curso.titulo}
                  fill
                  unoptimized
                  style={{ objectFit: "cover" }}
                />
                <div
                  style={{
                    position: "absolute",
                    zIndex: 1,
                    width: "56px",
                    height: "56px",
                    background: "#c9a84c",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0a0d14",
                    boxShadow: "0 4px 16px rgba(201, 168, 76, 0.45)",
                  }}
                >
                  <IconPlay size={22} style={{ marginLeft: "3px" }} />
                </div>
              </div>
              <h2
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontSize: "2.1rem",
                  fontWeight: 800,
                  color: "#c9a84c",
                  marginBottom: "16px",
                }}
              >
                {Number(curso.preco).toLocaleString()} MT
              </h2>
              <Link
                href={`/checkout?cursoId=${curso.id}`}
                style={{
                  display: "block",
                  textAlign: "center",
                  width: "100%",
                  padding: "14px",
                  background: "#c9a84c",
                  color: "#0a0d14",
                  fontWeight: 700,
                  fontSize: "1.02rem",
                  borderRadius: "12px",
                  textDecoration: "none",
                  marginBottom: "10px",
                }}
              >
                Comprar Curso Agora
              </Link>

              {primeiraAula && (
                <Link
                  href={`/cursos/${curso.id}/aula/${primeiraAula.id}`}
                  style={{
                    display: "block",
                    textAlign: "center",
                    width: "100%",
                    padding: "12px",
                    background: "#0d1320",
                    color: "#c9a84c",
                    fontWeight: 700,
                    fontSize: "0.92rem",
                    borderRadius: "12px",
                    border: "1px solid rgba(201,168,76,0.3)",
                    textDecoration: "none",
                    marginBottom: "12px",
                  }}
                >
                  {primeiraAula.gratuita ? "▶ Assistir Prévia Grátis" : "▶ Entrar na Sala de Aula"}
                </Link>
              )}

              <p style={{ textAlign: "center", color: "#6b7280", fontSize: "0.8rem", margin: 0 }}>
                Pagamento seguro via M-Pesa / e-Mola. Acesso imediato e vitalício.
              </p>
            </div>
          </div>
        </section>

        {/* Módulos e Aulas + Avaliações */}
        <section style={{ padding: "44px 24px 72px", maxWidth: "900px", margin: "0 auto" }}>
          <h2
            style={{
              fontFamily: "var(--font-playfair), Georgia, serif",
              fontSize: "1.65rem",
              fontWeight: 700,
              color: "#f0f4f8",
              marginBottom: "22px",
            }}
          >
            Conteúdo do Curso ({totalAulas} aulas)
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {modulos.map((mod, mIdx) => (
              <div
                key={mod.id || mIdx}
                style={{
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: "16px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "16px 22px",
                    background: "#101726",
                    borderBottom: "1px solid rgba(255,255,255,0.09)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <h3 style={{ color: "#f0f4f8", fontSize: "1.02rem", fontWeight: 700, margin: 0 }}>
                    {mod.titulo}
                  </h3>
                  <span style={{ color: "#9baab8", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                    {mod.aulas.length} {mod.aulas.length === 1 ? "aula" : "aulas"}
                  </span>
                </div>

                <div>
                  {mod.aulas.map((aula, aIdx) => (
                    <div
                      key={aula.id || aIdx}
                      style={{
                        padding: "13px 22px",
                        borderBottom:
                          aIdx < mod.aulas.length - 1
                            ? "1px solid rgba(255,255,255,0.05)"
                            : "none",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                        <span style={{ color: "#c9a84c", fontSize: "0.82rem" }}>▶</span>
                        <span style={{ color: "#f0f4f8", fontSize: "0.92rem", fontWeight: 500 }}>
                          {aula.titulo}
                        </span>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        {aula.duracao && (
                          <span style={{ color: "#6b7280", fontSize: "0.78rem" }}>{aula.duracao}</span>
                        )}
                        {aula.gratuita ? (
                          <Link
                            href={`/cursos/${curso.id}/aula/${aula.id}`}
                            style={{
                              fontSize: "0.75rem",
                              fontWeight: 700,
                              color: "#f0d080",
                              background: "rgba(201,168,76,0.15)",
                              border: "1px solid rgba(201,168,76,0.3)",
                              padding: "4px 10px",
                              borderRadius: "999px",
                              textDecoration: "none",
                            }}
                          >
                            Assistir Grátis
                          </Link>
                        ) : (
                          <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>🔒 Exclusiva</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <AvaliacoesDenuncia
            materialId={curso.id}
            materialTitulo={curso.titulo}
            materialTipo="curso"
            vendedorId={curso.vendedorId}
          />
        </section>
      </main>
      <Footer />
    </>
  );
}
