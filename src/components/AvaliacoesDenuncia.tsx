"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import { useAuthProfile } from "@/utils/useAuthProfile";
import { AvaliacaoItem, formatarDataMz } from "@/utils/marketplace";
import { IconStar, IconAlert, IconCheck } from "@/components/Icons";

interface Props {
  materialId: string;
  materialTitulo: string;
  materialTipo: "livro" | "ebook" | "curso";
  vendedorId?: string;
}

export default function AvaliacoesDenuncia({
  materialId,
  materialTitulo,
  materialTipo,
  vendedorId,
}: Props) {
  const { user, userProfile } = useAuthProfile();
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [comprou, setComprou] = useState(false);
  const [jaAvaliou, setJaAvaliou] = useState(false);

  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState("");
  const [enviandoAvaliacao, setEnviandoAvaliacao] = useState(false);
  const [avalFeedback, setAvalFeedback] = useState<string | null>(null);

  const [denunciaOpen, setDenunciaOpen] = useState(false);
  const [motivoDenuncia, setMotivoDenuncia] = useState("Conteúdo não corresponde à descrição");
  const [detalhesDenuncia, setDetalhesDenuncia] = useState("");
  const [enviandoDenuncia, setEnviandoDenuncia] = useState(false);
  const [denunciaEnviada, setDenunciaEnviada] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!materialId) return;
      try {
        const snap = await getDocs(
          query(collection(db, "avaliacoes"), where("materialId", "==", materialId))
        );
        const lista = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<AvaliacaoItem, "id">) }))
          .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
        if (active) {
          setAvaliacoes(lista);
          if (user) {
            setJaAvaliou(lista.some((a) => a.usuarioId === user.uid));
          }
        }
      } catch (err) {
        console.error("Erro ao carregar avaliações:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [materialId, user]);

  useEffect(() => {
    let active = true;
    async function checkPurchase() {
      if (!user || !materialId) {
        if (active) setComprou(false);
        return;
      }
      try {
        const [comprasSnap, vendasSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, "compras"),
              where("usuarioId", "==", user.uid),
              where("materialId", "==", materialId)
            )
          ),
          getDocs(
            query(
              collection(db, "vendas"),
              where("usuarioId", "==", user.uid),
              where("materialId", "==", materialId),
              where("status", "==", "aprovado")
            )
          ),
        ]);
        if (active) {
          setComprou(!comprasSnap.empty || !vendasSnap.empty);
        }
      } catch {
        if (active) setComprou(false);
      }
    }
    void checkPurchase();
    return () => {
      active = false;
    };
  }, [user, materialId]);

  const media =
    avaliacoes.length > 0
      ? avaliacoes.reduce((acc, a) => acc + (Number(a.nota) || 5), 0) / avaliacoes.length
      : 0;

  const handleSubmitAvaliacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !comprou) return;
    setEnviandoAvaliacao(true);
    setAvalFeedback(null);

    try {
      const nova: Omit<AvaliacaoItem, "id"> = {
        materialId,
        materialTipo: materialTipo === "curso" ? "curso" : "livro",
        usuarioId: user.uid,
        usuarioNome: userProfile?.nome || user.displayName || "Leitor Verificado",
        nota,
        comentario: comentario.trim(),
        criadoEm: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, "avaliacoes"), nova);
      const atualizada = [{ id: docRef.id, ...nova }, ...avaliacoes];
      setAvaliacoes(atualizada);
      setJaAvaliou(true);
      setComentario("");
      setAvalFeedback("Obrigado! A sua avaliação verificada foi publicada.");

      // Atualiza média no item (best-effort)
      const novaMedia =
        atualizada.reduce((acc, a) => acc + a.nota, 0) / atualizada.length;
      const colName = materialTipo === "curso" ? "cursos" : "livros";
      updateDoc(doc(db, colName, materialId), {
        avaliacaoMedia: Number(novaMedia.toFixed(1)),
        totalAvaliacoes: atualizada.length,
      }).catch(() => {});
    } catch (err) {
      console.error("Erro ao publicar avaliação:", err);
      setAvalFeedback("Não foi possível guardar a avaliação agora. Tente novamente.");
    } finally {
      setEnviandoAvaliacao(false);
    }
  };

  const handleSubmitDenuncia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setEnviandoDenuncia(true);
    try {
      await addDoc(collection(db, "denuncias"), {
        materialId,
        materialTitulo,
        materialTipo: materialTipo === "curso" ? "curso" : "livro",
        vendedorId: vendedorId || "sabedoria-oficial",
        usuarioId: user.uid,
        usuarioEmail: user.email || "",
        motivo: motivoDenuncia,
        detalhes: detalhesDenuncia.trim(),
        status: "aberta",
        criadoEm: new Date().toISOString(),
      });
      setDenunciaEnviada(true);
      setDetalhesDenuncia("");
    } catch (err) {
      console.error("Erro ao enviar denúncia:", err);
    } finally {
      setEnviandoDenuncia(false);
    }
  };

  return (
    <section
      style={{
        marginTop: "32px",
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
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          paddingBottom: "18px",
          marginBottom: "22px",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        <div>
          <h3
            style={{
              fontFamily: "var(--font-playfair), Georgia, serif",
              fontSize: "1.35rem",
              fontWeight: 700,
              color: "#f0f4f8",
              margin: "0 0 4px 0",
            }}
          >
            Avaliações de Compradores
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", color: "#9baab8" }}>
            <span style={{ color: "#D97706", display: "inline-flex", alignItems: "center", gap: "4px", fontWeight: 700 }}>
              <IconStar size={15} filled />
              {avaliacoes.length > 0 ? media.toFixed(1) : "Novo"}
            </span>
            <span>·</span>
            <span>
              {avaliacoes.length === 0
                ? "Ainda sem avaliações"
                : `${avaliacoes.length} ${avaliacoes.length === 1 ? "avaliação verificada" : "avaliações verificadas"}`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setDenunciaEnviada(false);
            setDenunciaOpen(true);
          }}
          style={{
            background: "#080c14",
            border: "1px solid rgba(255,255,255,0.12)",
            color: "#9baab8",
            borderRadius: "999px",
            padding: "6px 14px",
            fontSize: "0.78rem",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <IconAlert size={13} />
          Reportar conteúdo
        </button>
      </div>

      {/* Formulário para comprador verificado */}
      {user && comprou && !jaAvaliou && (
        <form
          onSubmit={handleSubmitAvaliacao}
          style={{
            background: "#080c14",
            border: "1px solid rgba(201,168,76,0.3)",
            borderRadius: "14px",
            padding: "18px",
            marginBottom: "22px",
          }}
        >
          <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#f0d080", marginBottom: "10px" }}>
            ✓ Você adquiriu este material — deixe a sua avaliação
          </div>
          <div style={{ display: "flex", gap: "6px", marginBottom: "12px" }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setNota(star)}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: star <= nota ? "#D97706" : "#CBD5E1",
                  padding: "2px",
                }}
                aria-label={`${star} estrelas`}
              >
                <IconStar size={22} filled={star <= nota} />
              </button>
            ))}
          </div>
          <textarea
            required
            rows={3}
            placeholder="Conte como este conteúdo o ajudou..."
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: "10px",
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
              fontSize: "0.88rem",
              outline: "none",
              resize: "vertical",
              marginBottom: "10px",
            }}
          />
          <button
            type="submit"
            disabled={enviandoAvaliacao}
            style={{
              padding: "9px 18px",
              borderRadius: "10px",
              background: "#c9a84c",
              color: "#0a0d14",
              fontWeight: 700,
              fontSize: "0.82rem",
              border: "none",
              cursor: "pointer",
            }}
          >
            {enviandoAvaliacao ? "Publicando..." : "Publicar Avaliação"}
          </button>
        </form>
      )}

      {avalFeedback && (
        <div
          style={{
            marginBottom: "16px",
            padding: "10px 14px",
            borderRadius: "10px",
            background: "rgba(201,168,76,0.15)",
            border: "1px solid rgba(201,168,76,0.3)",
            color: "#f0d080",
            fontSize: "0.82rem",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <IconCheck size={15} />
          {avalFeedback}
        </div>
      )}

      {loading ? (
        <p style={{ color: "#6b7280", fontSize: "0.85rem" }}>A carregar avaliações...</p>
      ) : avaliacoes.length === 0 ? (
        <p style={{ color: "#6b7280", fontSize: "0.88rem", margin: 0 }}>
          Seja o primeiro comprador a avaliar este material após a leitura!
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {avaliacoes.map((a) => (
            <div
              key={a.id}
              style={{
                padding: "14px 16px",
                borderRadius: "12px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.09)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <strong style={{ color: "#f0f4f8", fontSize: "0.88rem" }}>{a.usuarioNome}</strong>
                  <span style={{ fontSize: "0.7rem", color: "#f0d080", background: "rgba(201,168,76,0.15)", padding: "2px 8px", borderRadius: "999px", fontWeight: 700 }}>
                    ✓ Compra verificada
                  </span>
                </div>
                <span style={{ color: "#6b7280", fontSize: "0.75rem" }}>
                  {formatarDataMz(a.criadoEm)}
                </span>
              </div>
              <div style={{ display: "flex", gap: "2px", color: "#D97706", marginBottom: "6px" }}>
                {Array.from({ length: 5 }).map((_, idx) => (
                  <IconStar key={idx} size={13} filled={idx < a.nota} />
                ))}
              </div>
              <p style={{ color: "#cbd5e1", fontSize: "0.88rem", lineHeight: 1.55, margin: 0 }}>
                {a.comentario}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Denúncia */}
      {denunciaOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 200,
            background: "rgba(22,34,24,0.45)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "440px",
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "18px",
              padding: "24px",
              boxShadow: "0 20px 50px rgba(22,34,24,0.16)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h4 style={{ color: "#f0f4f8", margin: 0, fontSize: "1.05rem", fontWeight: 700 }}>
                Reportar Material
              </h4>
              <button
                type="button"
                onClick={() => setDenunciaOpen(false)}
                style={{ background: "none", border: "none", color: "#6b7280", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            {!user ? (
              <div style={{ fontSize: "0.85rem", color: "#9baab8", lineHeight: 1.6 }}>
                <p style={{ marginBottom: "16px" }}>
                  Entre na sua conta para enviar um reporte à equipa de moderação da KHARINA.
                </p>
                <Link
                  href="/entrar"
                  style={{
                    display: "inline-block",
                    padding: "10px 18px",
                    borderRadius: "10px",
                    background: "#c9a84c",
                    color: "#0a0d14",
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  Entrar Agora
                </Link>
              </div>
            ) : denunciaEnviada ? (
              <div style={{ color: "#f0d080", fontSize: "0.88rem", lineHeight: 1.6 }}>
                <p style={{ marginBottom: "14px" }}>
                  ✓ Reporte registado com sucesso. A nossa equipa de moderação irá analisar o material.
                </p>
                <button
                  type="button"
                  onClick={() => setDenunciaOpen(false)}
                  style={{
                    padding: "9px 18px",
                    borderRadius: "10px",
                    background: "#101726",
                    color: "#f0f4f8",
                    border: "1px solid rgba(255,255,255,0.12)",
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitDenuncia} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", marginBottom: "6px" }}>
                    Motivo
                  </label>
                  <select
                    value={motivoDenuncia}
                    onChange={(e) => setMotivoDenuncia(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "#080c14",
                      border: "1px solid rgba(255,255,255,0.14)",
                      color: "#f0f4f8",
                      fontSize: "0.85rem",
                    }}
                  >
                    <option value="Conteúdo não corresponde à descrição">Conteúdo não corresponde à descrição</option>
                    <option value="Ficheiro corrompido ou vídeo indisponível">Ficheiro corrompido ou vídeo indisponível</option>
                    <option value="Violação de direitos de autor">Violação de direitos de autor</option>
                    <option value="Conteúdo impróprio ou enganoso">Conteúdo impróprio ou enganoso</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", color: "#9baab8", marginBottom: "6px" }}>
                    Detalhes adicionais
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Explique brevemente o problema encontrado..."
                    value={detalhesDenuncia}
                    onChange={(e) => setDetalhesDenuncia(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "#080c14",
                      border: "1px solid rgba(255,255,255,0.14)",
                      color: "#f0f4f8",
                      fontSize: "0.85rem",
                      outline: "none",
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={enviandoDenuncia}
                  style={{
                    padding: "11px",
                    borderRadius: "10px",
                    background: "#c9a84c",
                    color: "#0a0d14",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {enviandoDenuncia ? "A enviar..." : "Enviar Reporte"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
