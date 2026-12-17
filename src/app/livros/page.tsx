import LivrosClient from "./LivrosClient";
import { fetchPublicLivros } from "@/utils/firestoreRest";

export const dynamic = "force-dynamic";

export default async function LivrosPage() {
  const initialLivros = await fetchPublicLivros();
  return <LivrosClient initialLivros={initialLivros} />;
}
