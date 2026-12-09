import "./style.css";
import siteJson from "./data/site.json";
import { interactiveSectionMarkup, mountInteractiveCharts } from "./interactive.ts";
import type { Paper, PaperType, SiteData } from "./types.ts";

// Vite types JSON strings as `string`; the cast restores the union types above.
const site = siteJson as unknown as SiteData;

const extractionByDoi = new Map(
  site.extractions.map((extraction) => [extraction.doi.toLowerCase(), extraction]),
);

const themeCounts = new Map<string, number>();
const methodCounts = new Map<string, number>();
const sampleCounts = new Map<string, number>();
for (const extraction of site.extractions) {
  for (const theme of new Set(extraction.themes)) {
    themeCounts.set(theme, (themeCounts.get(theme) ?? 0) + 1);
  }
  methodCounts.set(extraction.method_family, (methodCounts.get(extraction.method_family) ?? 0) + 1);
  sampleCounts.set(extraction.sample_unit, (sampleCounts.get(extraction.sample_unit) ?? 0) + 1);
}

const BASE = import.meta.env.BASE_URL;

function asset(path: string): string {
  return `${BASE}${path.replace(/^\/+/, "")}`;
}

const TYPES: PaperType[] = ["accelerator", "incubator", "both", "neither"];

const TYPE_LABEL: Record<PaperType, string> = {
  accelerator: "Accelerator",
  incubator: "Incubator",
  both: "Both",
  neither: "Neither",
};

type SortKey = "newest" | "oldest" | "cited" | "title";

const THEME_ORDER = ["Ecosystem", "Cognition", "Resources", "Design", "Selection"];
const METHOD_ORDER = ["Quantitative", "Qualitative", "Mixed methods", "Review"];
const SAMPLE_ORDER = [
  "Ventures",
  "Founders",
  "Programs",
  "Ecosystem / region",
  "Investors",
  "Literature",
];

