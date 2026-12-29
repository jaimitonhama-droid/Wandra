import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AutorClient from "./AutorClient";
import {
  fetchPublicCursos,
  fetchPublicLivros,
  fetchVendedorBySlug,
} from "@/utils/firestoreRest";

export const dynamic = "force-dynamic";

export default async function AutorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const vendedor = await fetchVendedorBySlug(slug);

  if (!vendedor) {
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
          <div style={{ fontSize: "2.5rem", marginBottom: "12px" }}>🏪</div>
          <h1 style={{ fontSize: "1.6rem", marginBottom: "8px" }}>Autor não encontrado</h1>
          <p style={{ color: "#9baab8", marginBottom: "20px" }}>
            Esta página de criador não existe ou foi removida.
          </p>
          <Link
            href="/livros"
            style={{
              padding: "12px 24px",
              borderRadius: "12px",
              background: "#c9a84c",
              color: "#0a0d14",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Explorar Catálogo
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const [allLivros, allCursos] = await Promise.all([
    fetchPublicLivros(),
    fetchPublicCursos(),
  ]);

  const livrosDoAutor = allLivros.filter(
    (l) => l.vendedorId === vendedor.id || l.vendedorSlug === vendedor.slug
  );
  const cursosDoAutor = allCursos.filter(
    (c) => c.vendedorId === vendedor.id || c.vendedorSlug === vendedor.slug
  );

  return (
    <AutorClient
      vendedor={vendedor}
      livros={livrosDoAutor}
      cursos={cursosDoAutor}
    />
  );
}
