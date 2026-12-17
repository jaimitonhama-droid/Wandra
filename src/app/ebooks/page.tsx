import EbooksClient from "./EbooksClient";
import { fetchPublicLivros } from "@/utils/firestoreRest";

export const dynamic = "force-dynamic";

export default async function EbooksPage() {
  const todos = await fetchPublicLivros();
  const initialEbooks = todos.filter((l) => l.tipo === "ebook");
  return <EbooksClient initialEbooks={initialEbooks} />;
}
