// 시안의 Blob 다운로드 방식 (a.click 후 1초 뒤 URL 해제). Circle·Studio 공용.
export function downloadText(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
