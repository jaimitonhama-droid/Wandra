import Link from "next/link";
import Header from "@/components/Header";
import BookMarquee, { MarqueeBookItem } from "@/components/BookMarquee";
import CategoryCards, { ShowcaseCursoPreview } from "@/components/CategoryCards";
import TrustSection from "@/components/TrustSection";
import Testimonials from "@/components/Testimonials";
import Footer from "@/components/Footer";
import { fetchPublicCursos, fetchPublicLivros } from "@/utils/firestoreRest";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [allLivros, allCursos] = await Promise.all([
    fetchPublicLivros().catch(() => []),
    fetchPublicCursos().catch(() => []),
  ]);

  const livros = allLivros.filter((l) => l.tipo !== "ebook");
  const ebooks = allLivros.filter((l) => l.tipo === "ebook");

  const livrosComCapa = livros.filter((l) => Boolean(l.capaUrl));
  const ebooksComCapa = ebooks.filter((l) => Boolean(l.capaUrl));

  // Prioriza obras icónicas para o leque visual e para a esteira do Hero
  const priorityTitles = [
    "o homem mais rico da babilônia",
    "os segredos da mente milionária",
    "meditações",
    "manual de empreendedorismo",
    "planejamento financeiro",
    "marketing digital",
  ];
  const livrosShowcase: typeof livrosComCapa = [];
  for (const target of priorityTitles) {
    const found = livrosComCapa.find((l) =>
      l.titulo.toLowerCase().includes(target)
    );
    if (found && !livrosShowcase.some((x) => x.id === found.id)) {
      livrosShowcase.push(found);
    }
  }
  for (const item of livrosComCapa) {
    if (livrosShowcase.length >= 6) break;
    if (!livrosShowcase.some((x) => x.id === item.id)) {
      livrosShowcase.push(item);
    }
  }

  const marqueeItems: MarqueeBookItem[] = livrosShowcase.slice(0, 6).map((item) => ({
    id: item.id,
    href: `/livros/${item.id}`,
    titulo: item.titulo,
    preco: item.preco,
    capaUrl: item.capaUrl,
  }));

  const minPrecoLivro =
    livros.length > 0
      ? Math.min(...livros.map((l) => Number(l.preco) || 0).filter((p) => p > 0), 15)
      : 15;

  const cursosPreview: ShowcaseCursoPreview[] = allCursos.slice(0, 3).map((c) => ({
    id: c.id,
    titulo: c.titulo,
    preco: c.preco,
    categoria: c.categoria,
    capaUrl: c.capaUrl,
    youtubePlaylistId: c.youtubePlaylistId,
    aulasCount: (c.modulos || []).reduce((acc, m) => acc + (m.aulas?.length || 0), 0),
  }));

  return (
    <>
      <Header />

      <main>
        {/* ===== HERO ENXUTO + ESTEIRA DE OBRAS REAIS ===== */}
        <section
          id="hero"
          className="hero-section"
          style={{
            position: "relative",
            overflow: "hidden",
            maxWidth: "1200px",
            margin: "0 auto",
            width: "100%",
          }}
        >
          {/* Fundo: Gradiente profissional azul-escuro */}
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: -1,
              background: "linear-gradient(145deg, #0a0d14 0%, #0d1b2a 30%, #1b2d45 60%, #162032 80%, #0a0d14 100%)",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "-10%",
                right: "-5%",
                width: "600px",
                height: "600px",
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(74,158,255,0.08) 0%, transparent 70%)",
                filter: "blur(60px)",
              }}
            />
            <div
              style={{
                position: "absolute",
                bottom: "-15%",
                left: "-10%",
                width: "500px",
                height: "500px",
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(201,168,76,0.06) 0%, transparent 70%)",
                filter: "blur(80px)",
              }}
            />
          </div>

          {/* Conteúdo Principal Direto */}
          <div style={{ position: "relative", zIndex: 1, maxWidth: "600px", width: "100%" }}>
            <h1
              style={{
                fontFamily: "var(--font-playfair), Georgia, serif",
                fontSize: "clamp(1.85rem, 5vw, 3.15rem)",
                fontWeight: 700,
                lineHeight: 1.15,
                marginBottom: "14px",
                color: "#f0f4f8",
              }}
            >
              O Seu Portal de
              <br />
              <span className="gold-shimmer">Conhecimento Digital</span>
            </h1>

            <p
              style={{
                color: "rgba(240,244,248,0.68)",
                fontSize: "clamp(0.9rem, 2vw, 1.03rem)",
                lineHeight: 1.65,
                marginBottom: "24px",
                maxWidth: "480px",
              }}
            >
              Livros em PDF, vídeo-aulas e guias práticos em português.
              Aprenda ao seu ritmo e pague com M-Pesa ou e-Mola.
            </p>

            <div
              className="hero-buttons-mobile"
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <Link href="#categorias" className="btn-primary" id="hero-cta-explorar">
                Explorar Catálogo ↓
              </Link>
              <Link href="/criar-conta" className="btn-outline" id="hero-cta-conta">
                Criar Conta Gratuita
              </Link>
            </div>
          </div>

          {/* Esteira horizontal com capas reais */}
          <BookMarquee items={marqueeItems} marginTop="38px" />
        </section>

        <style>{`
          .hero-section {
            padding: 120px 40px 28px;
          }
          @media (max-width: 768px) {
            .hero-section {
              padding: 88px 16px 20px !important;
            }
          }
        `}</style>

        {/* ===== CARTÕES DE FORMATO ===== */}
        <CategoryCards
          livrosCount={livros.length}
          ebooksCount={ebooks.length}
          cursosCount={allCursos.length}
          minPrecoLivro={minPrecoLivro}
          livrosPreview={livrosShowcase.slice(0, 3)}
          ebooksPreview={ebooksComCapa.slice(0, 3)}
          cursosPreview={cursosPreview}
        />

        {/* ===== DEPOIMENTOS ===== */}
        <Testimonials />

        {/* ===== SECÇÃO DE CONFIANÇA ===== */}
        <TrustSection />
      </main>

      <Footer />
    </>
  );
}
