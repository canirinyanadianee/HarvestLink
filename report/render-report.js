'use strict';

const fs = require('node:fs');
const path = require('node:path');
const PDFDocument = require('pdfkit');

const sourcePath = path.join(__dirname, 'report.md');
const outputPath = path.join(__dirname, '26RP01810_CAT1.pdf');
const markdown = fs.readFileSync(sourcePath, 'utf8');
const outputStream = fs.createWriteStream(outputPath);
const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 54, bottom: 54, left: 52, right: 52 },
  info: {
    Title: 'HarvestLink DevOps Project Report',
    Author: 'CANIRINYANA Diane',
    Subject: 'DevOps implementation and validation',
  },
});

doc.pipe(outputStream);

function headerAndFooter() {
  const pageNumber = doc.bufferedPageRange().count;
  const cursorY = doc.y;
  doc.save();
  doc.font('Helvetica').fontSize(8).fillColor('#52606d');
  doc.text('HARVESTLINK  /  DEVOPS PROJECT REPORT', 52, 24, {
    width: 491,
    align: 'left',
    lineBreak: false,
  });
  const bottomMargin = doc.page.margins.bottom;
  doc.page.margins.bottom = 12;
  doc.text(`Page ${pageNumber}`, 52, 813, {
    width: 491,
    align: 'right',
    lineBreak: false,
  });
  doc.page.margins.bottom = bottomMargin;
  doc.restore();
  doc.y = cursorY;
}

doc.on('pageAdded', headerAndFooter);
headerAndFooter();

const contentWidth = 491;
const bottomY = 786;

function cleanInline(text) {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '?');
}

function ensureSpace(height) {
  if (doc.y + height > bottomY) doc.addPage();
}

function addParagraph(text, options = {}) {
  const value = cleanInline(text);
  if (!value) return;
  doc.font(options.font || 'Helvetica')
    .fontSize(options.size || 9.5)
    .fillColor(options.color || '#17212b');
  const indent = options.indent || 0;
  const width = contentWidth - indent;
  const height = doc.heightOfString(value, { width, lineGap: 2 });
  ensureSpace(height + 6);
  doc.text(value, 52 + indent, doc.y, {
    width,
    lineGap: 2,
    align: 'left',
  });
  doc.moveDown(0.35);
}

function addHeading(text, level) {
  const style = {
    1: { size: 19, color: '#124559', before: 12, after: 8 },
    2: { size: 14, color: '#124559', before: 11, after: 5 },
    3: { size: 10.5, color: '#315b6d', before: 7, after: 3 },
  }[level];
  doc.moveDown(style.before / 10);
  doc.font('Helvetica-Bold').fontSize(style.size).fillColor(style.color);
  const clean = cleanInline(text);
  const height = doc.heightOfString(clean, { width: contentWidth });
  ensureSpace(height + style.after + 4);
  doc.text(clean, 52, doc.y, { width: contentWidth });
  doc.moveDown(style.after / 10);
}

function wrapCode(line, maxChars = 102) {
  if (line.length === 0) return [' '];
  const result = [];
  for (let offset = 0; offset < line.length; offset += maxChars) {
    result.push(line.slice(offset, offset + maxChars));
  }
  return result;
}

function addCodeBlock(lines) {
  const rendered = lines.flatMap((line) => wrapCode(line));
  let offset = 0;
  while (offset < rendered.length) {
    const availableLines = Math.max(1, Math.floor((bottomY - doc.y - 12) / 10));
    const pageLines = rendered.slice(offset, offset + availableLines);
    const blockHeight = pageLines.length * 10 + 10;
    ensureSpace(blockHeight);
    const startY = doc.y;
    doc.save();
    doc.roundedRect(52, startY, contentWidth, blockHeight, 3).fill('#f2f5f7');
    doc.font('Courier').fontSize(7.4).fillColor('#17212b');
    pageLines.forEach((line, index) => {
      doc.text(line, 58, startY + 5 + index * 10, {
        width: contentWidth - 12,
        lineBreak: false,
      });
    });
    doc.restore();
    doc.y = startY + blockHeight + 5;
    offset += pageLines.length;
    if (offset < rendered.length) doc.addPage();
  }
}

