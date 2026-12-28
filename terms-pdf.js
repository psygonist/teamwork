const termsPdfButton = document.querySelector('[data-terms-pdf]');

if (termsPdfButton) {
  termsPdfButton.addEventListener('click', () => {
    try {
      const pdf = createTermsPdf();
      const pdfUrl = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
      const downloadLink = document.createElement('a');
      downloadLink.href = pdfUrl;
      downloadLink.download = 'algemene-voorwaarden-teamwork.pdf';
      downloadLink.hidden = true;
      document.body.append(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 1000);
    } catch (error) {
      console.error('De PDF met algemene voorwaarden kon niet worden gemaakt.', error);
      window.alert('De PDF kon niet worden gemaakt. Probeer het opnieuw.');
    }
  });
}

function createTermsPdf() {
  const blocks = Array.from(document.querySelectorAll(
    'main h1, .terms-hero > p:not(.eyebrow), .terms-card h2, .terms-card p, .terms-closing',
  )).map((element) => ({
    tag: element.tagName.toLowerCase(),
    text: element.textContent.replace(/\s+/g, ' ').trim(),
  })).filter(({ text }) => text);

  if (!blocks.some(({ tag }) => tag === 'h1')) {
    throw new Error('De inhoud van de voorwaardenpagina is niet gevonden.');
  }

  const pages = [];
  let page;
  let y;
  const left = 54;
  const right = 541;
  const bottom = 58;
  const maxWidth = right - left;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  function startPage() {
    page = { commands: [] };
    pages.push(page);
    page.commands.push('q 0.208 0.357 0.298 RG 2 w 54 808 m 541 808 l S Q');
    drawText(page, 'Teamwork Suus KvK nr. 80035531', left, 789, 8, 'F2', [0.29, 0.38, 0.32]);
    y = 758;
  }

  function measureText(text, fontSize, bold) {
    if (!context) return Array.from(text).length * fontSize * 0.52;
    context.font = `${bold ? '700' : '400'} ${fontSize * 96 / 72}px Arial`;
    return context.measureText(text).width * 72 / 96;
  }

  function splitLongWord(word, fontSize, bold) {
    const pieces = [];
    let piece = '';
    for (const character of Array.from(word)) {
      if (piece && measureText(piece + character, fontSize, bold) > maxWidth) {
        pieces.push(piece);
        piece = character;
      } else {
        piece += character;
      }
    }
    if (piece) pieces.push(piece);
    return pieces;
  }

  function wrapText(text, fontSize, bold) {
    const lines = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (measureText(candidate, fontSize, bold) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      const pieces = splitLongWord(word, fontSize, bold);
      line = pieces.pop() || '';
      lines.push(...pieces);
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawText(targetPage, text, x, baseline, fontSize, font, color) {
    const rgb = color.map((value) => value.toFixed(3)).join(' ');
    targetPage.commands.push(
      `q ${rgb} rg BT /${font} ${fontSize} Tf 1 0 0 1 ${x} ${baseline} Tm ${toPdfHex(text)} Tj ET Q`,
    );
  }

  startPage();
  for (const block of blocks) {
    if (block.tag === 'h1') {
      drawText(page, block.text, left, y, 25, 'F2', [0.15, 0.26, 0.22]);
      y -= 39;
      continue;
    }

    if (block.tag === 'h2') {
      const fontSize = 13;
      const lineHeight = 17;
      const lines = wrapText(block.text, fontSize, true);
      if (y - (lines.length * lineHeight + 35) < bottom) startPage();
      y -= 8;
      for (const line of lines) {
        drawText(page, line, left, y, fontSize, 'F2', [0.21, 0.36, 0.30]);
        y -= lineHeight;
      }
      y -= 7;
      continue;
    }

    const fontSize = 10.5;
    const lineHeight = 15;
    const lines = wrapText(block.text, fontSize, false);
    if (y - lineHeight < bottom) startPage();
    y -= 2;
    for (const line of lines) {
      if (y - lineHeight < bottom) startPage();
      drawText(page, line, left, y, fontSize, 'F1', [0.18, 0.21, 0.19]);
      y -= lineHeight;
    }
    y -= 7;
  }

  pages.forEach((currentPage, index) => {
    currentPage.commands.push('q 0.78 0.81 0.78 RG 0.6 w 54 45 m 541 45 l S Q');
    drawText(currentPage, `Pagina ${index + 1} van ${pages.length}`, left, 28, 8, 'F1', [0.39, 0.43, 0.40]);
  });

  return serializePdf(pages.map(({ commands }) => commands.join('\n')));
}

function toPdfHex(text) {
  const cp1252 = {
    0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85,
    0x2020: 0x86, 0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a,
    0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91, 0x2019: 0x92,
    0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
    0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c,
    0x017e: 0x9e, 0x0178: 0x9f,
  };
  const bytes = Array.from(text, (character) => {
    const codePoint = character.codePointAt(0);
    if (codePoint <= 0xff && (codePoint < 0x80 || codePoint > 0x9f)) return codePoint;
    return cp1252[codePoint] || 0x3f;
  });
  return `<${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase()}>`;
}

function serializePdf(pageStreams) {
  const objects = Array(5 + pageStreams.length * 2).fill('');
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  const pageIds = pageStreams.map((_, index) => 5 + index * 2);
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';

  pageStreams.forEach((stream, index) => {
    const pageId = pageIds[index];
    const streamId = pageId + 1;
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamId} 0 R >>`;
    objects[streamId] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdf;
}