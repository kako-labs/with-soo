// 사진 저장. 지금은 내 컴퓨터 폴더(.data/uploads), 주소는 /api/uploads/<이름>.
//
// [인프라 연결 자리] Cloudflare R2(S3 호환)로 바꿀 때 saveImage / readImage 두 함수만 바꾸면 된다.
// (예: STORAGE_DRIVER=r2 일 때 R2에 올리고 공개 URL을 돌려주기)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// 사진 폴더는 실행 중에만 쓰므로 빌드 파일 추적에서 뺀다 (turbopackIgnore 주석)

const DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), ".data", "uploads");

export const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** 사진을 저장하고 화면에서 쓸 주소를 돌려준다 */
export async function saveImage(data: Buffer, type: string): Promise<string> {
  const ext = IMAGE_TYPES[type];
  if (!ext) throw new Error("Unsupported image type");
  const name = `${randomUUID()}.${ext}`;
  await mkdir(/*turbopackIgnore: true*/ DIR, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ DIR, name), data);
  return `/api/uploads/${name}`;
}

/** /api/uploads/<이름> 이 읽는다. 없으면 null */
export async function readImage(name: string): Promise<{ data: Buffer; type: string } | null> {
  const m = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(name);
  if (!m) return null;
  try {
    const data = await readFile(path.join(/*turbopackIgnore: true*/ DIR, name));
    const type = Object.keys(IMAGE_TYPES).find((t) => IMAGE_TYPES[t] === m[1])!;
    return { data, type };
  } catch {
    return null;
  }
}
