/**
 * Sample files shown in the table on start. Text samples are inline; the PDF, PNG and binary samples
 * are generated in the browser; the XLSX and DOCX samples are static files in public/samples.
 */
import type { Bytes } from "./file-types";

const orderLines = Array.from({ length: 40 }, (_, i) => ({
  lineNo: i + 1,
  sku: `SKU-${String(100 + i * 7).padStart(4, "0")}`,
  description: `Item ${i + 1}`,
  qty: (i % 9) + 1,
  unit: "EA",
  price: Math.round((3.5 + i * 1.25) * 100) / 100,
}));

const invoiceLines = orderLines
  .slice(0, 25)
  .map(
    (l) =>
      `    <Line>\n      <No>${l.lineNo}</No>\n      <Item>${l.sku}</Item>\n      <Qty unit="${l.unit}">${l.qty}</Qty>\n      <Amount>${(l.qty * l.price).toFixed(2)}</Amount>\n    </Line>`,
  )
  .join("\n");

const TEXT_SAMPLES: { name: string; content: string }[] = [
  {
    name: "order.json",
    content: JSON.stringify(
      {
        orderId: "PO-2026-0042",
        orderDate: "2026-11-30",
        buyer: { gln: "5412345000013", name: "Buyer Co." },
        supplier: { gln: "5498765000016", name: "Supplier Ltd" },
        lines: orderLines,
      },
      null,
      2,
    ),
  },
  {
    name: "invoice.xml",
    content: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice>
  <ID>INV-1001</ID>
  <IssueDate>2026-11-30</IssueDate>
  <Supplier>
    <Name>Supplier Ltd</Name>
  </Supplier>
  <Lines>
${invoiceLines}
  </Lines>
  <Total currency="THB">54.00</Total>
</Invoice>`,
  },
  {
    name: "ORDERS.edi",
    content: [
      "UNA:+.? '",
      "UNB+UNOC:3+5412345000013:14+5498765000016:14+261130:1015+REF0001'",
      "UNH+1+ORDERS:D:96A:UN:EAN008'",
      "BGM+220+PO-2026-0042+9'",
      "DTM+137:20261130:102'",
      "FTX+AAI+++Buyer?'s note'",
      "NAD+BY+5412345000013::9'",
      "NAD+SU+5498765000016::9'",
      ...orderLines.flatMap((l) => [`LIN+${l.lineNo}++${l.sku}:SRS'`, `QTY+21:${l.qty}'`, `PRI+AAA:${l.price}'`]),
      "UNS+S'",
      `UNT+${8 + orderLines.length * 3}+1'`,
      "UNZ+1+REF0001'",
    ].join("\n"),
  },
  {
    name: "850.x12",
    content: [
      "ISA*00*          *00*          *ZZ*SENDER         *ZZ*RECEIVER       *261130*1015*U*00401*000000001*0*P*>~",
      "GS*PO*SENDER*RECEIVER*20261130*1015*1*X*004010~",
      "ST*850*0001~",
      "BEG*00*SA*PO-2026-0042**20261130~",
      ...orderLines.map((l) => `PO1*${l.lineNo}*${l.qty}*${l.unit}*${l.price.toFixed(2)}**VP*${l.sku}~`),
      `CTT*${orderLines.length}~`,
      `SE*${orderLines.length + 4}*0001~`,
      "GE*1*1~",
      "IEA*1*000000001~",
    ].join("\n"),
  },
  {
    name: "partners.csv",
    content: [
      "gln,name,country,channel,active",
      '5412345000013,"Buyer Co.",TH,AS2,true',
      '5498765000016,"Supplier Ltd",FR,SFTP,true',
      '5400000000001,"Old Partner, Inc.",DE,Email,false',
      ...Array.from(
        { length: 40 },
        (_, i) =>
          `${5400000001000 + i * 137},"Partner ${i + 1}",${["TH", "FR", "DE", "JP", "US"][i % 5]},${["AS2", "SFTP", "Email", "API"][i % 4]},${i % 6 !== 0}`,
      ),
    ].join("\n"),
  },
  {
    name: "invoice.html",
    content: `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: system-ui, sans-serif; margin: 32px; color: #1f2937; }
    h1 { margin: 0 0 4px; font-size: 22px; }
    table { border-collapse: collapse; width: 100%; margin-top: 16px; }
    th, td { border-bottom: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; }
    td.num, th.num { text-align: right; }
    .total { font-weight: 700; }
  </style>
</head>
<body>
  <h1>Invoice INV-1001</h1>
  <div>Supplier Ltd → Buyer Co. · 2026-11-30</div>
  <table>
    <tr><th>SKU</th><th>Description</th><th class="num">Qty</th><th class="num">Amount</th></tr>
${orderLines
  .slice(0, 8)
  .map((l) => `    <tr><td>${l.sku}</td><td>${l.description}</td><td class="num">${l.qty}</td><td class="num">${(l.qty * l.price).toFixed(2)}</td></tr>`)
  .join("\n")}
    <tr class="total"><td colspan="3">Total (THB)</td><td class="num">${orderLines
      .slice(0, 8)
      .reduce((s, l) => s + l.qty * l.price, 0)
      .toFixed(2)}</td></tr>
  </table>
</body>
</html>`,
  },
  {
    name: "flow.svg",
    content: `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="160" viewBox="0 0 560 160" font-family="system-ui, sans-serif" font-size="14">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#64748b"/>
    </marker>
  </defs>
  <rect x="10" y="50" width="140" height="60" rx="8" fill="#e0f2fe" stroke="#0284c7"/>
  <text x="80" y="85" text-anchor="middle">Supplier file</text>
  <rect x="210" y="50" width="140" height="60" rx="8" fill="#fef9c3" stroke="#ca8a04"/>
  <text x="280" y="85" text-anchor="middle">Validate &amp; map</text>
  <rect x="410" y="50" width="140" height="60" rx="8" fill="#dcfce7" stroke="#16a34a"/>
  <text x="480" y="85" text-anchor="middle">ERP</text>
  <line x1="150" y1="80" x2="208" y2="80" stroke="#64748b" stroke-width="2" marker-end="url(#arrow)"/>
  <line x1="350" y1="80" x2="408" y2="80" stroke="#64748b" stroke-width="2" marker-end="url(#arrow)"/>
</svg>`,
  },
  {
    name: "mapping.yaml",
    content: [
      "# Maps ORDERS (EDIFACT D96A) segments onto ERP purchase-order fields",
      "source: ORDERS:D:96A",
      "target: erp.purchase_order",
      "fields:",
      "  order_number: BGM.1004",
      "  order_date: DTM[137].2380",
      "  buyer_gln: NAD[BY].3039",
      "  supplier_gln: NAD[SU].3039",
      "lines:",
      "  repeat: LIN",
      "  sku: LIN.7140",
      "  quantity: QTY[21].6060",
      "  unit_price: PRI[AAA].5118",
    ].join("\n"),
  },
  {
    name: "notes.txt",
    content: [
      "// MARK: Overview",
      "Plain text sample.",
      "ไทย ภาษาไทย ทดสอบการแสดงผล",
      "日本語 / 中文",
      "",
      ...Array.from({ length: 30 }, (_, i) => `Note line ${i + 1}`),
      "",
      "// MARK: Appendix",
      ...Array.from({ length: 30 }, (_, i) => `Appendix line ${i + 1}`),
    ].join("\n"),
  },
];

