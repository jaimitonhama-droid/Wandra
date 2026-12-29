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
  CATEGORIAS_MARKETPLACE,
  LivroMarketplace,
  STATUS_MODERACAO_LABEL,
  StatusModeracao,
} from "@/utils/marketplace";
import { useAuthProfile } from "@/utils/useAuthProfile";

export default function VendedorProdutosPage() {
  const { user } = useAuthProfile();
  const [itens, setItens] = useState<LivroMarketplace[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState<"todos" | StatusModeracao>("todos");
  const [editItem, setEditItem] = useState<LivroMarketplace | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchProdutos = async (uid: string) => {
    const snap = await getDocs(
      query(collection(db, "livros"), where("vendedorId", "==", uid))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<LivroMarketplace, "id">) }))
      .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
  };

  const carregar = async () => {
    if (!user) return;
    setLoading(true);
    try {
      setItens(await fetchProdutos(user.uid));
    } catch (err) {
      console.error("Erro ao carregar produtos do vendedor:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchProdutos(user.uid)
      .then((list) => {
        if (active) setItens(list);
      })
      .catch((err) => console.error("Erro ao carregar produtos do vendedor:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleTogglePausa = async (item: LivroMarketplace) => {
    const isPausado = item.statusModeracao === "pausado" || item.ativo === false;
    const nextStatus: StatusModeracao = isPausado ? "aprovado" : "pausado";
    const nextAtivo = isPausado;
    try {
      await updateDoc(doc(db, "livros", item.id), {
        statusModeracao: nextStatus,
        ativo: nextAtivo,
        atualizadoEm: new Date().toISOString(),
      });
      await carregar();
    } catch (err) {
      alert("Não foi possível alterar o estado. Apenas obras aprovadas ou pausadas podem alternar.");
      console.error(err);
    }
  };

  const handleExcluir = async (item: LivroMarketplace) => {
    if ((item.vendasCount || 0) > 0 || item.statusModeracao === "aprovado" || item.statusModeracao === "pausado") {
      alert("Obras já publicadas ou com vendas não podem ser apagadas. Use 'Pausar' para removê-la da vitrine preservando os compradores.");
      return;
    }
    if (!confirm(`Apagar permanentemente "${item.titulo}"?`)) return;
    try {
      await deleteDoc(doc(db, "livros", item.id));
      await carregar();
    } catch (err) {
      alert("Erro ao apagar material.");
      console.error(err);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent, submitForReview: boolean) => {
    e.preventDefault();
    if (!editItem) return;
    setSaving(true);
    try {
      const nextStatus: StatusModeracao = submitForReview
        ? "em_analise"
        : editItem.statusModeracao || "rascunho";
      await updateDoc(doc(db, "livros", editItem.id), {
        titulo: editItem.titulo.trim(),
        autor: editItem.autor.trim(),
        categoria: editItem.categoria,
        preco: Number(editItem.preco) || 25,
        descricao: editItem.descricao || "",
        statusModeracao: nextStatus,
        ativo: nextStatus === "aprovado",
        atualizadoEm: new Date().toISOString(),
      });
      setEditItem(null);
      await carregar();
    } catch (err) {
      alert("Erro ao guardar alterações.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const filtrados =
    filtroStatus === "todos"
      ? itens
      : itens.filter((i) => (i.statusModeracao || "aprovado") === filtroStatus);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
            Meus Livros & E-books
          </h1>
          <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
            Gerencie as suas publicações em PDF, preços e moderação.
          </p>
        </div>
        <Link
          href="/vendedor/produtos/novo"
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
          + Publicar Livro / E-book
        </Link>
      </div>

      {/* Filtros de Estado */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        {(
          [
            { id: "todos", label: "Todos" },
            { id: "aprovado", label: "Publicados" },
            { id: "em_analise", label: "Em Análise" },
            { id: "rejeitado", label: "Rejeitados" },
            { id: "pausado", label: "Pausados" },
            { id: "rascunho", label: "Rascunhos" },
          ] as const
        ).map((tab) => {
          const active = filtroStatus === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFiltroStatus(tab.id)}
              style={{
                padding: "7px 14px",
                borderRadius: "999px",
                border: active ? "1px solid #c9a84c" : "1px solid rgba(255,255,255,0.14)",
                background: active ? "#c9a84c" : "#0d1320",
                color: active ? "#0a0d14" : "#cbd5e1",
                fontSize: "12.5px",
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <p style={{ color: "#9baab8" }}>A carregar publicações...</p>
      ) : filtrados.length === 0 ? (
        <div
          style={{
            background: "#0d1320",
            border: "1px dashed rgba(255,255,255,0.14)",
            borderRadius: "16px",
            padding: "40px 20px",
            textAlign: "center",
          }}
        >
          <p style={{ color: "#9baab8", marginBottom: "14px" }}>
            Nenhum material encontrado nesta categoria.
          </p>
          <Link
            href="/vendedor/produtos/novo"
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
            Publicar Primeiro Material
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "16px",
          }}
        >
          {filtrados.map((item) => {
            const st = item.statusModeracao || "aprovado";
            const badge = STATUS_MODERACAO_LABEL[st] || STATUS_MODERACAO_LABEL.aprovado;
            const canPause = st === "aprovado" || st === "pausado";
            const canDelete =
              (st === "rascunho" || st === "rejeitado" || st === "em_analise") &&
              (item.vendasCount || 0) === 0;

            return (
              <div
                key={item.id}
                style={{
                  background: "#0d1320",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: "16px",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.35)",
                }}
              >
                <div style={{ display: "flex", gap: "12px" }}>
                  <div
                    style={{
                      width: "64px",
                      height: "88px",
                      borderRadius: "8px",
                      background: "#101726",
                      overflow: "hidden",
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {item.capaUrl ? (
                      <img
                        src={item.capaUrl}
                        alt={item.titulo}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span>📖</span>
                    )}
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <span
                      style={{
                        display: "inline-block",
                        fontSize: "10.5px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        color: badge.color,
                        background: badge.bg,
                        marginBottom: "6px",
                      }}
                    >
                      {badge.label}
                    </span>
                    <h3
                      style={{
                        color: "#f0f4f8",
                        fontSize: "14px",
                        fontWeight: 700,
                        margin: "0 0 4px 0",
                      }}
                    >
                      {item.titulo}
                    </h3>
                    <div style={{ color: "#9baab8", fontSize: "12px" }}>
                      {item.tipo === "ebook" ? "E-book" : "Livro"} · {item.categoria}
                    </div>
                    <div style={{ color: "#c9a84c", fontWeight: 800, fontSize: "15px", marginTop: "4px" }}>
                      {Number(item.preco).toLocaleString()} MT ·{" "}
                      <span style={{ color: "#6b7280", fontWeight: 500, fontSize: "12px" }}>
                        {item.vendasCount || 0} vendas
                      </span>
                    </div>
                  </div>
                </div>

                {st === "rejeitado" && item.motivoRejeicao && (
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
                    <strong>Motivo da recusa:</strong> {item.motivoRejeicao}
                  </div>
                )}

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                  <button
                    type="button"
                    onClick={() => setEditItem(item)}
                    style={{
                      flex: 1,
                      padding: "7px 10px",
                      borderRadius: "8px",
                      background: "#080c14",
                      border: "1px solid rgba(255,255,255,0.12)",
                      color: "#f0f4f8",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Editar
                  </button>

                  {canPause && (
                    <button
                      type="button"
                      onClick={() => handleTogglePausa(item)}
                      style={{
                        flex: 1,
                        padding: "7px 10px",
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
                      onClick={() => handleExcluir(item)}
                      style={{
                        padding: "7px 10px",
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
            );
          })}
        </div>
      )}

      {/* MODAL EDITAR PRODUTO */}
      {editItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 200,
            background: "rgba(22,34,24,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <form
            onSubmit={(e) => handleSaveEdit(e, false)}
            style={{
              width: "100%",
              maxWidth: "480px",
              background: "#0d1320",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "18px",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 50px rgba(22,34,24,0.16)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ color: "#f0f4f8", fontSize: "17px", margin: 0 }}>Editar Material</h2>
              <button
                type="button"
                onClick={() => setEditItem(null)}
                style={{ background: "none", border: "none", color: "#9baab8", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <input
              type="text"
              required
              value={editItem.titulo}
              onChange={(e) => setEditItem({ ...editItem, titulo: e.target.value })}
              placeholder="Título"
              style={{
                padding: "10px 12px",
                borderRadius: "8px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
            <input
              type="text"
              required
              value={editItem.autor}
              onChange={(e) => setEditItem({ ...editItem, autor: e.target.value })}
              placeholder="Autor exibido"
              style={{
                padding: "10px 12px",
                borderRadius: "8px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <select
                value={editItem.categoria}
                onChange={(e) => setEditItem({ ...editItem, categoria: e.target.value })}
                style={{
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: "#080c14",
                  border: "1px solid rgba(255,255,255,0.14)",
                  color: "#f0f4f8",
                }}
              >
                {CATEGORIAS_MARKETPLACE.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="number"
                required
                min={10}
                value={editItem.preco}
                onChange={(e) => setEditItem({ ...editItem, preco: Number(e.target.value) })}
                placeholder="Preço (MT)"
                style={{
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: "#080c14",
                  border: "1px solid rgba(255,255,255,0.14)",
                  color: "#f0f4f8",
                }}
              />
            </div>
            <textarea
              rows={4}
              value={editItem.descricao || ""}
              onChange={(e) => setEditItem({ ...editItem, descricao: e.target.value })}
              placeholder="Descrição detalhada"
              style={{
                padding: "10px 12px",
                borderRadius: "8px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />

            <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "10px",
                  background: "#c9a84c",
                  color: "#0a0d14",
                  fontWeight: 700,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {saving ? "Guardando..." : "Guardar"}
              </button>
              {(editItem.statusModeracao === "rascunho" || editItem.statusModeracao === "rejeitado") && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={(e) => handleSaveEdit(e as unknown as React.FormEvent, true)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "10px",
                    background: "rgba(201,168,76,0.15)",
                    color: "#f0d080",
                    fontWeight: 700,
                    border: "1px solid rgba(201,168,76,0.3)",
                    cursor: "pointer",
                  }}
                >
                  Reenviar p/ Aprovação
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
