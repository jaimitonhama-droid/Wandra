"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/services/firebase";
import { uploadFiles } from "@/utils/uploadthing";
import { useAuthProfile } from "@/utils/useAuthProfile";

export default function VendedorPerfilPage() {
  const { user, vendedorProfile, refreshProfile } = useAuthProfile();

  const [nomeLojaInput, setNomeLojaInput] = useState<string | null>(null);
  const [especialidadeInput, setEspecialidadeInput] = useState<string | null>(null);
  const [cidadeInput, setCidadeInput] = useState<string | null>(null);
  const [bioInput, setBioInput] = useState<string | null>(null);
  const [whatsappInput, setWhatsappInput] = useState<string | null>(null);
  const [avatarUrlInput, setAvatarUrlInput] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const [metodoSaque, setMetodoSaque] = useState<"M-Pesa" | "e-Mola">("M-Pesa");
  const [numeroSaque, setNumeroSaque] = useState("");
  const [nomeTitular, setNomeTitular] = useState("");
  const [comissaoPersonalizada, setComissaoPersonalizada] = useState<number | null>(null);

  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const nomeLoja = nomeLojaInput !== null ? nomeLojaInput : vendedorProfile?.nomeLoja || "";
  const especialidade =
    especialidadeInput !== null ? especialidadeInput : vendedorProfile?.especialidade || "";
  const cidade = cidadeInput !== null ? cidadeInput : vendedorProfile?.cidade || "";
  const bio = bioInput !== null ? bioInput : vendedorProfile?.bio || "";
  const whatsappContato =
    whatsappInput !== null ? whatsappInput : vendedorProfile?.whatsappContato || "";
  const avatarUrl =
    avatarUrlInput !== null ? avatarUrlInput : vendedorProfile?.avatarUrl || "";

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "vendedores_financeiro", user.uid))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setMetodoSaque(d.metodoSaque === "e-Mola" ? "e-Mola" : "M-Pesa");
          setNumeroSaque(String(d.numeroSaque || ""));
          setNomeTitular(String(d.nomeTitular || ""));
          setComissaoPersonalizada(
            typeof d.comissaoPercentual === "number" ? d.comissaoPercentual : null
          );
        }
      })
      .catch(() => {});
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSalvando(true);
    setFeedback(null);

    try {
      let finalAvatar = avatarUrl;
      if (avatarFile) {
        const res = await uploadFiles("imageUploader", { files: [avatarFile] });
        finalAvatar = res[0]?.ufsUrl || res[0]?.url || finalAvatar;
      }

      const nowIso = new Date().toISOString();
      await updateDoc(doc(db, "vendedores", user.uid), {
        nomeLoja: nomeLoja.trim(),
        especialidade: especialidade.trim(),
        cidade: cidade.trim(),
        bio: bio.trim(),
        whatsappContato: whatsappContato.replace(/\D/g, ""),
        avatarUrl: finalAvatar,
        atualizadoEm: nowIso,
      });

      await setDoc(
        doc(db, "vendedores_financeiro", user.uid),
        {
          vendedorId: user.uid,
          metodoSaque,
          numeroSaque: numeroSaque.replace(/\D/g, ""),
          nomeTitular: nomeTitular.trim(),
          atualizadoEm: nowIso,
        },
        { merge: true }
      );

      await refreshProfile();
      setAvatarUrlInput(finalAvatar);
      setAvatarFile(null);
      setFeedback("✓ Perfil da loja e dados de recebimento actualizados com sucesso.");
    } catch (err) {
      console.error("Erro ao guardar perfil de vendedor:", err);
      setFeedback("Erro ao guardar alterações. Tente novamente.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div style={{ maxWidth: "740px" }}>
      <h1 style={{ color: "#f0f4f8", fontSize: "20px", fontWeight: 700, margin: "0 0 4px 0" }}>
        Perfil Público & Dados de Recebimento
      </h1>
      <p style={{ color: "#9baab8", fontSize: "13px", marginBottom: "20px" }}>
        Actualize a aparência da sua página (/autor/{vendedorProfile?.slug}) e os seus dados M-Pesa / e-Mola.
      </p>

      {feedback && (
        <div
          style={{
            marginBottom: "16px",
            padding: "11px 14px",
            borderRadius: "10px",
            background: "rgba(201,168,76,0.15)",
            border: "1px solid rgba(201,168,76,0.3)",
            color: "#f0d080",
            fontSize: "13px",
          }}
        >
          {feedback}
        </div>
      )}

      <form
        onSubmit={handleSave}
        style={{
          background: "#0d1320",
          border: "1px solid rgba(255,255,255,0.09)",
          borderRadius: "18px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "16px",
              background: "#101726",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
            }}
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <span>🏪</span>
            )}
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              Foto / Logótipo da Loja
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              style={{ color: "#9baab8", fontSize: "12px" }}
            />
          </div>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
            Nome Público da Loja / Autor
          </label>
          <input
            type="text"
            required
            value={nomeLoja}
            onChange={(e) => setNomeLojaInput(e.target.value)}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: "10px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
            }}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              Especialidade
            </label>
            <input
              type="text"
              value={especialidade}
              onChange={(e) => setEspecialidadeInput(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              Cidade
            </label>
            <input
              type="text"
              value={cidade}
              onChange={(e) => setCidadeInput(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
          </div>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
            Biografia Pública
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBioInput(e.target.value)}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: "10px",
              background: "#080c14",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#f0f4f8",
            }}
          />
        </div>

        <hr style={{ borderColor: "rgba(255,255,255,0.07)", margin: "6px 0" }} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ color: "#c9a84c", fontSize: "14px", margin: 0 }}>
            Dados Privados de Saque (Visível apenas para si e Admin)
          </h3>
          {comissaoPersonalizada !== null && (
            <span style={{ fontSize: "11.5px", color: "#fbbf24", fontWeight: 700 }}>
              Comissão especial: {comissaoPersonalizada}%
            </span>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              Método de Levantamento
            </label>
            <select
              value={metodoSaque}
              onChange={(e) => setMetodoSaque(e.target.value as "M-Pesa" | "e-Mola")}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            >
              <option value="M-Pesa">M-Pesa</option>
              <option value="e-Mola">e-Mola</option>
            </select>
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              Número {metodoSaque}
            </label>
            <input
              type="tel"
              required
              value={numeroSaque}
              onChange={(e) => setNumeroSaque(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              Titular da Conta Móvel
            </label>
            <input
              type="text"
              required
              value={nomeTitular}
              onChange={(e) => setNomeTitular(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "#9baab8", fontWeight: 600, marginBottom: "5px" }}>
              WhatsApp de Contacto Admin
            </label>
            <input
              type="tel"
              value={whatsappContato}
              onChange={(e) => setWhatsappInput(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                background: "#080c14",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#f0f4f8",
              }}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={salvando}
          style={{
            marginTop: "6px",
            padding: "13px",
            borderRadius: "12px",
            background: "#c9a84c",
            color: "#0a0d14",
            fontWeight: 700,
            fontSize: "14px",
            border: "none",
            cursor: "pointer",
          }}
        >
          {salvando ? "A guardar..." : "Guardar Alterações"}
        </button>
      </form>
    </div>
  );
}
