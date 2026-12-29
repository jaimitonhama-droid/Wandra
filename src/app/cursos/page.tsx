import CursosClient from "./CursosClient";
import { fetchPublicCursos, fetchPublicLivros } from "@/utils/firestoreRest";

export const dynamic = "force-dynamic";

export default async function CursosPage() {
  const [initialMateriais, initialCursos] = await Promise.all([
    fetchPublicLivros(),
    fetchPublicCursos(),
  ]);
  return (
    <CursosClient
      initialMateriais={initialMateriais}
      initialCursos={initialCursos}
    />
  );
}
