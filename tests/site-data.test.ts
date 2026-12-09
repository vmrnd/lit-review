import { describe, expect, it } from "vite-plus/test";
import siteJson from "../src/data/site.json";
import type { PaperType, SiteData } from "../src/types.ts";

const site = siteJson as unknown as SiteData;
const TYPES: PaperType[] = ["accelerator", "incubator", "both", "neither"];

describe("site data", () => {
  it("covers the full FT50 bibliography", () => {
    expect(site.references.length).toBe(96);
    expect(site.stats.total).toBe(site.references.length);
  });

  it("has one row per DOI", () => {
    const dois = site.references.map((paper) => paper.doi.toLowerCase());
    expect(new Set(dois).size).toBe(dois.length);
    expect(dois.every((doi) => doi.length > 0)).toBe(true);
  });

  it("labels every paper with a known type", () => {
    for (const paper of site.references) {
      expect(TYPES).toContain(paper.type);
    }

    const total = TYPES.reduce((sum, type) => sum + site.stats.byType[type], 0);
    expect(total).toBe(site.references.length);
  });

  it("keeps bibliographic fields usable", () => {
    for (const paper of site.references) {
      expect(paper.title.length).toBeGreaterThan(0);
      expect(paper.journal.length).toBeGreaterThan(0);
      expect(paper.authors.length).toBeGreaterThan(0);
      expect(paper.year).toBeGreaterThanOrEqual(2015);
      expect(paper.year).toBeLessThanOrEqual(2026);
    }
  });

  it("ships a co-word graph for the corpus charts", () => {
    expect(site.coword.nodes.length).toBeGreaterThan(0);
    expect(site.coword.links.length).toBeGreaterThan(0);
    const names = new Set(site.coword.nodes.map((node) => node.name));
    for (const link of site.coword.links) {
      expect(names.has(link.source)).toBe(true);
      expect(names.has(link.target)).toBe(true);
    }
  });

  it("links every paper into Zotero", () => {
    for (const paper of site.references) {
      expect(paper.zoteroKey?.length).toBeGreaterThan(0);
    }
  });

  it("counts full texts consistently", () => {
    const withPdf = site.references.filter((paper) => paper.hasPdf).length;
    expect(site.stats.withPdf).toBe(withPdf);
  });

  it("includes the extracted-paper summaries", () => {
    expect(site.extractions.length).toBe(site.references.length);
    const keys = new Set(site.extractions.map((paper) => paper.citation_key));
    for (const key of [
      "krishnan2020interaction",
      "murillorojas2024hatching",
      "fuentes2026paradox",
      "kolympiris2017effects",
      "woolley2021influence",
    ]) {
      expect(keys.has(key)).toBe(true);
    }
    for (const paper of site.extractions) {
      expect(paper.themes.length).toBeGreaterThan(0);
      expect(paper.method_family.length).toBeGreaterThan(0);
      expect(paper.sample_unit.length).toBeGreaterThan(0);
      expect(paper.methodology.length).toBeGreaterThan(0);
    }
  });
});
