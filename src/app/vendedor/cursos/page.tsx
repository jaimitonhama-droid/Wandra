"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import {
  CursoMarketplace,
  STATUS_MODERACAO_LABEL,
  StatusModeracao,
} from "@/utils/marketplace";
import { useAuthProfile } from "@/utils/useAuthProfile";

export default function VendedorCursosPage() {
  const { user } = useAuthProfile();
  const [cursos, setCursos] = useState<CursoMarketplace[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCursos = async (uid: string) => {
    const snap = await getDocs(
      query(collection(db, "cursos"), where("vendedorId", "==", uid))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CursoMarketplace, "id">) }))
      .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
  };

  const carregar = async () => {
    if (!user) return;
    setLoading(true);
    try {
      setCursos(await fetchCursos(user.uid));
    } catch (err) {
      console.error("Erro ao carregar cursos do vendedor:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchCursos(user.uid)
      .then((list) => {
        if (active) setCursos(list);
      })
      .catch((err) => console.error("Erro ao carregar cursos do vendedor:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleTogglePausa = async (curso: CursoMarketplace) => {
    const isPausado = curso.statusModeracao === "pausado" || curso.ativo === false;
    const nextStatus: StatusModeracao = isPausado ? "aprovado" : "pausado";
    try {
      await updateDoc(doc(db, "cursos", curso.id), {
        statusModeracao: nextStatus,
        ativo: isPausado,
        atualizadoEm: new Date().toISOString(),
      });
      await carregar();
    } catch (err) {
      alert("Erro ao alternar estado do curso.");
      console.error(err);
    }
  };

  const handleExcluir = async (curso: CursoMarketplace) => {
    if ((curso.vendasCount || 0) > 0 || curso.statusModeracao === "aprovado" || curso.statusModeracao === "pausado") {
      alert("Cursos publicados ou com alunos inscritos não podem ser removidos. Use 'Pausar' para ocultar de novos compradores.");
      return;
    }
    if (!confirm(`Apagar permanentemente o curso "${curso.titulo}"?`)) return;
    try {
      await deleteDoc(doc(db, "cursos", curso.id));
      await carregar();
    } catch (err) {
      alert("Erro ao apagar curso.");
      console.error(err);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
            Minhas Vídeo-Aulas & Cursos
          </h1>
          <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
            Estruture cursos em módulos com vídeos do YouTube não listados e aulas gratuitas de prévia.
          </p>
        </div>
        <Link
          href="/vendedor/cursos/novo"
          style={{
            padding: "10px 18px",
            borderRadius: "10px",
            background: "#c9a84c",
            color: "#0a0d14",
            fontWeight: 700,
            fontSize: "13px",
            textDecoration: "none",
          }}
        >
          + Criar Curso em Vídeo
        </Link>
      </div>

      {loading ? (
        <p style={{ color: "#9baab8" }}>A carregar cursos...</p>
      ) : cursos.length === 0 ? (
        <div
          style={{
            background: "#0d1320",
            border: "1px dashed rgba(255,255,255,0.14)",
            borderRadius: "16px",
            padding: "44px 20px",
            textAlign: "center",
          }}
        >
          <p style={{ color: "#9baab8", marginBottom: "14px" }}>
            Ainda não publicou nenhuma vídeo-aula ou formação completa.
          </p>
          <Link
            href="/vendedor/cursos/novo"
            style={{
              padding: "10px 20px",
              borderRadius: "10px",
              background: "#c9a84c",
              color: "#0a0d14",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            Criar Primeiro Curso
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: "16px",
          }}
        >
          {cursos.map((curso) => {
            const st = curso.statusModeracao || "aprovado";
            const badge = STATUS_MODERACAO_LABEL[st] || STATUS_MODERACAO_LABEL.aprovado;
            const totalAulas = (curso.modulos || []).reduce(
              (acc, m) => acc + (m.aulas?.length || 0),
              0
            );
            const firstVid = curso.modulos?.[0]?.aulas?.[0]?.youtubeId;
            const capa =
              curso.capaUrl ||
              (firstVid ? `https://img.youtube.com/vi/${firstVid}/hqdefault.jpg` : "");
            const canPause = st === "aprovado" || st === "pausado";
            const canDelete =
              (st === "rascunho" || st === "rejeitado" || st === "em_analise") &&
              (curso.vendasCount || 0) === 0;

            return (
              <div
                key={curso.id}
                style={{
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: "16px",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.35)",
                }}
              >
                <div style={{ height: "145px", background: "#101726", position: "relative" }}>
                  {capa ? (
                    <img
                      src={capa}
                      alt={curso.titulo}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "28px" }}>
                      🎬
                    </div>
                  )}
                  <span
                    style={{
                      position: "absolute",
                      top: "10px",
                      left: "10px",
                      fontSize: "10.5px",
                      fontWeight: 700,
                      padding: "3px 10px",
                      borderRadius: "999px",
                      color: badge.color,
                      background: "#0d1320",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                    }}
                  >
                    {badge.label}
                  </span>
                </div>

                <div style={{ padding: "16px", flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div>
                    <div style={{ color: "#c9a84c", fontSize: "11px", fontWeight: 700 }}>
                      {curso.categoria} · {(curso.modulos || []).length} módulos · {totalAulas} aulas
                    </div>
                    <h3 style={{ color: "#f0f4f8", fontSize: "15px", fontWeight: 700, margin: "4px 0" }}>
                      {curso.titulo}
                    </h3>
                    <div style={{ color: "#c9a84c", fontWeight: 800, fontSize: "15px" }}>
                      {Number(curso.preco).toLocaleString()} MT{" "}
                      <span style={{ color: "#6b7280", fontWeight: 500, fontSize: "12px" }}>
                        · {curso.vendasCount || 0} alunos
                      </span>
                    </div>
                  </div>

                  {st === "rejeitado" && curso.motivoRejeicao && (
                    <div
                      style={{
                        padding: "8px 10px",
                        borderRadius: "8px",
                        background: "rgba(239,68,68,0.12)",
                        border: "1px solid rgba(239,68,68,0.35)",
                        color: "#fca5a5",
                        fontSize: "12px",
                      }}
                    >
                      <strong>Motivo da recusa:</strong> {curso.motivoRejeicao}
                    </div>
                  )}

                  <div style={{ display: "flex", gap: "8px", marginTop: "auto", paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                    <Link
                      href={`/vendedor/cursos/novo?editId=${curso.id}`}
                      style={{
                        flex: 1,
                        padding: "8px 10px",
                        borderRadius: "8px",
                        background: "#080c14",
                        border: "1px solid rgba(255,255,255,0.12)",
                        color: "#f0f4f8",
                        fontSize: "12px",
                        fontWeight: 600,
                        textAlign: "center",
                        textDecoration: "none",
                      }}
                    >
                      Editar / Aulas
                    </Link>

                    {canPause && (
                      <button
                        type="button"
                        onClick={() => handleTogglePausa(curso)}
                        style={{
                          padding: "8px 12px",
                          borderRadius: "8px",
                          background: st === "pausado" ? "rgba(201,168,76,0.15)" : "rgba(245,158,11,0.15)",
                          border: "none",
                          color: st === "pausado" ? "#f0d080" : "#fbbf24",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {st === "pausado" ? "Reativar" : "Pausar"}
                      </button>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleExcluir(curso)}
                        style={{
                          padding: "8px 12px",
                          borderRadius: "8px",
                          background: "rgba(239,68,68,0.15)",
                          border: "none",
                          color: "#fca5a5",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Apagar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