const state: {
  query: string;
  type: PaperType | "all";
  journal: string;
  theme: string;
  method: string;
  sample: string;
  doiSet: Set<string> | null;
  sort: SortKey;
} = {
  query: "",
  type: "all",
  journal: "all",
  theme: "all",
  method: "all",
  sample: "all",
  doiSet: null,
  sort: "newest",
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function statItem(value: number, label: string): string {
  return `<div class="stat"><span class="stat-value">${value}</span><span class="stat-label">${label}</span></div>`;
}

function filterOptions(values: string[], counts: Map<string, number>, allLabel: string): string {
  const options = values
    .filter((value) => (counts.get(value) ?? 0) > 0)
    .map(
      (value) =>
        `<option value="${escapeHtml(value)}">${escapeHtml(value)} (${counts.get(value)})</option>`,
    )
    .join("");
  return `<option value="all">${allLabel}</option>${options}`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app not found");

app.innerHTML = `
  <header class="masthead">
    <div class="masthead-inner">
      <p class="kicker">Literature review <span aria-hidden="true">·</span> FT50 journals <span aria-hidden="true">·</span> ${site.stats.yearRange[0]}–${site.stats.yearRange[1]}</p>
      <h1>Accelerators <span class="amp">&amp;</span> Incubators</h1>
      <p class="standfirst">
        ${site.stats.total} papers on the organisations that support early-stage ventures — who they
        select, what they provide, and what founders take away.
      </p>
      <div class="stats">
        ${statItem(site.stats.total, "papers")}
        ${statItem(site.stats.byType.accelerator, "accelerator studies")}
        ${statItem(site.stats.byType.incubator, "incubator studies")}
        ${statItem(site.stats.byType.both, "studying both")}
        ${statItem(site.stats.withPdf, "full texts on file")}
      </div>
    </div>
  </header>

  <nav class="sitenav" aria-label="Sections">
    <div class="sitenav-inner">
      <a href="#overview">Overview</a>
      <a href="#charts">Charts</a>
      <a href="#papers">Papers</a>
      <a href="#downloads">Downloads</a>
      <span class="nav-spacer"></span>
      <span class="nav-meta">Updated ${site.generated}</span>
    </div>
  </nav>

  <main>
    <section id="overview" class="section">
      <div class="section-head">
        <p class="eyebrow">01 — Overview</p>
        <h2>The shape of the field</h2>
        <p class="section-intro">
          Two literatures share a subject but not a conversation. Accelerator research clusters in
          the strategic-management and entrepreneurship journals; incubator research concentrates in
          <em>Research Policy</em>. The charts below summarise the corpus as it stands.
        </p>
      </div>
    </section>

    ${interactiveSectionMarkup(site)}

    <section id="papers" class="section">
      <div class="section-head">
        <p class="eyebrow">03 — Corpus</p>
        <h2>Every paper in the set</h2>
        <p class="section-intro">
          Search by title, author, journal, theme, method or sample, filter by programme type,
          and open a row for the abstract and bibliometrics. Titles link to the DOI.
        </p>
      </div>

      <div class="controls">
        <label class="search">
          <span>Search</span>
          <input id="query" type="search" placeholder="Title, author, journal or DOI" autocomplete="off">
        </label>

        <div class="chips" id="type-filters" role="group" aria-label="Filter by programme type">
          <button type="button" class="chip is-active" data-type="all" aria-pressed="true">
            All <span class="chip-count">${site.stats.total}</span>
          </button>
          ${TYPES.map(
            (type) => `
            <button type="button" class="chip chip-${type}" data-type="${type}" aria-pressed="false">
              <span class="dot"></span>${TYPE_LABEL[type]} <span class="chip-count">${site.stats.byType[type]}</span>
            </button>`,
          ).join("")}
        </div>

        <label class="select">
          <span>Journal</span>
          <select id="journal">
            <option value="all">All journals</option>
            ${site.stats.byJournal
              .map(
                (entry) =>
                  `<option value="${escapeHtml(entry.journal)}">${escapeHtml(entry.journal)} (${entry.total})</option>`,
              )
              .join("")}
          </select>
        </label>

        <label class="select">
          <span>Theme</span>
          <select id="theme">${filterOptions(THEME_ORDER, themeCounts, "All themes")}</select>
        </label>

        <label class="select">
          <span>Method</span>
          <select id="method">${filterOptions(METHOD_ORDER, methodCounts, "All methods")}</select>
        </label>

        <label class="select">
          <span>Sample</span>
          <select id="sample">${filterOptions(SAMPLE_ORDER, sampleCounts, "All samples")}</select>
        </label>

        <label class="select">
          <span>Sort</span>
          <select id="sort">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="cited">Most cited</option>
            <option value="title">Title A–Z</option>
          </select>
        </label>

        <button type="button" class="reset" id="reset">Reset</button>
      </div>

      <p class="chart-filter" id="chart-filter" hidden></p>
      <p class="result-count" id="result-count" aria-live="polite"></p>

      <div class="table-wrap">
        <table class="papers">
          <thead>
            <tr>
              <th scope="col" class="col-year">Year</th>
              <th scope="col" class="col-title">Paper</th>
              <th scope="col" class="col-authors">Authors</th>
              <th scope="col" class="col-journal">Journal</th>
              <th scope="col" class="col-type">Type</th>
              <th scope="col" class="col-themes">Theme</th>
              <th scope="col" class="col-method">Method</th>
              <th scope="col" class="col-sample">Sample</th>
              <th scope="col" class="col-cites">Cited</th>
              <th scope="col" class="col-zotero">Zotero</th>
            </tr>
          </thead>
          <tbody id="paper-rows"></tbody>
        </table>
        <p class="empty" id="empty" hidden>No papers match those filters.</p>
      </div>
    </section>

    <section id="downloads" class="section">
      <div class="section-head">
        <p class="eyebrow">04 — Downloads</p>
        <h2>Take the data with you</h2>
        <p class="section-intro">
          The bibliography is the source of truth; everything else is generated from it.
        </p>
      </div>
      <ul class="downloads">
        <li>
          <a href="${asset("/downloads/references.ris")}">
            <span class="download-name">references.ris</span>
            <span class="download-desc">All ${site.stats.total} references. Import into Zotero with File → Import.</span>
          </a>
        </li>
        <li>
          <a href="${asset("/downloads/zotero-import.rdf")}">
            <span class="download-name">zotero-import.rdf</span>
            <span class="download-desc">References plus linked PDFs for the ${site.stats.withPdf} papers on file.</span>
          </a>
        </li>
        <li>
          <a href="${asset("/downloads/bibliometrics.csv")}">
            <span class="download-name">bibliometrics.csv</span>
            <span class="download-desc">Citations, percentiles, reference counts and institutional spread.</span>
          </a>
        </li>
        <li>
          <a href="${asset("/downloads/extractions.csv")}">
            <span class="download-name">extractions.csv</span>
            <span class="download-desc">Structured extraction for all ${site.extractions.length} papers: themes, method, sample and the coded content fields.</span>
          </a>
        </li>
        <li>
          <a href="${asset("/downloads/lit-review-matrix.xlsx")}">
            <span class="download-name">lit-review-matrix.xlsx</span>
            <span class="download-desc">The notes matrix, rebuilt from the Zotero notes (separate from the 96 extractions).</span>
          </a>
        </li>
        <li>
          <a href="${asset("/downloads/papers-without-pdf.xlsx")}">
            <span class="download-name">papers-without-pdf.xlsx</span>
            <span class="download-desc">Retrieval checklist for the references with no full text yet.</span>
          </a>
        </li>
      </ul>
    </section>
  </main>

  <footer class="sitefooter">
    <div class="sitefooter-inner">
      <p>
        Built from <code>references/references-accelerators-incubators-ft50-2015-2026.ris</code>.
        Bibliometrics from OpenAlex. Charts and this page are generated — edit the data, not the output.
      </p>
      <p class="footer-note">Updated ${site.generated}</p>
    </div>
  </footer>
`;

function requireElement<T extends Element>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`missing ${selector}`);
  return node;
}

