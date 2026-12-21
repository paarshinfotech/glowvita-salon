"use client";

import { useState, useEffect } from "react";
import { ImageIcon } from "lucide-react";

interface TemplateCanvasThumbnailProps {
  imageUrl?: string;
  jsonData?: any;
  alt?: string;
  preferCanvasPreview?: boolean;
}

function normalizeImageUrl(src: string): string {
  if (!src || src.startsWith("data:")) return src;

  if (src.startsWith("http")) {
    try {
      const u = new URL(src);
      if ((u.hostname === "localhost" || u.hostname === "127.0.0.1") && u.pathname.includes("/uploads/")) {
        return u.pathname;
      }
      if (u.pathname.includes("/uploads/")) {
        const uploadsIdx = u.pathname.indexOf("/uploads/");
        return u.pathname.slice(uploadsIdx);
      }
      return src;
    } catch {
      return src;
    }
  }

  return src.startsWith("/") ? src : `/${src}`;
}

async function urlToDataUrl(src: string): Promise<string> {
  if (!src || src.startsWith("data:")) return src;
  const normalized = normalizeImageUrl(src);
  const absUrl = normalized.startsWith("http")
    ? normalized
    : `${window.location.origin}${normalized}`;

  const tryFetch = async (url: string) => {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(url, { mode: "cors", signal: controller.signal });
      clearTimeout(tid);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (e) {
      clearTimeout(tid);
      throw e;
    }
  };

  try {
    return await tryFetch(absUrl);
  } catch {
    if (absUrl.includes("/uploads/")) {
      try {
        return await tryFetch(`/api/local-image?url=${encodeURIComponent(absUrl)}`);
      } catch {
        // fallback
      }
    }
    return absUrl;
  }
}

function resolvePreviewUrl(imageUrl?: string, jsonData?: any): string | null {
  if (imageUrl && imageUrl.trim() !== "") {
    return normalizeImageUrl(imageUrl.trim());
  }

  try {
    let parsed = jsonData;
    if (typeof jsonData === "string") {
      parsed = JSON.parse(jsonData);
    }
    const bgSrc: string | undefined = parsed?.backgroundImage?.src;
    if (bgSrc && bgSrc.trim() !== "") {
      return normalizeImageUrl(bgSrc.trim());
    }
  } catch {
    // ignore
  }

  return null;
}

export default function TemplateCanvasThumbnail({
  imageUrl,
  jsonData,
  alt = "Template preview",
  preferCanvasPreview = false,
}: TemplateCanvasThumbnailProps) {
  const src = resolvePreviewUrl(imageUrl, jsonData);
  const [imgError, setImgError] = useState(false);
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);
  const [renderedCanvasUrl, setRenderedCanvasUrl] = useState<string | null>(null);

  const parsedJson = (() => {
    if (!jsonData) return null;
    if (typeof jsonData === "string") {
      try { return JSON.parse(jsonData); } catch { return null; }
    }
    return jsonData;
  })();

  const hasCanvasContent = Boolean(
    parsedJson && (parsedJson.objects?.length > 0 || parsedJson.backgroundImage?.src)
  );

  // Render live Fabric StaticCanvas preview for customized templates (or when no static image exists)
  useEffect(() => {
    if (!hasCanvasContent) return;
    if (!preferCanvasPreview && src) return;

    let cancelled = false;
    (async () => {
      try {
        const m: any = await import("fabric");
        const fab = m.fabric || m.default || m;
        if (!fab || cancelled) return;

        const copy = JSON.parse(JSON.stringify(parsedJson));
        if (Array.isArray(copy.objects)) {
          copy.objects = await Promise.all(
            copy.objects.map(async (o: any) => {
              if (o.type === "image" && o.src) {
                o.src = await urlToDataUrl(o.src);
                delete o.crossOrigin;
              }
              return o;
            })
          );
        }

        let bgDataUrl: string | null = null;
        let bgW = 680;
        let bgH = 680;
        if (copy.backgroundImage?.src) {
          bgDataUrl = await urlToDataUrl(copy.backgroundImage.src);
          delete copy.backgroundImage;
        }

        const el = document.createElement("canvas");
        const staticCanvas = new fab.StaticCanvas(el, {
          width: bgW,
          height: bgH,
          backgroundColor: copy.background || "#ffffff",
        });

        await new Promise<void>((resolve) => {
          staticCanvas.loadFromJSON(copy, () => {
            if (bgDataUrl) {
              fab.Image.fromURL(bgDataUrl, (img: any) => {
                if (img && img.width && img.height) {
                  const ar = img.height / img.width;
                  const targetW = 680;
                  const targetH = Math.round(targetW * ar);
                  staticCanvas.setDimensions({ width: targetW, height: targetH });
                  const scale = Math.max(targetW / img.width, targetH / img.height);
                  staticCanvas.setBackgroundImage(
                    img,
                    () => {
                      staticCanvas.renderAll();
                      resolve();
                    },
                    { scaleX: scale, scaleY: scale, originX: "left", originY: "top" }
                  );
                } else {
                  staticCanvas.renderAll();
                  resolve();
                }
              });
            } else {
              staticCanvas.renderAll();
              resolve();
            }
          });
        });

        if (!cancelled) {
          const dataUrl = staticCanvas.toDataURL({ format: "jpeg", quality: 0.85 });
          setRenderedCanvasUrl(dataUrl);
        }
        staticCanvas.dispose();
      } catch (err) {
        console.warn("StaticCanvas thumbnail preview failed:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hasCanvasContent, preferCanvasPreview, src, jsonData]);

  const currentSrc = renderedCanvasUrl || fallbackSrc || src;

  if (!currentSrc || (imgError && !renderedCanvasUrl)) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 gap-2">
        <ImageIcon className="h-10 w-10 text-gray-400" />
        <span className="text-xs text-gray-400">No preview</span>
      </div>
    );
  }

  const handleError = () => {
    if (!fallbackSrc && src) {
      const isUploadPath = src.includes("/uploads/");
      if (isUploadPath) {
        try {
          const fullUrl = src.startsWith("http")
            ? src
            : `${window.location.origin}${src}`;
          const proxyUrl = `/api/local-image?url=${encodeURIComponent(fullUrl)}`;
          setFallbackSrc(proxyUrl);
        } catch {
          setImgError(true);
        }
      } else {
        setImgError(true);
      }
    } else {
      setImgError(true);
    }
  };

  return (
    <img
      src={currentSrc}
      alt={alt}
      className="w-full h-full object-contain bg-gray-100"
      onError={handleError}
    />
  );
}