const encode = (text: string): Bytes => new TextEncoder().encode(text) as Bytes;

/** A one-page PDF with a text table, built by hand (Helvetica, ASCII only). */
function makePdf(): Bytes {
  const esc = (s: string) => s.replace(/[\\()]/g, (m) => `\\${m}`);
  const rows = orderLines.slice(0, 20);
  const ops = [
    "BT /F1 22 Tf 56 770 Td (Invoice INV-1001) Tj ET",
    "BT /F1 11 Tf 56 748 Td (Supplier Ltd -> Buyer Co.   Issue date 2026-11-30   Currency THB) Tj ET",
    "0.8 G 56 730 m 556 730 l S",
    "BT /F1 10 Tf 56 712 Td (SKU) Tj 120 0 Td (Description) Tj 180 0 Td (Qty) Tj 80 0 Td (Amount) Tj ET",
    ...rows.map((l, i) => {
      const y = 692 - i * 20;
      return `BT /F1 10 Tf 56 ${y} Td (${esc(l.sku)}) Tj 120 0 Td (${esc(l.description)}) Tj 180 0 Td (${l.qty}) Tj 80 0 Td (${(l.qty * l.price).toFixed(2)}) Tj ET`;
    }),
    `BT /F1 12 Tf 56 ${672 - rows.length * 20} Td (Total: ${rows.reduce((s, l) => s + l.qty * l.price, 0).toFixed(2)} THB) Tj ET`,
  ];
  const content = ops.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return encode(pdf);
}