const tableBody = requireElement<HTMLTableSectionElement>("#paper-rows");
const chartFilter = requireElement<HTMLParagraphElement>("#chart-filter");
const resultCount = requireElement<HTMLParagraphElement>("#result-count");
const emptyState = requireElement<HTMLParagraphElement>("#empty");
const queryInput = requireElement<HTMLInputElement>("#query");
const journalSelect = requireElement<HTMLSelectElement>("#journal");
const themeSelect = requireElement<HTMLSelectElement>("#theme");
const methodSelect = requireElement<HTMLSelectElement>("#method");
const sampleSelect = requireElement<HTMLSelectElement>("#sample");
const sortSelect = requireElement<HTMLSelectElement>("#sort");
const typeFilters = requireElement<HTMLDivElement>("#type-filters");
const resetButton = requireElement<HTMLButtonElement>("#reset");

function typeBadge(type: PaperType): HTMLElement {
  const badge = el("span", `badge badge-${type}`);
  badge.append(el("span", "dot"), el("span", "badge-label", TYPE_LABEL[type]));
  return badge;
}

function metaItem(label: string, value: string): HTMLElement {
  const item = el("div", "meta-item");
  item.append(el("dt", undefined, label), el("dd", undefined, value));
  return item;
}

function citationText(paper: Paper): string {
  if (paper.citations === null) return "—";
  if (paper.percentile === null) return String(paper.citations);
  return `${paper.citations} · ${paper.percentile}th percentile`;
}

function volumeText(paper: Paper): string {
  const parts: string[] = [];
  if (paper.volume) parts.push(`vol. ${paper.volume}`);
  if (paper.issue) parts.push(`no. ${paper.issue}`);
  if (paper.pages) parts.push(`pp. ${paper.pages}`);
  return parts.length > 0 ? parts.join(", ") : "Not in the record";
}

function titleLink(paper: Paper): HTMLElement {
  const link = el("a", "doi-link", `doi:${paper.doi}`);
  link.href = `https://doi.org/${paper.doi}`;
  link.target = "_blank";
  link.rel = "noreferrer";
  return link;
}

function zoteroHref(paper: Paper): string | null {
  if (paper.zoteroPdfKey) return `zotero://open-pdf/library/items/${paper.zoteroPdfKey}`;
  if (paper.zoteroKey) return `zotero://select/library/items/${paper.zoteroKey}`;
  return null;
}

function renderRow(paper: Paper): HTMLTableRowElement {
  const row = el("tr", "paper-row");
  row.dataset.doi = paper.doi;

  const year = el("td", "cell-year", paper.year === null ? "—" : String(paper.year));

  const titleCell = el("td", "cell-title");
  const toggle = el("button", "title-toggle");
  toggle.type = "button";
  toggle.dataset.doi = paper.doi;
  toggle.setAttribute("aria-expanded", "false");
  toggle.append(el("span", "title-text", paper.title));
  if (paper.hasPdf) toggle.append(el("span", "pdf-tag", "PDF"));
  titleCell.append(toggle);

  const authors = el("td", "cell-authors", paper.authors.join(", "));
  const journal = el("td", "cell-journal", paper.journal);

  const typeCell = el("td", "cell-type");
  typeCell.append(typeBadge(paper.type));

  const extraction = extractionByDoi.get(paper.doi.toLowerCase());
  const themes = el("td", "cell-themes", extraction ? extraction.themes.join(" · ") : "—");
  const method = el("td", "cell-method", extraction?.method_family ?? "—");
  const sample = el("td", "cell-sample", extraction?.sample_unit ?? "—");

  const cites = el("td", "cell-cites", paper.citations === null ? "—" : String(paper.citations));

  const zoteroCell = el("td", "cell-zotero");
  const zotero = zoteroHref(paper);
  if (zotero) {
    const link = el("a", "zotero-link", "Open");
    link.href = zotero;
    link.title = "Open in Zotero";
    zoteroCell.append(link);
  }

  row.append(
    year,
    titleCell,
    authors,
    journal,
    typeCell,
    themes,
    method,
    sample,
    cites,
    zoteroCell,
  );
  return row;
}

