export type PaperType = "accelerator" | "incubator" | "both" | "neither";

export interface Paper {
  doi: string;
  title: string;
  authors: string[];
  year: number | null;
  journal: string;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  type: PaperType;
  relevance: string | null;
  abstract: string | null;
  note: string | null;
  citations: number | null;
  citationsPerYear: number | null;
  percentile: number | null;
  referencesCount: number | null;
  countries: number | null;
  institutions: number | null;
  openAccess: boolean | null;
  hasPdf: boolean;
  zoteroKey: string | null;
  zoteroPdfKey: string | null;
  openalexId: string | null;
}

export interface CowordNode {
  name: string;
  value: number;
  share: number;
  x: number;
  y: number;
}

export interface CowordLink {
  source: string;
  target: string;
  value: number;
}

export interface Coword {
  nodes: CowordNode[];
  links: CowordLink[];
}

export interface Extraction {
  doi: string;
  citation_key: string;
  title: string;
  year: number;
  journal: string;
  type: PaperType;
  themes: string[];
  method_family: string;
  sample_unit: string;
  methodology: string;
}

export interface YearCount {
  year: number;
  accelerator: number;
  incubator: number;
  both: number;
  neither: number;
}

export interface JournalCount {
  journal: string;
  total: number;
  accelerator: number;
  incubator: number;
  both: number;
  neither: number;
}

export interface Stats {
  total: number;
  withPdf: number;
  openAccess: number;
  byType: Record<PaperType, number>;
  byYear: YearCount[];
  byJournal: JournalCount[];
  yearRange: [number, number];
}

export interface SiteData {
  generated: string;
  stats: Stats;
  coword: Coword;
  references: Paper[];
  extractions: Extraction[];
}
