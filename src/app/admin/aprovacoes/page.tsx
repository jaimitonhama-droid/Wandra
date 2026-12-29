"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  doc,
  getDocs,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import {
  CursoMarketplace,
  DenunciaItem,
  formatarDataMz,
  LivroMarketplace,
  STATUS_MODERACAO_LABEL,
} from "@/utils/marketplace";
import { useAuthProfile } from "@/utils/useAuthProfile";

export default function AdminAprovacoesPage() {
  const { user } = useAuthProfile();
  const [tab, setTab] = useState<"livros" | "cursos" | "denuncias">("livros");
  const [mostrarTodos, setMostrarTodos] = useState(false);
  const [livros, setLivros] = useState<LivroMarketplace[]>([]);
  const [cursos, setCursos] = useState<CursoMarketplace[]>([]);
  const [denuncias, setDenuncias] = useState<DenunciaItem[]>([]);
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    const [lSnap, cSnap, dSnap] = await Promise.all([
      getDocs(collection(db, "livros")),
      getDocs(collection(db, "cursos")),
      getDocs(collection(db, "denuncias")),
    ]);

    return {
      livrosList: lSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<LivroMarketplace, "id">) }))
        .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || "")),
      cursosList: cSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<CursoMarketplace, "id">) }))
        .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || "")),
      denunciasList: dSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<DenunciaItem, "id">) }))
        .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || "")),
    };
  };

  const carregar = async () => {
    setLoading(true);
    try {
      const res = await fetchAll();
      setLivros(res.livrosList);
      setCursos(res.cursosList);
      setDenuncias(res.denunciasList);
    } catch (err) {
      console.error("Erro ao carregar fila de moderação:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchAll()
      .then((res) => {
        if (!active) return;
        setLivros(res.livrosList);
        setCursos(res.cursosList);
        setDenuncias(res.denunciasList);
      })
      .catch((err) => console.error("Erro ao carregar fila de moderação:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAprovar = async (col: "livros" | "cursos", id: string, vendedorId?: string) => {
    try {
      const nowIso = new Date().toISOString();
      await updateDoc(doc(db, col, id), {
        statusModeracao: "aprovado",
        ativo: true,
        motivoRejeicao: "",
        atualizadoEm: nowIso,
      });

      if (vendedorId && vendedorId !== "sabedoria-oficial") {
        await updateDoc(doc(db, "vendedores", vendedorId), {
          status: "ativo",
          atualizadoEm: nowIso,
        }).catch(() => {});
      }

      await carregar();
    } catch (err) {
      alert("Erro ao aprovar material.");
      console.error(err);
    }
  };

  const handleRejeitar = async (col: "livros" | "cursos", id: string) => {
    const motivo = (motivos[id] || "").trim();
    if (!motivo) {
      alert("Escreva o motivo da recusa antes de rejeitar para que o vendedor possa corrigir.");
      return;
    }
    try {
      await updateDoc(doc(db, col, id), {
        statusModeracao: "rejeitado",
        ativo: false,
        motivoRejeicao: motivo,
        atualizadoEm: new Date().toISOString(),
      });
      await carregar();
    } catch (err) {
      alert("Erro ao rejeitar material.");
      console.error(err);
    }
  };

  const handleAbrirPdfAdmin = async (livroId: string) => {
    if (!user) return;
    const tok = await user.getIdToken();
    window.open(
      `/api/livros/download?id=${encodeURIComponent(livroId)}&token=${encodeURIComponent(tok)}`,
      "_blank"
    );
  };

  const handleResolverDenuncia = async (den: DenunciaItem, pausarProduto: boolean) => {
    try {
      if (pausarProduto) {
        const col = den.materialTipo === "curso" ? "cursos" : "livros";
        await updateDoc(doc(db, col, den.materialId), {
          statusModeracao: "pausado",
          ativo: false,
          atualizadoEm: new Date().toISOString(),
        }).catch(() => {});
      }
      await updateDoc(doc(db, "denuncias", den.id), {
        status: "resolvida",
      });
      await carregar();
    } catch (err) {
      alert("Erro ao atualizar denúncia.");
      console.error(err);
    }
  };

  const livrosPendentes = livros.filter((l) => l.statusModeracao === "em_analise");
  const cursosPendentes = cursos.filter((c) => c.statusModeracao === "em_analise");
  const denunciasAbertas = denuncias.filter((d) => d.status === "aberta");

  const listaLivros = mostrarTodos
    ? livros.filter((l) => l.vendedorId && l.vendedorId !== "sabedoria-oficial")
    : livrosPendentes;
  const listaCursos = mostrarTodos ? cursos : cursosPendentes;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
            Central de Moderação & Aprovações
          </h1>
          <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
            Revise os PDFs, vídeo-aulas e denúncias antes de publicar no catálogo público.
          </p>
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#cbd5e1", fontSize: "12.5px", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={mostrarTodos}
            onChange={(e) => setMostrarTodos(e.target.checked)}
          />
          Mostrar também itens já moderados
        </label>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        {[
          { id: "livros" as const, label: `Livros & E-books (${livrosPendentes.length} pendentes)` },
          { id: "cursos" as const, label: `Cursos em Vídeo (${cursosPendentes.length} pendentes)` },
          { id: "denuncias" as const, label: `Denúncias (${denunciasAbertas.length} abertas)` },
        ].map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: "9px 16px",
                borderRadius: "10px",
                border: active ? "1px solid #c9a84c" : "1px solid rgba(255,255,255,0.14)",
                background: active ? "#c9a84c" : "#0d1320",
                color: active ? "#0a0d14" : "#cbd5e1",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <p style={{ color: "#9baab8" }}>A carregar fila...</p>
      ) : tab === "livros" ? (
        listaLivros.length === 0 ? (
          <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "16px", padding: "36px", textAlign: "center", color: "#9baab8" }}>
            ✓ Nenhuma submissão de livro ou e-book pendente no momento.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {listaLivros.map((item) => {
              const st = item.statusModeracao || "em_analise";
              const badge = STATUS_MODERACAO_LABEL[st] || STATUS_MODERACAO_LABEL.em_analise;
              return (
                <div
                  key={item.id}
                  style={{
                    background: "#0d1320",
                    border: "1px solid rgba(255,255,255,0.09)",
                    borderRadius: "16px",
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "14px", flexWrap: "wrap" }}>
                    <div style={{ display: "flex", gap: "12px", flex: "1 1 300px" }}>
                      {item.capaUrl && (
                        <img
                          src={item.capaUrl}
                          alt={item.titulo}
                          style={{ width: "60px", height: "84px", objectFit: "cover", borderRadius: "8px", flexShrink: 0, border: "1px solid rgba(255,255,255,0.09)" }}
                        />
                      )}
                      <div>
                        <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "999px", color: badge.color, background: badge.bg }}>
                          {badge.label}
                        </span>
                        <h3 style={{ color: "#f0f4f8", fontSize: "16px", margin: "6px 0 4px 0" }}>{item.titulo}</h3>
                        <div style={{ color: "#9baab8", fontSize: "12.5px" }}>
                          Vendedor: <strong style={{ color: "#f0f4f8" }}>{item.vendedorNome || item.autor}</strong> · {item.categoria} ·{" "}
                          <strong style={{ color: "#c9a84c" }}>{Number(item.preco).toLocaleString()} MT</strong>
                        </div>
                        {item.descricao && (
                          <p style={{ color: "#cbd5e1", fontSize: "12.5px", margin: "8px 0 0 0", lineHeight: 1.5 }}>
                            {item.descricao.slice(0, 220)}
                            {item.descricao.length > 220 ? "..." : ""}
                          </p>
                        )}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => handleAbrirPdfAdmin(item.id)}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "8px",
                          background: "#080c14",
                          color: "#f0f4f8",
                          border: "1px solid rgba(255,255,255,0.14)",
                          fontWeight: 700,
                          fontSize: "12.5px",
                          cursor: "pointer",
                        }}
                      >
                        📄 Rever PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAprovar("livros", item.id, item.vendedorId)}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "8px",
                          background: "#c9a84c",
                          color: "#0a0d14",
                          border: "none",
                          fontWeight: 700,
                          fontSize: "12.5px",
                          cursor: "pointer",
                        }}
                      >
                        ✓ Aprovar e Publicar
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", paddingTop: "10px", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                    <input
                      type="text"
                      placeholder="Motivo da recusa (obrigatório caso rejeite)..."
                      value={motivos[item.id] || ""}
                      onChange={(e) => setMotivos({ ...motivos, [item.id]: e.target.value })}
                      style={{
                        flex: "1 1 260px",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        background: "#080c14",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "#f0f4f8",
                        fontSize: "12.5px",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRejeitar("livros", item.id)}
                      style={{
                        padding: "8px 14px",
                        borderRadius: "8px",
                        background: "rgba(239,68,68,0.15)",
                        color: "#fca5a5",
                        border: "1px solid rgba(239,68,68,0.35)",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                      }}
                    >
                      ✕ Rejeitar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === "cursos" ? (
        listaCursos.length === 0 ? (
          <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "16px", padding: "36px", textAlign: "center", color: "#9baab8" }}>
            ✓ Nenhum curso pendente de aprovação.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {listaCursos.map((curso) => {
              const st = curso.statusModeracao || "em_analise";
              const badge = STATUS_MODERACAO_LABEL[st] || STATUS_MODERACAO_LABEL.em_analise;
              const totalAulas = (curso.modulos || []).reduce((acc, m) => acc + (m.aulas?.length || 0), 0);
              return (
                <div
                  key={curso.id}
                  style={{
                    background: "#0d1320",
                    border: "1px solid rgba(255,255,255,0.09)",
                    borderRadius: "16px",
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                    <div>
                      <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "999px", color: badge.color, background: badge.bg }}>
                        {badge.label}
                      </span>
                      <h3 style={{ color: "#f0f4f8", fontSize: "16px", margin: "6px 0 4px 0" }}>{curso.titulo}</h3>
                      <div style={{ color: "#9baab8", fontSize: "12.5px" }}>
                        Instrutor: <strong style={{ color: "#f0f4f8" }}>{curso.vendedorNome}</strong> · {totalAulas} aulas ·{" "}
                        <strong style={{ color: "#c9a84c" }}>{Number(curso.preco).toLocaleString()} MT</strong>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      {curso.modulos?.[0]?.aulas?.[0]?.id && (
                        <Link
                          href={`/cursos/${curso.id}/aula/${curso.modulos[0].aulas[0].id}`}
                          target="_blank"
                          style={{
                            padding: "8px 14px",
                            borderRadius: "8px",
                            background: "#080c14",
                            border: "1px solid rgba(255,255,255,0.14)",
                            color: "#f0f4f8",
                            fontSize: "12.5px",
                            fontWeight: 700,
                            textDecoration: "none",
                          }}
                        >
                          ▶ Assistir Aula 1
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAprovar("cursos", curso.id, curso.vendedorId)}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "8px",
                          background: "#c9a84c",
                          color: "#0a0d14",
                          border: "none",
                          fontWeight: 700,
                          fontSize: "12.5px",
                          cursor: "pointer",
                        }}
                      >
                        ✓ Aprovar Curso
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                    <input
                      type="text"
                      placeholder="Motivo da recusa..."
                      value={motivos[curso.id] || ""}
                      onChange={(e) => setMotivos({ ...motivos, [curso.id]: e.target.value })}
                      style={{
                        flex: "1 1 260px",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        background: "#080c14",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "#f0f4f8",
                        fontSize: "12.5px",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRejeitar("cursos", curso.id)}
                      style={{
                        padding: "8px 14px",
                        borderRadius: "8px",
                        background: "rgba(239,68,68,0.15)",
                        color: "#fca5a5",
                        border: "1px solid rgba(239,68,68,0.35)",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        cursor: "pointer",
                      }}
                    >
                      ✕ Rejeitar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : denuncias.length === 0 ? (
        <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "16px", padding: "36px", textAlign: "center", color: "#9baab8" }}>
          Nenhuma denúncia registada pelos utilizadores.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {denuncias.map((d) => (
            <div
              key={d.id}
              style={{
                background: "#0d1320",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "16px",
                padding: "18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
                boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: "999px",
                    background: d.status === "aberta" ? "rgba(239,68,68,0.15)" : "rgba(201,168,76,0.15)",
                    color: d.status === "aberta" ? "#fca5a5" : "#f0d080",
                  }}
                >
                  {d.status === "aberta" ? "Aberta" : "Resolvida"}
                </span>
                <h3 style={{ color: "#f0f4f8", fontSize: "15px", margin: "6px 0 3px 0" }}>
                  {d.materialTitulo} — <span style={{ color: "#fbbf24" }}>{d.motivo}</span>
                </h3>
                <p style={{ color: "#cbd5e1", fontSize: "13px", margin: "0 0 4px 0" }}>{d.detalhes}</p>
                <div style={{ color: "#6b7280", fontSize: "11.5px" }}>
                  Reportado por {d.usuarioEmail || d.usuarioId} em {formatarDataMz(d.criadoEm)}
                </div>
              </div>

              {d.status === "aberta" && (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => handleResolverDenuncia(d, true)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "8px",
                      background: "rgba(239,68,68,0.15)",
                      color: "#fca5a5",
                      border: "1px solid rgba(239,68,68,0.35)",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Pausar Produto & Resolver
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolverDenuncia(d, false)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "8px",
                      background: "#080c14",
                      color: "#cbd5e1",
                      border: "1px solid rgba(255,255,255,0.14)",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Arquivar Reporte
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