function renderDetail(paper: Paper): HTMLTableRowElement {
  const row = el("tr", "detail-row");
  row.dataset.doi = paper.doi;
  row.hidden = true;

  const cell = el("td");
  cell.colSpan = 10;

  const detail = el("div", "detail");

  if (paper.abstract) {
    detail.append(el("p", "abstract", paper.abstract));
  } else if (paper.note) {
    detail.append(
      el("p", "detail-label", "Bibliography note — paraphrased, not the publisher's abstract"),
    );
    detail.append(el("p", "abstract", paper.note));
  } else {
    detail.append(el("p", "detail-label", "No abstract on file."));
  }

  const extraction = extractionByDoi.get(paper.doi.toLowerCase());
  if (extraction?.methodology && extraction.methodology !== "Not reported.") {
    detail.append(el("p", "detail-label", "Methodology"));
    detail.append(el("p", "methodology", extraction.methodology));
  }

  const meta = el("dl", "meta-grid");
  meta.append(
    metaItem("Theme", extraction ? extraction.themes.join(" · ") : "—"),
    metaItem("Method", extraction?.method_family ?? "—"),
    metaItem("Sample", extraction?.sample_unit ?? "—"),
    metaItem("Published", volumeText(paper)),
    metaItem("Citations", citationText(paper)),
    metaItem("References", paper.referencesCount === null ? "—" : String(paper.referencesCount)),
    metaItem("Countries", paper.countries === null ? "—" : String(paper.countries)),
    metaItem("Institutions", paper.institutions === null ? "—" : String(paper.institutions)),
    metaItem("Open access", paper.openAccess === null ? "—" : paper.openAccess ? "Yes" : "No"),
    metaItem("Full text", paper.hasPdf ? "PDF in source/" : "Not retrieved"),
    metaItem("Relevance", paper.relevance ?? "—"),
  );

  const links = el("p", "detail-links");
  links.append(titleLink(paper));

  const zotero = zoteroHref(paper);
  if (zotero) {
    const link = el("a", "zotero-link", "Open in Zotero");
    link.href = zotero;
    links.append(document.createTextNode(" · "), link);
  }

  detail.append(meta, links);
  cell.append(detail);
  row.append(cell);
  return row;
}

function matches(paper: Paper): boolean {
  if (state.doiSet && !state.doiSet.has(paper.doi.toLowerCase())) return false;
  if (state.type !== "all" && paper.type !== state.type) return false;
  if (state.journal !== "all" && paper.journal !== state.journal) return false;

  const extraction = extractionByDoi.get(paper.doi.toLowerCase());
  if (state.theme !== "all" && !extraction?.themes.includes(state.theme)) return false;
  if (state.method !== "all" && extraction?.method_family !== state.method) return false;
  if (state.sample !== "all" && extraction?.sample_unit !== state.sample) return false;
  if (!state.query) return true;

  const haystack = [
    paper.title,
    paper.authors.join(" "),
    paper.journal,
    paper.doi,
    extraction?.themes.join(" ") ?? "",
    extraction?.method_family ?? "",
    extraction?.sample_unit ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(state.query);
}

function sortPapers(papers: Paper[]): Paper[] {
  const sorted = [...papers];
  switch (state.sort) {
    case "newest":
      sorted.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.title.localeCompare(b.title));
      break;
    case "oldest":
      sorted.sort((a, b) => (a.year ?? 0) - (b.year ?? 0) || a.title.localeCompare(b.title));
      break;
    case "cited":
      sorted.sort((a, b) => (b.citations ?? -1) - (a.citations ?? -1));
      break;
    case "title":
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
  }
  return sorted;
}

function renderTable(): void {
  const papers = sortPapers(site.references.filter(matches));
  const fragment = document.createDocumentFragment();

  for (const paper of papers) {
    fragment.append(renderRow(paper), renderDetail(paper));
  }

  tableBody.replaceChildren(fragment);
  resultCount.textContent = `${papers.length} of ${site.references.length} papers`;
  emptyState.hidden = papers.length > 0;
}

function setActiveChip(): void {
  for (const chip of typeFilters.querySelectorAll<HTMLButtonElement>(".chip")) {
    const active = chip.dataset.type === state.type;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", String(active));
  }
}

