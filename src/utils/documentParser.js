// =====================================================================
// Document Parser & OCR Helper (Page-aware, Table-aware, Front-end Only)
// =====================================================================

const SCOUT_VERB_START_RX = /^(Dapat|Mampu|Memahami|Mengetahui|Pernah|Selalu|Mengikuti|Melaksanakan|Menjelaskan|Menyebutkan|Mengerti|Mengenal|Memiliki|Berani|Bersedia|Ikut|Membantu|Menjaga|Membuat|Menyampaikan|Menunjukkan|Mempraktikkan|Menggunakan|Melakukan|Menghafal|Mengamalkan|Berperan|Aktif|Rajin|Sanggup|Telah|Bisa|Menghargai|Menghormati|Menguasai|Menerapkan|Menghindari|Menjauhi)\b/;

export function normalizeOcrLine(line) {
  return String(line || '')
    .replace(/[|¦_~`^]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
}

export function isNoiseLine(line) {
  if (!line || line.length < 3) return true;
  const alphaCount = (line.match(/[a-zA-Z]/g) || []).length;
  if (alphaCount < 2) return true;

  const upper = line.toUpperCase().replace(/\s+/g, ' ').trim();
  const noisePatterns = [
    /^HALAMAN\b/,
    /^PAGE\b/,
    /^NO\.?\s*(URAIAN|BUTIR|MATERI|SYARAT|PARAF|TANGGAL|KET)/,
    /^(NO|NOMOR|URAIAN|MATERI|SYARAT|PENCAPAIAN|PARAF|TANGGAL|TGL|KETERANGAN|KET|TANDA TANGAN|PEMBINA|MABIGUS)(\s+(NO|URAIAN|MATERI|SYARAT|PARAF|TANGGAL|TGL|KET|PEMBINA))*\.?$/,
    /^(SYARAT[\s\-]*SYARAT KECAKAPAN UMUM|SYARAT KECAKAPAN UMUM|SYARAT KECAKAPAN KHUSUS|BUKU SKU|BUKU SKK)$/,
    /^(GERAKAN PRAMUKA|KWARTIR NASIONAL|KWARTIR DAERAH|KWARTIR CABANG|KWARTIR RANTING|GUGUS DEPAN|AMBALAN|SMA RIMBA MADYA|TINGKAT PENEGAK|GOLONGAN PENEGAK)/,
    /^(SKU\s+PENEGAK(\s+(BANTARA|LAKSANA))?|BANTARA|LAKSANA)\.?$/,
    /^(JL\.|JALAN\s+|KELURAHAN\b|KECAMATAN\b|KOTA BOGOR\b|JAWA BARAT\b|INDONESIA\b)/,
    /^(HTTP|WWW\.|COPYRIGHT|\(C\)|PENERBIT)/,
    /^\d+\s*\/\s*\d+$/,
    /^[\.\-\s]+$/,
    // Tanggal / paraf patterns
    /^\d{1,2}[\s\/\-\.]\d{1,2}[\s\/\-\.]\d{2,4}$/,
    /^(JANUARI|FEBRUARI|MARET|APRIL|MEI|JUNI|JULI|AGUSTUS|SEPTEMBER|OKTOBER|NOVEMBER|DESEMBER)\s+\d{4}$/,
  ];
  return noisePatterns.some(rx => rx.test(upper));
}

function isRightColumnAdminText(text) {
  const t = text.trim();
  if (!t) return true;
  if (/^[\.\-_\s]+$/.test(t)) return true;
  if (/^(paraf|tanggal|tgl|ket|nilai|lulus|belum|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})$/i.test(t)) return true;
  return false;
}

// ── Extract structured lines per page from PDF.js ───────────────────────────
export async function extractPdfPages(pdf) {
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.0 });
    const pageWidth = viewport.width || 595;
    const pageHeight = viewport.height || 842;
    const content = await page.getTextContent();

    // Group text items into visual rows by Y coordinate
    const rowBuckets = [];
    for (const item of content.items) {
      if (!item.str || !item.str.trim()) continue;
      const x = item.transform ? item.transform[4] : 0;
      const y = item.transform ? item.transform[5] : 0;

      // Ignore top header margin (top 5%) and bottom footer margin (bottom 5%)
      if (y > pageHeight * 0.95 || y < pageHeight * 0.05) continue;

      let bucket = rowBuckets.find(b => Math.abs(b.y - y) <= 4);
      if (!bucket) {
        bucket = { y, items: [] };
        rowBuckets.push(bucket);
      }
      bucket.items.push({ x, str: item.str });
    }

    // Sort top-to-bottom (PDF Y is bottom-up)
    rowBuckets.sort((a, b) => b.y - a.y);

    const pageLines = [];
    for (const bucket of rowBuckets) {
      bucket.items.sort((a, b) => a.x - b.x);

      // Separate table columns: left number col (<13% width), main content (13%-73%), right paraf/date (>73%)
      const leftItems = bucket.items.filter(it => it.x < pageWidth * 0.13);
      const midItems = bucket.items.filter(it => it.x >= pageWidth * 0.13 && it.x <= pageWidth * 0.73);
      const rightItems = bucket.items.filter(it => it.x > pageWidth * 0.73);

      const leftText = leftItems.map(it => it.str).join(' ').trim();
      const midText = midItems.map(it => it.str).join(' ').trim();
      const rightText = rightItems.map(it => it.str).join(' ').trim();

      let colNo = '';
      let lineText = '';

      if (/^\d{1,2}\.?$/.test(leftText) && midText) {
        colNo = leftText.replace('.', '');
        lineText = midText;
        if (rightText && !isRightColumnAdminText(rightText)) {
          lineText = `${lineText} ${rightText}`;
        }
      } else {
        const mergedParts = [leftText, midText];
        if (rightText && !isRightColumnAdminText(rightText)) {
          mergedParts.push(rightText);
        }
        lineText = mergedParts.filter(Boolean).join(' ').trim();
      }

      if (lineText) {
        pageLines.push({
          text: normalizeOcrLine(lineText),
          colNo,
          confidence: 100,
          needsReview: false,
        });
      }
    }

    pages.push({ page: i, lines: pageLines });
  }
  return pages;
}

// ── Image Pre-processing (upscale + grayscale + contrast boost) ─────────────
export async function preprocessImageForOcr(source) {
  let width = 0;
  let height = 0;
  let drawSrc = source;
  let objectUrl = null;

  try {
    if (source instanceof HTMLCanvasElement) {
      width = source.width;
      height = source.height;
    } else {
      const img = new window.Image();
      if (source instanceof Blob) {
        objectUrl = URL.createObjectURL(source);
        img.src = objectUrl;
      } else {
        img.src = source;
      }
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      width = img.naturalWidth || img.width;
      height = img.naturalHeight || img.height;
      drawSrc = img;
    }

    if (!width || !height) return source;

    const targetScale = width < 1400 ? Math.min(2.2, 2400 / width) : 1.0;
    const w = Math.round(width * targetScale);
    const h = Math.round(height * targetScale);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawSrc, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const contrast = 1.65;
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      let adj = (gray - 128) * contrast + 135;
      if (adj > 215) adj = 255;
      else if (adj < 40) adj = 0;
      else adj = Math.max(0, Math.min(255, adj));
      d[i] = d[i + 1] = d[i + 2] = adj;
      d[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

// ── Run Tesseract OCR returning page-separated structured lines ─────────────
export async function runOcrPages(sources, labelPrefix, onProgress) {
  const { createWorker } = await import('tesseract.js');
  onProgress('Memuat mesin OCR Bahasa Indonesia (Tesseract.js)...', 5);
  let worker;
  const logger = info => {
    if (info.status === 'recognizing text' && typeof info.progress === 'number') {
      onProgress(null, Math.round(info.progress * 100));
    }
  };
  try {
    worker = await createWorker('ind', 1, { logger });
  } catch {
    try {
      worker = await createWorker('ind+eng', 1, { logger });
    } catch {
      worker = await createWorker('eng', 1, { logger });
    }
  }

  try {
    await worker.setParameters({
      preserve_interword_spaces: '1',
    });
  } catch {
    // ignore if unsupported
  }

  const pages = [];
  let totalConfidence = 0;
  let countWithText = 0;
  const lowConfPages = [];

  try {
    for (let i = 0; i < sources.length; i++) {
      onProgress(
        `Meningkatkan kualitas & membaca OCR ${labelPrefix} ${i + 1} dari ${sources.length}...`,
        Math.round((i / sources.length) * 100)
      );
      const processed = await preprocessImageForOcr(sources[i]);
      const imgW = processed.width || 1000;
      const imgH = processed.height || 1400;
      const { data } = await worker.recognize(processed);

      const rawLines = Array.isArray(data?.lines) && data.lines.length > 0
        ? data.lines
        : (data?.text || '').split(/\r?\n/).map(t => ({ text: t, confidence: data?.confidence || 0, bbox: null }));

      const pageLines = [];
      for (const ln of rawLines) {
        const bbox = ln.bbox;
        if (bbox) {
          // Ignore top header (5%) & bottom footer (6%)
          if (bbox.y0 < imgH * 0.05 || bbox.y1 > imgH * 0.94) continue;
          // Ignore right-side Paraf / Tanggal column if line starts beyond 74% width
          if (bbox.x0 > imgW * 0.74 && isRightColumnAdminText(ln.text || '')) continue;
        }

        const cleaned = normalizeOcrLine(ln.text || '');
        if (!cleaned) continue;
        const conf = Math.round(ln.confidence ?? data?.confidence ?? 0);
        const suspectChars = /\?{2,}|[^\w\s.,;:()\-/'"&%+]/.test(cleaned);
        pageLines.push({
          text: cleaned,
          colNo: '',
          confidence: conf,
          needsReview: conf < 55 || suspectChars,
        });
      }

      if (pageLines.length > 0) {
        totalConfidence += data.confidence || 0;
        countWithText++;
        if ((data.confidence || 0) < 55) lowConfPages.push(i + 1);
      } else {
        lowConfPages.push(i + 1);
      }

      pages.push({ page: i + 1, lines: pageLines });
    }
  } finally {
    await worker.terminate();
  }

  const avgConfidence = countWithText > 0 ? Math.round(totalConfidence / countWithText) : 0;
  return { pages, avgConfidence, lowConfPages };
}

// ── Parse pages into grouped, deduplicated, ordered requirements ────────────
export function parseStructuredPages(pages) {
  const parsed = [];
  const seenKeys = new Set();
  let currentNumber = '';
  let currentTopic = '';
  let docHeading = '';
  let seq = 0;

  const topicHeaderRegex = /^(?:Nomor\s+)?(\d{1,2}|[IVX]{1,4}|[A-Z])[\.\)]\s+([A-Z][A-Z0-9\s\/,&()-]{1,48})$/;
  const numberedLineRegex = /^(?:Nomor\s+)?(\d{1,2})[\.\)]\s+(.+)$/i;
  const subBulletRegex = /^(?:[-•*–—]|o\s+|[a-z][\.\)])\s*(.+)$/i;

  const pushUnique = (item) => {
    const cleanText = item.text.replace(/^[-•*–—]\s*/, '').trim();
    if (!cleanText || cleanText.length < 4) return false;
    const dedupKey = `${item.number}|${cleanText}`
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    if (seenKeys.has(dedupKey)) return false;
    seenKeys.add(dedupKey);
    parsed.push({ ...item, text: cleanText });
    return true;
  };

  for (const pageObj of pages) {
    // Track last item index within THIS page only so pages never merge across page boundaries
    let lastItemIndexOnPage = -1;

    for (let i = 0; i < pageObj.lines.length; i++) {
      const lineObj = pageObj.lines[i];
      const line = normalizeOcrLine(lineObj.text);
      if (!line) continue;

      // Capture optional document title (e.g., "SKU PENEGAK BANTARA") without adding as checklist
      if (!docHeading && /^(SKU\s+PENEGAK(\s+(BANTARA|LAKSANA))?|SKK\s+.+|PRAMUKA\s+GARUDA)/i.test(line)) {
        docHeading = line.toUpperCase();
        continue;
      }

      if (isNoiseLine(line)) continue;

      // A. Explicit table column number + short uppercase/title topic
      if (lineObj.colNo && line.split(/\s+/).length <= 6 && !SCOUT_VERB_START_RX.test(line)) {
        currentNumber = lineObj.colNo;
        currentTopic = line.replace(/[:\-]+$/, '').trim();
        lastItemIndexOnPage = -1;
        continue;
      }

      // B. Topic header like "1. ISLAM" or "Nomor 1. ISLAM" or "A. KEAGAMAAN"
      const headerMatch = line.match(topicHeaderRegex);
      if (headerMatch) {
        const numPart = headerMatch[1].trim();
        const titlePart = headerMatch[2].trim();
        if (titlePart.split(/\s+/).length <= 6 && !SCOUT_VERB_START_RX.test(titlePart)) {
          currentNumber = numPart;
          currentTopic = titlePart;
          lastItemIndexOnPage = -1;
          continue;
        }
      }

      // C. Numbered line ("1. Dapat menjelaskan..." or "1. ISLAM - Dapat menjelaskan...")
      const numMatch = line.match(numberedLineRegex);
      if (numMatch) {
        const numPart = numMatch[1].trim();
        let rest = numMatch[2].trim();
        const inlineTopic = rest.match(/^([A-Z][A-Z0-9\s\/,&()]{2,35})\s*[:\-–]\s*(.+)$/);
        if (inlineTopic && !SCOUT_VERB_START_RX.test(inlineTopic[1])) {
          currentNumber = numPart;
          currentTopic = inlineTopic[1].trim();
          rest = inlineTopic[2].trim();
        } else if (rest.split(/\s+/).length <= 5 && !SCOUT_VERB_START_RX.test(rest) && i + 1 < pageObj.lines.length) {
          currentNumber = numPart;
          currentTopic = rest;
          lastItemIndexOnPage = -1;
          continue;
        } else {
          currentNumber = numPart;
          if (!currentTopic) currentTopic = `Materi ${numPart}`;
        }

        if (rest.length > 3) {
          seq++;
          const added = pushUnique({
            id: Date.now() + seq + Math.random(),
            number: currentNumber || String(seq),
            topic: currentTopic,
            text: rest,
            needsReview: Boolean(lineObj.needsReview),
            page: pageObj.page,
          });
          if (added) lastItemIndexOnPage = parsed.length - 1;
        }
        continue;
      }

      // D. Bullet / lettered subpoint ("- Dapat...", "• Mampu...", "a. Memahami...")
      const subMatch = line.match(subBulletRegex);
      if (subMatch) {
        const subText = subMatch[1].trim();
        if (subText.length > 3) {
          seq++;
          const added = pushUnique({
            id: Date.now() + seq + Math.random(),
            number: lineObj.colNo || currentNumber || String(seq),
            topic: currentTopic || 'Persyaratan',
            text: subText,
            needsReview: Boolean(lineObj.needsReview),
            page: pageObj.page,
          });
          if (added) lastItemIndexOnPage = parsed.length - 1;
        }
        continue;
      }

      // E. Plain line: new requirement if starts with Scout verb OR previous item already ended with sentence punctuation
      const prevOnPage = lastItemIndexOnPage >= 0 ? parsed[lastItemIndexOnPage] : null;
      const prevEnded = !prevOnPage || /[.!?]$/.test(prevOnPage.text);

      if (SCOUT_VERB_START_RX.test(line) || prevEnded) {
        seq++;
        const added = pushUnique({
          id: Date.now() + seq + Math.random(),
          number: lineObj.colNo || currentNumber || String(seq),
          topic: currentTopic || 'Persyaratan',
          text: line,
          needsReview: Boolean(lineObj.needsReview),
          page: pageObj.page,
        });
        if (added) lastItemIndexOnPage = parsed.length - 1;
      } else {
        // Merge wrapped line continuation within the same requirement (and same page)
        const mergedText = `${prevOnPage.text} ${line}`.replace(/\s+/g, ' ').trim();
        const oldKey = `${prevOnPage.number}|${prevOnPage.text}`.toLowerCase().replace(/[^a-z0-9]/g, '');
        seenKeys.delete(oldKey);
        prevOnPage.text = mergedText;
        if (lineObj.needsReview) prevOnPage.needsReview = true;
        const newKey = `${prevOnPage.number}|${mergedText}`.toLowerCase().replace(/[^a-z0-9]/g, '');
        seenKeys.add(newKey);
      }
    }
  }

  return {
    docHeading,
    items: parsed.slice(0, 150),
  };
}
