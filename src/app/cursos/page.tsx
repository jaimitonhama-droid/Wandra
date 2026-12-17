import CursosClient from "./CursosClient";
import { fetchPublicLivros } from "@/utils/firestoreRest";

export const dynamic = "force-dynamic";

export default async function CursosPage() {
  const initialMateriais = await fetchPublicLivros();
  return <CursosClient initialMateriais={initialMateriais} />;
}