/** A "scanned delivery note" drawn on a canvas. */
async function makePng(): Promise<Bytes> {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 460;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#f5f1e8";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = "#1f2937";
  g.font = "bold 30px sans-serif";
  g.fillText("DELIVERY NOTE", 40, 64);
  g.font = "16px sans-serif";
  g.fillText("DN-2026-1130   ·   PO-2026-0042   ·   Supplier Ltd", 40, 96);
  g.strokeStyle = "#9ca3af";
  g.font = "15px monospace";
  orderLines.slice(0, 9).forEach((l, i) => {
    const y = 140 + i * 32;
    g.beginPath();
    g.moveTo(40, y + 10);
    g.lineTo(680, y + 10);
    g.stroke();
    g.fillText(`${l.sku}   ${l.description.padEnd(10)}   qty ${l.qty}`, 48, y);
  });
  g.save();
  g.translate(560, 330);
  g.rotate(-0.25);
  g.strokeStyle = "#dc2626";
  g.fillStyle = "#dc2626";
  g.lineWidth = 4;
  g.strokeRect(-90, -34, 180, 68);
  g.font = "bold 26px sans-serif";
  g.textAlign = "center";
  g.fillText("RECEIVED", 0, 10);
  g.restore();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Canvas export failed"))), "image/png"),
  );
  return new Uint8Array(await blob.arrayBuffer());
}

/** Office samples kept as static files in public/samples (the app has no library that writes them). */
const STATIC_SAMPLES = ["price-list.xlsx", "delivery-terms.docx"];

async function fetchSample(name: string): Promise<{ name: string; bytes: Bytes }> {
  const res = await fetch(`/samples/${name}`);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return { name, bytes: new Uint8Array(await res.arrayBuffer()) };
}

/** Bytes that are not text, for the hex viewer. */
function makeBinary(): Bytes {
  const bytes = new Uint8Array(2048);
  bytes.set([0x44, 0x53, 0x42, 0x46, 0x57, 0x01, 0x00, 0x00]); // "DSBFW" header
  let seed = 42;
  for (let i = 8; i < bytes.length; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    bytes[i] = seed >> 16;
  }
  return bytes;
}

/** Build every sample. Runs in the browser only (canvas, fetch). */
export async function buildSamples(): Promise<{ name: string; bytes: Bytes }[]> {
  const [png, ...office] = await Promise.all([makePng(), ...STATIC_SAMPLES.map(fetchSample)]);
  return [
    ...TEXT_SAMPLES.map((s) => ({ name: s.name, bytes: encode(s.content) })),
    ...office,
    { name: "invoice.pdf", bytes: makePdf() },
    { name: "delivery-note.png", bytes: png },
    { name: "firmware.bin", bytes: makeBinary() },
  ];
}
