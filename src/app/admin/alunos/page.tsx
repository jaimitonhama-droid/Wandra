"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/services/firebase";
import { formatarDataMz } from "@/utils/marketplace";

interface UsuarioRow {
  id: string;
  nome?: string;
  email?: string;
  whatsapp?: string;
  role?: string;
  criadoEm?: string;
  comprasCount: number;
}

export default function AdminAlunosPage() {
  const [alunos, setAlunos] = useState<UsuarioRow[]>([]);
  const [busca, setBusca] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [uSnap, cSnap] = await Promise.all([
          getDocs(collection(db, "usuarios")),
          getDocs(collection(db, "compras")),
        ]);
        if (!active) return;

        const comprasCountByUser: Record<string, number> = {};
        cSnap.docs.forEach((d) => {
          const uid = String(d.data()?.usuarioId || "");
          if (uid) comprasCountByUser[uid] = (comprasCountByUser[uid] || 0) + 1;
        });

        const lista = uSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              nome: data.nome ? String(data.nome) : "Utilizador",
              email: data.email ? String(data.email) : "",
              whatsapp: data.whatsapp ? String(data.whatsapp) : "",
              role: data.role ? String(data.role) : "cliente",
              criadoEm: data.criadoEm ? String(data.criadoEm) : "",
              comprasCount: comprasCountByUser[d.id] || 0,
            } as UsuarioRow;
          })
          .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));

        setAlunos(lista);
      } catch (err) {
        console.error("Erro ao carregar utilizadores:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtrados = alunos.filter((a) => {
    if (!busca.trim()) return true;
    const q = busca.trim().toLowerCase();
    return (
      (a.nome || "").toLowerCase().includes(q) ||
      (a.email || "").toLowerCase().includes(q) ||
      (a.role || "").toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
            Alunos & Utilizadores Registados ({alunos.length})
          </h1>
          <p style={{ color: "#9baab8", fontSize: "13px", margin: 0 }}>
            Contas de leitores, alunos e vendedores activos na plataforma.
          </p>
        </div>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Pesquisar nome, email ou perfil..."
          style={{
            padding: "9px 14px",
            borderRadius: "10px",
            background: "#0d1320",
            border: "1px solid rgba(255,255,255,0.14)",
            color: "#f0f4f8",
            fontSize: "13px",
            minWidth: "240px",
          }}
        />
      </div>

      <div style={{ background: "#0d1320", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "16px", padding: "18px", overflowX: "auto", boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)" }}>
        {loading ? (
          <p style={{ color: "#9baab8" }}>A carregar utilizadores...</p>
        ) : filtrados.length === 0 ? (
          <p style={{ color: "#9baab8", margin: 0 }}>Nenhum utilizador encontrado.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.09)", color: "#9baab8", textAlign: "left" }}>
                <th style={{ padding: "8px 10px" }}>Nome</th>
                <th style={{ padding: "8px 10px" }}>E-mail</th>
                <th style={{ padding: "8px 10px" }}>WhatsApp</th>
                <th style={{ padding: "8px 10px" }}>Perfil</th>
                <th style={{ padding: "8px 10px" }}>Compras</th>
                <th style={{ padding: "8px 10px" }}>Registo</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((a) => (
                <tr key={a.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                  <td style={{ padding: "10px", color: "#f0f4f8", fontWeight: 600 }}>{a.nome}</td>
                  <td style={{ padding: "10px", color: "#cbd5e1" }}>{a.email}</td>
                  <td style={{ padding: "10px", color: "#9baab8" }}>{a.whatsapp || "—"}</td>
                  <td style={{ padding: "10px" }}>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background:
                          a.role === "vendedor"
                            ? "rgba(201,168,76,0.15)"
                            : a.role === "admin"
                            ? "rgba(245,158,11,0.15)"
                            : "#101726",
                        color:
                          a.role === "vendedor"
                            ? "#f0d080"
                            : a.role === "admin"
                            ? "#fbbf24"
                            : "#cbd5e1",
                      }}
                    >
                      {a.role}
                    </span>
                  </td>
                  <td style={{ padding: "10px", color: "#c9a84c", fontWeight: 700 }}>{a.comprasCount}</td>
                  <td style={{ padding: "10px", color: "#6b7280", fontSize: "12px" }}>
                    {a.criadoEm ? formatarDataMz(a.criadoEm) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
