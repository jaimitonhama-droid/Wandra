export interface ExtractedPdfCover {
  file: File;
  previewUrl: string;
}

/**
 * Renderiza a primeira página de um ficheiro PDF num canvas e devolve
 * uma imagem JPEG pronta para upload via UploadThing.
 */
export async function extractCoverFromPdf(
  pdfFile: File
): Promise<ExtractedPdfCover | null> {
  if (typeof window === "undefined") return null;

  try {
    const pdfjsLib = await import("pdfjs-dist");
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
    }

    const arrayBuffer = await pdfFile.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);

    const desiredWidth = 600;
    const initialViewport = page.getViewport({ scale: 1 });
    const scale = desiredWidth / Math.max(initialViewport.width, 1);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return null;

    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);

    await page.render({
      canvasContext: context,
      canvas,
      viewport,
    }).promise;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.88)
    );
    if (!blob) return null;

    const baseName = pdfFile.name.replace(/\.pdf$/i, "") || "capa";
    const file = new File([blob], `${baseName}-capa.jpg`, {
      type: "image/jpeg",
    });
    const previewUrl = canvas.toDataURL("image/jpeg", 0.88);
    return { file, previewUrl };
  } catch (err) {
    console.warn("Não foi possível extrair capa automática do PDF:", err);
    return null;
  }
}
