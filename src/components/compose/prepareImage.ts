// 올리기 전에 사진을 줄인다 — 긴 변 1280px 이하 JPEG(품질 0.78).
import { fetchWithSession } from "@/lib/session-guard";

export async function prepareImage(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(Error("Photo could not be opened"));
      img.src = url;
    });
    const ratio = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Canvas is not available");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(Error("Photo could not be prepared"))), "image/jpeg", 0.78),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 줄인 사진을 서버에 올리고 주소를 받는다 */
export async function uploadImage(blob: Blob): Promise<string> {
  const form = new FormData();
  form.append("file", blob, "moment.jpg");
  const res = await fetchWithSession("/api/uploads", { method: "POST", body: form });
  const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !body.url) throw Error(body.error || "Upload failed");
  return body.url;
}
