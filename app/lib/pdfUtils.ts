
import type { PDFDocumentProxy } from "pdfjs-dist";

// We will reuse the same dynamic loading pattern to avoid SSR issues.
let pdfjsLib: any = null;
let loadPromise: Promise<any> | null = null;

async function loadPdfJs(): Promise<any> {
  if (pdfjsLib) return pdfjsLib;
  if (loadPromise) return loadPromise;

  loadPromise = import("pdfjs-dist").then((lib) => {
    lib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${lib.version}/build/pdf.worker.min.mjs`;
    pdfjsLib = lib;
    return lib;
  });

  return loadPromise;
}

/**
 * Extracts all text content from a given PDF file.
 * @param file The PDF file object.
 * @returns A promise that resolves to the full text content of the PDF.
 */
export async function extractTextFromPDF(file: File): Promise<string> {
  try {
    if (typeof window === 'undefined') {
      throw new Error("PDF text extraction can only be run in a browser environment.");
    }

    const lib = await loadPdfJs();
    const arrayBuffer = await file.arrayBuffer();
    const pdf: PDFDocumentProxy = await lib.getDocument({ data: arrayBuffer }).promise;

    let fullText = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(" ");
      fullText += pageText + "\n\n"; // Add space between pages
    }

    return fullText.trim();
  } catch (err: any) {
    console.error('PDF Text Extraction Error:', err);
    throw new Error(`Failed to extract text from PDF: ${err.message}`);
  }
}
