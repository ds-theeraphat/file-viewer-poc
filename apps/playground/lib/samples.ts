/** Built-in test files. Real customer files should be dropped in from disk, never committed. */
export type Sample = { name: string; mimeType: string; content: () => string };

export const SAMPLES: Sample[] = [
  {
    name: "order.json",
    mimeType: "application/json",
    content: () =>
      JSON.stringify({
        orderId: "PO-2026-0042",
        buyer: { gln: "5412345000013", name: "Buyer Co." },
        lines: [
          { sku: "A-100", qty: 12, price: 4.5 },
          { sku: "B-220", qty: 3, price: 19.9 },
        ],
      }),
  },
  {
    name: "invoice.xml",
    mimeType: "application/xml",
    content: () =>
      '<?xml version="1.0" encoding="UTF-8"?><Invoice><ID>INV-1001</ID><IssueDate>2026-11-30</IssueDate><Supplier><Name>Supplier Ltd</Name></Supplier><Lines><Line><Item>A-100</Item><Qty>12</Qty><Amount>54.00</Amount></Line></Lines><Total currency="THB">54.00</Total></Invoice>',
  },
  {
    name: "ORDERS.edi",
    mimeType: "application/edifact",
    content: () =>
      "UNA:+.? 'UNB+UNOC:3+5412345000013:14+5498765000016:14+261130:1015+REF0001'UNH+1+ORDERS:D:96A:UN:EAN008'BGM+220+PO-2026-0042+9'DTM+137:20261130:102'FTX+AAI+++Buyer?'s note'NAD+BY+5412345000013::9'LIN+1++4000862141404:SRS'QTY+21:12'UNS+S'UNT+9+1'UNZ+1+REF0001'",
  },
  {
    name: "850.x12",
    mimeType: "application/edi-x12",
    content: () =>
      "ISA*00*          *00*          *ZZ*SENDER         *ZZ*RECEIVER       *261130*1015*U*00401*000000001*0*P*>~GS*PO*SENDER*RECEIVER*20261130*1015*1*X*004010~ST*850*0001~BEG*00*SA*PO-2026-0042**20261130~PO1*1*12*EA*4.50**VP*A-100~CTT*1~SE*5*0001~GE*1*1~IEA*1*000000001~",
  },
  {
    name: "partners.csv",
    mimeType: "text/csv",
    content: () =>
      [
        "gln,name,country,channel,active",
        '5412345000013,"Buyer Co.",TH,AS2,true',
        '5498765000016,"Supplier Ltd",FR,SFTP,true',
        '5400000000001,"Old Partner, Inc.",DE,Email,false',
      ].join("\n"),
  },
  {
    name: "large-100k.csv",
    mimeType: "text/csv",
    content: () => {
      const lines = ["id,sku,qty,price,date,note"];
      for (let i = 1; i <= 100_000; i++) {
        lines.push(`${i},SKU-${i % 997},${i % 50},${((i * 7) % 1000) / 10},2026-11-${String((i % 28) + 1).padStart(2, "0")},row ${i}`);
      }
      return lines.join("\n");
    },
  },
  { name: "notes.txt", mimeType: "text/plain", content: () => "Plain text sample.\nไทย ภาษาไทย ทดสอบการแสดงผล\n日本語 / 中文" },
  { name: "scan.pdf", mimeType: "application/pdf", content: () => "%PDF-1.4 (placeholder)" },
  { name: "unknown.bin", mimeType: "application/octet-stream", content: () => "\u0000\u0001\u0002" },
];
