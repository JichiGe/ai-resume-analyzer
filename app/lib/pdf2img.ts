import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

let pdfjsLib: any = null;
let isLoading = false;
let loadPromise: Promise<any> | null = null;

/**
 * 动态加载 pdf.js 库，避免在服务器端渲染 (SSR) 时出错。
 * 这种懒加载模式可以确保库只在浏览器环境中被调用。
 */
async function loadPdfJs(): Promise<any> {
  // 如果库已加载，直接返回
  if (pdfjsLib) return pdfjsLib;
  // 如果正在加载，等待加载完成
  if (loadPromise) return loadPromise;

  isLoading = true;
  // 使用动态 import()，只在需要时才加载库
  loadPromise = import("pdfjs-dist").then((lib) => {
    // 确保 workerSrc 的版本与主库版本匹配
    lib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${lib.version}/build/pdf.worker.min.mjs`;
    pdfjsLib = lib;
    isLoading = false;
    return lib;
  });

  return loadPromise;
}

export interface PdfConversionResult {
  imageUrl: string;
  file: File | null;
  error?: string;
}

export async function convertPdfToImage(
  file: File
): Promise<PdfConversionResult> {
  try {
    // 确保只在浏览器环境中执行此函数
    if (typeof window === 'undefined') {
      return {
        imageUrl: "",
        file: null,
        error: "This function can only be run in a browser environment."
      };
    }

    const lib = await loadPdfJs();

    const arrayBuffer = await file.arrayBuffer();
    const pdf: PDFDocumentProxy = await lib.getDocument({ data: arrayBuffer }).promise;
    const page: PDFPageProxy = await pdf.getPage(1);

    const viewport = page.getViewport({ scale: 4 });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    if (context) {
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
    }

    await page.render({ canvas, canvasContext: context!, viewport }).promise;

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const originalName = file.name.replace(/\.pdf$/i, "");
            const imageFile = new File([blob], `${originalName}.png`, {
              type: "image/png",
            });
            resolve({
              imageUrl: URL.createObjectURL(blob),
              file: imageFile,
            });
          } else {
            resolve({
              imageUrl: "",
              file: null,
              error: "Failed to create image blob",
            });
          }
        },
        "image/png",
        1.0
      );
    });
  } catch (err: any) {
    console.error('PDF Conversion Error:', err);
    return {
      imageUrl: "",
      file: null,
      error: `Failed to convert PDF: ${err.message}`,
    };
  }
}
