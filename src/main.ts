import "./style.css";
import siteJson from "./data/site.json";
import { interactiveSectionMarkup, mountInteractiveCharts } from "./interactive.ts";
import type { Figure, Paper, PaperType, SiteData } from "./types.ts";

// Vite types JSON strings as `string`; the cast restores the union types above.
const site = siteJson as unknown as SiteData;

const corpusFigures = site.figures.filter((figure) => figure.slug < "04");
const extractionFigures = site.figures.filter((figure) => figure.slug >= "04");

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

const state: {
  query: string;
  type: PaperType | "all";
  journal: string;
  sort: SortKey;
} = {
  query: "",
  type: "all",
  journal: "all",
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

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function figureMarkup(figure: Figure, index: number): string {
  const number = String(index + 1).padStart(2, "0");
  return `
    <figure class="figure-card">
      <div class="figure-head">
        <span class="figure-number">Fig. ${number}</span>
        <h3>${escapeHtml(figure.title)}</h3>
      </div>
      <div class="figure-image">
        <img src="${asset(figure.svg)}" loading="lazy" alt="${escapeHtml(figure.title)}">
      </div>
      <figcaption>${escapeHtml(figure.caption)}</figcaption>
    </figure>`;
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
      <a href="#interactive">Interactive</a>
      <a href="#extractions">Themes</a>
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
          <em>Research Policy</em>. The figures below summarise the corpus as it stands.
        </p>
      </div>
      <div class="figures">
        ${corpusFigures.map(figureMarkup).join("")}
      </div>
    </section>

    ${interactiveSectionMarkup(site.extractions)}

    <section id="extractions" class="section">
      <div class="section-head">
        <p class="eyebrow">03 — Extracted set</p>
        <h2>What the extracted papers study</h2>
        <p class="section-intro">
          Themes, methods, samples and programme type for the 34 papers that have structured
          extraction JSONs. Each paper carries one main theme.
        </p>
      </div>
      <div class="figures">
        ${extractionFigures.map(figureMarkup).join("")}
      </div>
    </section>

    <section id="papers" class="section">
      <div class="section-head">
        <p class="eyebrow">04 — Corpus</p>
        <h2>Every paper in the set</h2>
        <p class="section-intro">
          Search by title, author or journal, filter by programme type, and open a row for the
          abstract and bibliometrics. Titles link to the DOI.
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
        <p class="eyebrow">05 — Downloads</p>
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
          <a href="${asset("/downloads/lit-review-matrix.xlsx")}">
            <span class="download-name">lit-review-matrix.xlsx</span>
            <span class="download-desc">The notes matrix, rebuilt from the Zotero notes.</span>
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
        Bibliometrics from OpenAlex. Figures and this page are generated — edit the data, not the output.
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
const resultCount = requireElement<HTMLParagraphElement>("#result-count");
const emptyState = requireElement<HTMLParagraphElement>("#empty");
const queryInput = requireElement<HTMLInputElement>("#query");
const journalSelect = requireElement<HTMLSelectElement>("#journal");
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

  const cites = el("td", "cell-cites", paper.citations === null ? "—" : String(paper.citations));

  const zoteroCell = el("td", "cell-zotero");
  const zotero = zoteroHref(paper);
  if (zotero) {
    const link = el("a", "zotero-link", "Open");
    link.href = zotero;
    link.title = "Open in Zotero";
    zoteroCell.append(link);
  }

  row.append(year, titleCell, authors, journal, typeCell, cites, zoteroCell);
  return row;
}

function renderDetail(paper: Paper): HTMLTableRowElement {
  const row = el("tr", "detail-row");
  row.dataset.doi = paper.doi;
  row.hidden = true;

  const cell = el("td");
  cell.colSpan = 7;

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

  const meta = el("dl", "meta-grid");
  meta.append(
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
  if (state.type !== "all" && paper.type !== state.type) return false;
  if (state.journal !== "all" && paper.journal !== state.journal) return false;
  if (!state.query) return true;
  const haystack = [paper.title, paper.authors.join(" "), paper.journal, paper.doi]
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

queryInput.addEventListener("input", () => {
  state.query = queryInput.value.trim().toLowerCase();
  renderTable();
});

typeFilters.addEventListener("click", (event) => {
  const chip = (event.target as HTMLElement).closest<HTMLButtonElement>(".chip");
  if (!chip) return;
  const type = chip.dataset.type;
  if (!type) return;
  state.type = type === "all" ? "all" : (type as PaperType);
  setActiveChip();
  renderTable();
});

journalSelect.addEventListener("change", () => {
  state.journal = journalSelect.value;
  renderTable();
});

sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value as SortKey;
  renderTable();
});

resetButton.addEventListener("click", () => {
  state.query = "";
  state.type = "all";
  state.journal = "all";
  state.sort = "newest";
  queryInput.value = "";
  journalSelect.value = "all";
  sortSelect.value = "newest";
  setActiveChip();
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
  if (!doi) return;

  const detail = tableBody.querySelector<HTMLTableRowElement>(
    `tr.detail-row[data-doi="${CSS.escape(doi)}"]`,
  );
  const toggle = tableBody.querySelector<HTMLButtonElement>(
    `.title-toggle[data-doi="${CSS.escape(doi)}"]`,
  );
  if (!detail || !toggle) return;

  detail.hidden = false;
  toggle.setAttribute("aria-expanded", "true");
  toggle.closest("tr")?.classList.add("is-open");
  toggle.scrollIntoView({ block: "center" });
}

renderTable();
openFromHash();
mountInteractiveCharts(site.extractions);
