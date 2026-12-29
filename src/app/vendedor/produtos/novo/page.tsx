"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { addDoc, collection, doc, getDoc } from "firebase/firestore";
import { db } from "@/services/firebase";
import { DEFAULT_MARKETPLACE_CONFIG } from "@/utils/authRoles";
import { calcularComissao, CATEGORIAS_MARKETPLACE } from "@/utils/marketplace";
import { extractCoverFromPdf } from "@/utils/pdfCoverExtractor";
import { uploadFiles } from "@/utils/uploadthing";
import { useAuthProfile } from "@/utils/useAuthProfile";

export default function VendedorNovoProdutoPage() {
  const router = useRouter();
  const { user, vendedorProfile } = useAuthProfile();

  const [titulo, setTitulo] = useState("");
  const [autorInput, setAutorInput] = useState<string | null>(null);
  const [tipo, setTipo] = useState<"livro" | "ebook">("livro");
  const [categoria, setCategoria] = useState<string>(CATEGORIAS_MARKETPLACE[0]);
  const [preco, setPreco] = useState<number>(35);
  const [descricao, setDescricao] = useState("");

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [capaFile, setCapaFile] = useState<File | null>(null);
  const [capaPreview, setCapaPreview] = useState<string | null>(null);
  const [extraindoCapa, setExtraindoCapa] = useState(false);

  const [comissaoPct, setComissaoPct] = useState(DEFAULT_MARKETPLACE_CONFIG.comissaoPadrao);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const autor = autorInput !== null ? autorInput : vendedorProfile?.nomeLoja || "";

  useEffect(() => {
    if (!user) return;
    Promise.all([
      getDoc(doc(db, "config", "marketplace")).catch(() => null),
      getDoc(doc(db, "vendedores_financeiro", user.uid)).catch(() => null),
    ]).then(([cfg, fin]) => {
      let pct = DEFAULT_MARKETPLACE_CONFIG.comissaoPadrao;
      if (cfg?.exists() && typeof cfg.data().comissaoPadrao === "number") {
        pct = cfg.data().comissaoPadrao;
      }
      if (fin?.exists() && typeof fin.data().comissaoPercentual === "number") {
        pct = fin.data().comissaoPercentual;
      }
      setComissaoPct(pct);
    });
  }, [user]);

  const handleSelectPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfFile(file);

    setExtraindoCapa(true);
    const extracted = await extractCoverFromPdf(file);
    if (extracted) {
      setCapaFile(extracted.file);
      setCapaPreview(extracted.previewUrl);
    }
    setExtraindoCapa(false);
  };

  const handleSelectCapaCustom = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCapaFile(file);
    const reader = new FileReader();
    reader.onload = () => setCapaPreview(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handlePublicar = async (asDraft: boolean) => {
    setErro(null);
    if (!user || !vendedorProfile) return;
    if (!titulo.trim()) {
      setErro("Informe o título da obra.");
      return;
    }
    if (!pdfFile) {
      setErro("Carregue o ficheiro PDF do livro ou e-book.");
      return;
    }
    if (!preco || preco < 10) {
      setErro("O preço mínimo é 10 MT.");
      return;
    }

    setEnviando(true);
    try {
      const pdfRes = await uploadFiles("pdfUploader", { files: [pdfFile] });
      const pdfUrl = pdfRes[0]?.ufsUrl || pdfRes[0]?.url;
      if (!pdfUrl) throw new Error("Falha ao carregar o PDF.");

      let capaUrl = "";
      if (capaFile) {
        const imgRes = await uploadFiles("imageUploader", { files: [capaFile] });
        capaUrl = imgRes[0]?.ufsUrl || imgRes[0]?.url || "";
      }

      const nowIso = new Date().toISOString();
      const statusModeracao = asDraft ? "rascunho" : "em_analise";

      await addDoc(collection(db, "livros"), {
        titulo: titulo.trim(),
        autor: autor.trim() || vendedorProfile.nomeLoja,
        tipo,
        categoria,
        preco: Number(preco),
        descricao: descricao.trim(),
        pdfUrl,
        capaUrl,
        vendedorId: user.uid,
        vendedorNome: vendedorProfile.nomeLoja,
        vendedorSlug: vendedorProfile.slug,
        statusModeracao,
        ativo: false,
        vendasCount: 0,
        criadoEm: nowIso,
        atualizadoEm: nowIso,
      });

      router.push("/vendedor/produtos");
    } catch (err: unknown) {
      console.error("Erro ao publicar obra:", err);
      setErro(err instanceof Error ? err.message : "Erro ao enviar material.");
    } finally {
      setEnviando(false);
    }
  };

  const split = calcularComissao(Number(preco) || 0, comissaoPct);

  return (
    <div style={{ maxWidth: "780px" }}>
      <div style={{ marginBottom: "20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
            Publicar Novo Livro ou E-book
          </h1>
          <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
            Carregue o PDF — geramos a capa automaticamente da página 1 ou você pode enviar uma capa personalizada.
          </p>
        </div>
        <Link href="/vendedor/produtos" style={{ color: "#c9a84c", fontSize: "13px", fontWeight: 600, textDecoration: "none" }}>
          ← Voltar
        </Link>
      </div>

      {erro && (
        <div
          style={{
            marginBottom: "16px",
            padding: "12px 16px",
            borderRadius: "10px",
            background: "rgba(239,68,68,0.12)",
            border: "1px solid rgba(239,68,68,0.35)",
            color: "#fca5a5",
            fontSize: "13px",
          }}
        >
          {erro}
        </div>
      )}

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
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "6px" }}>
              Tipo de Material
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as "livro" | "ebook")}
              style={{
                width: "100%",
                padding: "11px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            >
              <option value="livro">📖 Livro Digital Completo</option>
              <option value="ebook">📱 E-book / Guia Prático</option>
            </select>
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "6px" }}>
              Categoria
            </label>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              style={{
                width: "100%",
                padding: "11px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            >
              {CATEGORIAS_MARKETPLACE.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "6px" }}>
            Título do Livro / E-book *
          </label>
          <input
            type="text"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex: Guia Prático de Contabilidade para Pequenos Negócios"
            style={{
              width: "100%",
              padding: "11px 13px",
              borderRadius: "10px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
            }}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "6px" }}>
              Nome do Autor na Capa
            </label>
            <input
              type="text"
              value={autor}
              onChange={(e) => setAutorInput(e.target.value)}
              style={{
                width: "100%",
                padding: "11px 13px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "6px" }}>
              Preço de Venda (MT) *
            </label>
            <input
              type="number"
              min={10}
              value={preco}
              onChange={(e) => setPreco(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "11px 13px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
          </div>
        </div>

        {/* Resumo Financeiro ao Vivo */}
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "12px",
            background: "rgba(201,168,76,0.15)",
            border: "1px solid rgba(201,168,76,0.3)",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            fontSize: "13px",
          }}
        >
          <span style={{ color: "#f0d080" }}>
            Taxa plataforma ({comissaoPct}%): <strong>{split.valorPlataforma.toFixed(2)} MT</strong>
          </span>
          <span style={{ color: "#f0d080", fontWeight: 800 }}>
            Você recebe líquido por venda: {split.valorLiquidoVendedor.toFixed(2)} MT
          </span>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "6px" }}>
            Descrição / Sinopse para os Compradores
          </label>
          <textarea
            rows={4}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Explique o que o leitor vai aprender com esta obra..."
            style={{
              width: "100%",
              padding: "11px 13px",
              borderRadius: "10px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
            }}
          />
        </div>

        {/* Upload PDF + Capa */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
          <div
            style={{
              padding: "16px",
              borderRadius: "12px",
              border: "1px dashed #c9a84c",
              background: "#080c14",
            }}
          >
            <label style={{ display: "block", fontSize: "12.5px", fontWeight: 700, color: "#f0d080", marginBottom: "8px" }}>
              1. Ficheiro PDF do Material (máx 32 MB) *
            </label>
            <input type="file" accept="application/pdf" onChange={handleSelectPdf} style={{ color: "#9baab8", fontSize: "12px", width: "100%" }} />
            {pdfFile && (
              <p style={{ color: "#c9a84c", fontSize: "12px", fontWeight: 600, marginTop: "8px", marginBottom: 0 }}>
                ✓ {pdfFile.name} ({(pdfFile.size / 1024 / 1024).toFixed(2)} MB)
              </p>
            )}
            {extraindoCapa && (
              <p style={{ color: "#fbbf24", fontSize: "12px", marginTop: "6px" }}>
                A gerar capa da 1ª página...
              </p>
            )}
          </div>

          <div
            style={{
              padding: "16px",
              borderRadius: "12px",
              border: "1px dashed rgba(255,255,255,0.14)",
              background: "#080c14",
              display: "flex",
              gap: "12px",
              alignItems: "center",
            }}
          >
            {capaPreview && (
              <img
                src={capaPreview}
                alt="Pré-visualização da capa"
                style={{ width: "54px", height: "76px", objectFit: "cover", borderRadius: "6px", flexShrink: 0 }}
              />
            )}
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12.5px", fontWeight: 700, color: "#f0f4f8", marginBottom: "6px" }}>
                2. Capa Personalizada (opcional)
              </label>
              <input type="file" accept="image/*" onChange={handleSelectCapaCustom} style={{ color: "#9baab8", fontSize: "12px", width: "100%" }} />
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", paddingTop: "8px" }}>
          <button
            type="button"
            disabled={enviando}
            onClick={() => handlePublicar(false)}
            style={{
              flex: "1 1 220px",
              padding: "13px 20px",
              borderRadius: "12px",
              background: "#c9a84c",
              color: "#0a0d14",
              fontWeight: 700,
              fontSize: "14px",
              border: "none",
              cursor: "pointer",
            }}
          >
            {enviando ? "A enviar ficheiros..." : "Enviar para Moderação e Publicar"}
          </button>
          <button
            type="button"
            disabled={enviando}
            onClick={() => handlePublicar(true)}
            style={{
              padding: "13px 18px",
              borderRadius: "12px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
              fontWeight: 600,
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            Guardar Rascunho
          </button>
        </div>
      </div>
    </div>
  );
}
