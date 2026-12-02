import { Binary, FileCode2, FileImage, FileJson, FileSpreadsheet, FileText, Globe, Presentation, Receipt, type LucideIcon } from "lucide-react";
import type { FileKind } from "@/lib/file-types";

const ICONS: Record<FileKind, LucideIcon> = {
  json: FileJson,
  xml: FileCode2,
  edi: Receipt,
  csv: FileSpreadsheet,
  excel: FileSpreadsheet,
  pdf: FileText,
  image: FileImage,
  svg: FileImage,
  html: Globe,
  word: FileText,
  powerpoint: Presentation,
  office: FileText,
  code: FileCode2,
  text: FileText,
  binary: Binary,
};

export default function KindIcon({ kind, size = 15 }: { kind: FileKind; size?: number }) {
  const Icon = ICONS[kind];
  return <Icon size={size} className={`kind-icon k-${kind}`} aria-hidden />;
}
