import { collection, addDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "@/services/firebase";

export interface CursoConfig {
  id: string;
  titulo: string;
  preco: number;
  primeiraAulaId: string;
}

export const CURSOS_CONFIG: Record<string, CursoConfig> = {
  "PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH": {
    id: "PLuAV1DdzdhUZuNioOkcUsCy_vP1PQaRfH",
    titulo: "Curso de FOREX 2026 - Do Zero para Iniciantes",
    preco: 950,
    primeiraAulaId: "d3f6dgIAInI",
  },
  "PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS": {
    id: "PLnZYFysZKTEw3rpytHVDTo5ph-DbfjjBS",
    titulo: "Curso de Dropshipping Nacional em Moçambique",
    preco: 950,
    primeiraAulaId: "o05s1jny60A",
  },
};

export function normalizePaymentStatus(
  status?: string | null
): "aprovado" | "pendente" | "rejeitado" {
  const s = (status || "").toLowerCase();
  if (s === "succeeded" || s === "success" || s === "paid" || s === "completed" || s === "aprovado") {
    return "aprovado";
  }
  if (s === "failed" || s === "cancelled" || s === "canceled" || s === "rejected" || s === "expired" || s === "rejeitado") {
    return "rejeitado";
  }
  return "pendente";
}

export async function unlockCompraIfNeeded(params: {
  usuarioId?: string | null;
  materialId?: string | null;
  titulo?: string | null;
  tipo?: string | null;
}) {
  const { usuarioId, materialId, titulo, tipo } = params;
  if (!usuarioId || !materialId) return;

  const existingSnap = await getDocs(
    query(
      collection(db, "compras"),
      where("usuarioId", "==", usuarioId),
      where("materialId", "==", materialId)
    )
  );

  if (!existingSnap.empty) return;

  await addDoc(collection(db, "compras"), {
    usuarioId,
    materialId,
    titulo: titulo || "Material Sabedoria Digital",
    tipo: tipo || "livro",
    compradoEm: new Date().toISOString(),
    status: "liberado",
  });
}
