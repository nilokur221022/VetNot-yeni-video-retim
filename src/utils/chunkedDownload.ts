export async function downloadMp4WithChunking(
  url: string,
  fileName: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  const sep = url.includes('?') ? '&' : '?';
  const metaResp = await fetch(`${url}${sep}meta=1`, { credentials: 'include' });

  let totalBytes = 0;
  if (metaResp.ok) {
    const metaCt = metaResp.headers.get('content-type') || '';
    if (metaCt.includes('application/json')) {
      const meta = (await metaResp.json()) as { sizeBytes?: number };
      if (typeof meta?.sizeBytes === 'number' && meta.sizeBytes > 0) {
        totalBytes = meta.sizeBytes;
      }
    }
  }

  const CHUNK_SIZE = 8 * 1024 * 1024; // 8 MB per request — safely below Cloud Run 32 MB proxy limit

  if (totalBytes <= 0 || totalBytes <= CHUNK_SIZE) {
    onProgress?.(10);
    const resp = await fetch(url, { credentials: 'include' });
    if (!resp.ok) {
      throw new Error(`MP4 indirilemedi (HTTP ${resp.status}).`);
    }
    const ct = resp.headers.get('content-type') || '';
    if (ct.includes('text/html')) {
      throw new Error('Sunucu video yerine HTML yanıtı döndürdü.');
    }
    const blob = await resp.blob();
    if (blob.size < 100_000) {
      throw new Error(`İndirilen dosya bozuk veya eksik (${blob.size} bayt).`);
    }
    onProgress?.(100);
    triggerBlobSave(blob, fileName);
    return;
  }

  const chunks: BlobPart[] = [];
  let offset = 0;

  while (offset < totalBytes) {
    const end = Math.min(totalBytes - 1, offset + CHUNK_SIZE - 1);
    const chunkUrl = `${url}${sep}start=${offset}&end=${end}`;
    const resp = await fetch(chunkUrl, { credentials: 'include' });
    if (!resp.ok) {
      throw new Error(`MP4 parçası indirilemedi (HTTP ${resp.status}).`);
    }
    const ct = resp.headers.get('content-type') || '';
    if (ct.includes('text/html')) {
      throw new Error('Sunucu video parçası yerine HTML yanıtı döndürdü.');
    }
    const buf = await resp.arrayBuffer();
    if (buf.byteLength === 0) {
      throw new Error('Sunucudan boş video parçası döndü.');
    }
    chunks.push(buf);
    offset += buf.byteLength;
    onProgress?.(Math.min(99, Math.round((offset / totalBytes) * 100)));
  }

  const fullBlob = new Blob(chunks, { type: 'video/mp4' });
  if (fullBlob.size !== totalBytes || fullBlob.size < 100_000) {
    throw new Error(
      `İndirilen dosya boyutu uyuşmuyor (${fullBlob.size} / ${totalBytes} bayt).`
    );
  }

  onProgress?.(100);
  triggerBlobSave(fullBlob, fileName);
}

function triggerBlobSave(blob: Blob, fileName: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
}