function clearChartFilter(): void {
  state.doiSet = null;
  chartFilter.hidden = true;
  chartFilter.replaceChildren();
}

function clearControls(): void {
  state.query = "";
  state.type = "all";
  state.journal = "all";
  state.theme = "all";
  state.method = "all";
  state.sample = "all";
  queryInput.value = "";
  journalSelect.value = "all";
  themeSelect.value = "all";
  methodSelect.value = "all";
  sampleSelect.value = "all";
  setActiveChip();
}

function showPapers(dois: string[]): void {
  const unique = [...new Set(dois.map((doi) => doi.toLowerCase()))];
  if (unique.length === 0) return;

  clearControls();
  clearChartFilter();
  state.doiSet = new Set(unique);
  chartFilter.hidden = false;
  chartFilter.replaceChildren();

  const clear = el("button", "chart-filter-clear", "Clear");
  clear.type = "button";
  clear.addEventListener("click", () => {
    clearChartFilter();
    renderTable();
  });
  chartFilter.append(
    document.createTextNode(`Showing ${unique.length} papers from the chart. `),
    clear,
  );

  renderTable();
  document.getElementById("papers")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function revealPaper(doi: string): void {
  let detail = tableBody.querySelector<HTMLTableRowElement>(
    `tr.detail-row[data-doi="${CSS.escape(doi)}"]`,
  );
  if (!detail) {
    clearControls();
    clearChartFilter();
    renderTable();
    detail = tableBody.querySelector<HTMLTableRowElement>(
      `tr.detail-row[data-doi="${CSS.escape(doi)}"]`,
    );
  }

  const toggle = tableBody.querySelector<HTMLButtonElement>(
    `.title-toggle[data-doi="${CSS.escape(doi)}"]`,
  );
  if (!detail || !toggle) return;

  detail.hidden = false;
  toggle.setAttribute("aria-expanded", "true");
  toggle.closest("tr")?.classList.add("is-open");
  history.replaceState(null, "", `#paper=${encodeURIComponent(doi)}`);
  toggle.scrollIntoView({ block: "center", behavior: "smooth" });
}

queryInput.addEventListener("input", () => {
  clearChartFilter();
  state.query = queryInput.value.trim().toLowerCase();
  renderTable();
});

typeFilters.addEventListener("click", (event) => {
  const chip = (event.target as HTMLElement).closest<HTMLButtonElement>(".chip");
  if (!chip) return;
  const type = chip.dataset.type;
  if (!type) return;
  clearChartFilter();
  state.type = type === "all" ? "all" : (type as PaperType);
  setActiveChip();
  renderTable();
});

journalSelect.addEventListener("change", () => {
  clearChartFilter();
  state.journal = journalSelect.value;
  renderTable();
});

themeSelect.addEventListener("change", () => {
  clearChartFilter();
  state.theme = themeSelect.value;
  renderTable();
});

methodSelect.addEventListener("change", () => {
  clearChartFilter();
  state.method = methodSelect.value;
  renderTable();
});

sampleSelect.addEventListener("change", () => {
  clearChartFilter();
  state.sample = sampleSelect.value;
  renderTable();
});

sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value as SortKey;
  renderTable();
});

resetButton.addEventListener("click", () => {
  clearControls();
  clearChartFilter();
  state.sort = "newest";
  sortSelect.value = "newest";
  renderTable();
});

tableBody.addEventListener("click", (event) => {
  const toggle = (event.target as HTMLElement).closest<HTMLButtonElement>(".title-toggle");
  if (!toggle) return;

  const doi = toggle.dataset.doi;
  if (!doi) return;

  const detail = tableBody.querySelector<HTMLTableRowElement>(
    `tr.detail-row[data-doi="${CSS.escape(doi)}"]`,
  );
  if (!detail) return;

  const opening = Boolean(detail.hidden);
  detail.hidden = !opening;
  toggle.setAttribute("aria-expanded", String(opening));
  toggle.closest("tr")?.classList.toggle("is-open", opening);

  if (opening) {
    history.replaceState(null, "", `#paper=${encodeURIComponent(doi)}`);
  } else if (location.hash.startsWith("#paper=")) {
    history.replaceState(null, "", location.pathname + location.search);
  }
});

function openFromHash(): void {
  const params = new URLSearchParams(location.hash.slice(1));
  const doi = params.get("paper");
  if (doi) revealPaper(doi);
}

renderTable();
openFromHash();
window.addEventListener("hashchange", openFromHash);
mountInteractiveCharts(site, { openPaper: revealPaper, showPapers });
