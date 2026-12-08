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

export interface Figure {
  slug: string;
  title: string;
  caption: string;
  svg: string;
}

export interface Extraction {
  doi: string;
  citation_key: string;
  title: string;
  year: number;
  journal: string;
  type: PaperType;
  theme: string;
  sub_themes: string[];
  method_family: string;
  method_subfamily: string | null;
  sample_unit: string;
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
  figures: Figure[];
  references: Paper[];
  extractions: Extraction[];
}
