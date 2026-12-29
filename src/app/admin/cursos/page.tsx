"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { db } from "@/services/firebase";
import {
  CursoMarketplace,
  STATUS_MODERACAO_LABEL,
  StatusModeracao,
} from "@/utils/marketplace";

export default function AdminCursosPage() {
  const [cursos, setCursos] = useState<CursoMarketplace[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCursos = async () => {
    const snap = await getDocs(collection(db, "cursos"));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CursoMarketplace, "id">) }))
      .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
  };

  const carregar = async () => {
    setLoading(true);
    try {
      setCursos(await fetchCursos());
    } catch (err) {
      console.error("Erro ao carregar cursos no admin:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchCursos()
      .then((list) => {
        if (active) setCursos(list);
      })
      .catch((err) => console.error("Erro ao carregar cursos no admin:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleAtivo = async (curso: CursoMarketplace) => {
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
      alert("Erro ao atualizar estado do curso.");
      console.error(err);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
            Cursos & Vídeo-Aulas ({cursos.length})
          </h1>
          <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
            Todos os cursos publicados pela equipa oficial e pelos instrutores do marketplace.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link
            href="/admin/aprovacoes"
            style={{
              padding: "9px 16px",
              borderRadius: "10px",
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            Moderar Cursos Pendentes
          </Link>
          <Link
            href="/vendedor/cursos/novo"
            style={{
              padding: "9px 16px",
              borderRadius: "10px",
              background: "#c9a84c",
              color: "#0a0d14",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            + Novo Curso (via Painel Criador)
          </Link>
        </div>
      </div>

      {loading ? (
        <p style={{ color: "#9baab8" }}>A carregar cursos...</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "16px" }}>
          {cursos.map((curso) => {
            const st = curso.statusModeracao || "aprovado";
            const badge = STATUS_MODERACAO_LABEL[st] || STATUS_MODERACAO_LABEL.aprovado;
            const totalAulas = (curso.modulos || []).reduce(
              (acc, m) => acc + (m.aulas?.length || 0),
              0
            );
            return (
              <div
                key={curso.id}
                style={{
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: "16px",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "999px", color: badge.color, background: badge.bg }}>
                    {badge.label}
                  </span>
                  <span style={{ color: "#9baab8", fontSize: "12px" }}>{totalAulas} aulas</span>
                </div>

                <h3 style={{ color: "#f0f4f8", fontSize: "15px", fontWeight: 700, margin: 0 }}>
                  {curso.titulo}
                </h3>
                <div style={{ color: "#9baab8", fontSize: "12.5px" }}>
                  Autor: <strong style={{ color: "#f0f4f8" }}>{curso.vendedorNome || "KHARINA"}</strong>
                </div>
                <div style={{ color: "#c9a84c", fontWeight: 800, fontSize: "15px" }}>
                  {Number(curso.preco).toLocaleString()} MT · {curso.vendasCount || 0} alunos
                </div>

                <div style={{ display: "flex", gap: "8px", marginTop: "auto", paddingTop: "10px", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                  <Link
                    href={`/cursos/${curso.id}`}
                    target="_blank"
                    style={{
                      flex: 1,
                      padding: "8px",
                      borderRadius: "8px",
                      background: "#080c14",
                      border: "1px solid rgba(255,255,255,0.14)",
                      color: "#f0f4f8",
                      fontSize: "12px",
                      fontWeight: 600,
                      textAlign: "center",
                      textDecoration: "none",
                    }}
                  >
                    Ver Página
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggleAtivo(curso)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "8px",
                      background: st === "pausado" ? "rgba(201,168,76,0.15)" : "rgba(245,158,11,0.15)",
                      color: st === "pausado" ? "#f0d080" : "#fbbf24",
                      border: st === "pausado" ? "1px solid rgba(201,168,76,0.3)" : "1px solid rgba(245,158,11,0.35)",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {st === "pausado" ? "Ativar" : "Pausar"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