function addImage(caption, source) {
  const imagePath = path.resolve(__dirname, source);
  if (!fs.existsSync(imagePath)) {
    throw new Error(`Report image not found: ${imagePath}`);
  }

  const image = doc.openImage(imagePath);
  const scale = Math.min(contentWidth / image.width, 460 / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const cleanCaption = cleanInline(caption);

  doc.font('Helvetica').fontSize(8).fillColor('#52606d');
  const captionHeight = doc.heightOfString(cleanCaption, {
    width: contentWidth,
    lineGap: 1,
  });
  ensureSpace(height + captionHeight + 14);

  const imageY = doc.y;
  doc.image(imagePath, 52 + (contentWidth - width) / 2, imageY, {
    width,
    height,
  });
  doc.y = imageY + height + 5;
  doc.text(cleanCaption, 52, doc.y, {
    width: contentWidth,
    align: 'center',
    lineGap: 1,
  });
  doc.moveDown(0.35);
}

function parseTableRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|')
    .map((cell) => cleanInline(cell.trim()));
}

const lines = markdown.replace(/\r/g, '').split('\n');
let paragraph = [];
let inCode = false;
let codeLines = [];
let inTable = false;
let tableLines = [];

function flushParagraph() {
  if (paragraph.length) addParagraph(paragraph.join(' '));
  paragraph = [];
}

function flushTable() {
  if (!tableLines.length) return;
  const rows = tableLines
    .filter((line) => !/^\|?\s*:?-{3,}/.test(line.trim()))
    .map(parseTableRow);
  rows.forEach((cells, index) => {
    if (index > 0) {
      doc.moveDown(0.15);
      doc.moveTo(52, doc.y).lineTo(543, doc.y).strokeColor('#d8e0e5').stroke();
    }
    addParagraph(cells.join('  |  '), { size: 8.5 });
  });
  tableLines = [];
  inTable = false;
}

for (const line of lines) {
  if (line.trim().startsWith('```')) {
    flushParagraph();
    flushTable();
    if (inCode) {
      addCodeBlock(codeLines);
      codeLines = [];
      inCode = false;
    } else {
      inCode = true;
    }
    continue;
  }

  if (inCode) {
    codeLines.push(line);
    continue;
  }

  if (line.trim().startsWith('|')) {
    flushParagraph();
    if (!inTable) inTable = true;
    tableLines.push(line);
    continue;
  }
  if (inTable) flushTable();

  if (!line.trim()) {
    flushParagraph();
    continue;
  }

  const heading = line.match(/^(#{1,3})\s+(.+)$/);
  if (heading) {
    flushParagraph();
    addHeading(heading[2], heading[1].length);
    continue;
  }

  if (/^---+$/.test(line.trim())) {
    flushParagraph();
    doc.moveDown(0.4);
    doc.moveTo(52, doc.y).lineTo(543, doc.y).strokeColor('#aab7c0').stroke();
    doc.moveDown(0.4);
    continue;
  }

  const image = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
  if (image) {
    flushParagraph();
    flushTable();
    addImage(image[1], image[2]);
    continue;
  }

  if (line.startsWith('> ')) {
    flushParagraph();
    addParagraph(line.slice(2), { indent: 12, color: '#7a4b00', size: 9 });
    continue;
  }

  if (/^\s*[-*]\s+/.test(line)) {
    flushParagraph();
    addParagraph(`- ${line.replace(/^\s*[-*]\s+/, '')}`, { indent: 10 });
    continue;
  }

  const numbered = line.match(/^\s*(\d+)\.\s+(.+)$/);
  if (numbered) {
    flushParagraph();
    addParagraph(`${numbered[1]}. ${numbered[2]}`, { indent: 10 });
    continue;
  }

  paragraph.push(line.trim());
}

flushParagraph();
flushTable();
if (inCode) addCodeBlock(codeLines);
doc.end();

outputStream.on('finish', () => {
  const stats = fs.statSync(outputPath);
  if (stats.size === 0) throw new Error('Generated PDF is empty');
  console.log(`Created ${outputPath} (${stats.size} bytes)`);
});
