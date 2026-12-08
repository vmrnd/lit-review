import * as echarts from "echarts/core";
import type { ECharts, EChartsCoreOption } from "echarts/core";
import { GraphChart, PieChart, RadarChart, SunburstChart, TreemapChart } from "echarts/charts";
import { RadarComponent, TitleComponent, TooltipComponent } from "echarts/components";
import { LabelLayout } from "echarts/features";
import { CanvasRenderer } from "echarts/renderers";
import type { Extraction } from "./types.ts";

echarts.use([
  SunburstChart,
  PieChart,
  TreemapChart,
  RadarChart,
  GraphChart,
  TitleComponent,
  TooltipComponent,
  RadarComponent,
  LabelLayout,
  CanvasRenderer,
]);

const PROTOTYPE_KEYS = [
  "krishnan2020interaction",
  "murillorojas2024hatching",
  "fuentes2026paradox",
  "kolympiris2017effects",
  "woolley2021influence",
];

const ACCENT = "#0072B2";

const TYPE_COLORS: Record<string, string> = {
  accelerator: "#0072B2",
  incubator: "#E69F00",
  both: "#009E73",
  neither: "#9E9E9E",
};

const TYPE_LABEL: Record<string, string> = {
  accelerator: "Accelerator",
  incubator: "Incubator",
  both: "Both",
  neither: "Neither",
};

const TYPE_ORDER = ["accelerator", "incubator", "both", "neither"];
const THEMES = ["Ecosystem and network", "Cognition and knowledge", "Resource providers"];

// The ring is too narrow for the full theme names; the tooltip carries those.
const THEME_SHORT: Record<string, string> = {
  "Ecosystem and network": "Ecosystem",
  "Cognition and knowledge": "Cognition",
  "Resource providers": "Resources",
};
const METHOD_ORDER = ["Quantitative", "Qualitative", "Mixed methods", "Review"];
const SAMPLE_ORDER = [
  "Ventures",
  "Founders / teams",
  "Programs",
  "Ecosystem / region",
  "Investors",
  "Literature",
];

type Palette = {
  ink: string;
  muted: string;
  rule: string;
  surface: string;
};

type ChartSpec = {
  id: string;
  title: string;
  note: string;
  wide?: boolean;
  graph?: boolean;
  key?: boolean;
};

const CHARTS: ChartSpec[] = [
  {
    id: "chart-theme",
    title: "Main theme by programme type",
    note: "Inner ring: the paper's main theme. Outer ring: accelerator, incubator or both.",
    wide: true,
    key: true,
  },
  {
    id: "chart-type",
    title: "Programme type",
    note: "Accelerator, incubator or both.",
  },
  {
    id: "chart-sample",
    title: "Unit of analysis",
    note: "The level at which the main claim is made.",
  },
  {
    id: "chart-method",
    title: "Method family and sub-family",
    note: "Outer tile: method family. Inner tile: sub-family.",
    wide: true,
  },
  {
    id: "chart-subthemes",
    title: "Sub-themes and how they travel together",
    note: "Node size is the number of papers; a line means two sub-themes appear in the same paper.",
    wide: true,
    graph: true,
  },
];

function palette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
  return {
    ink: read("--ink", "#111111"),
    muted: read("--muted", "#666666"),
    rule: read("--rule", "#e3e3e3"),
    surface: read("--surface", "#ffffff"),
  };
}

function withAlpha(color: string, alpha: number): string {
  const hex = color.trim().replace("#", "");
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((part) => part + part)
          .join("")
      : hex;
  const value = Number.parseInt(full, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function shortTitle(title: string): string {
  return title.length > 72 ? `${title.slice(0, 69)}…` : title;
}

function paperCount(n: number): string {
  return `${n} paper${n === 1 ? "" : "s"}`;
}

function paperList(papers: Extraction[]): string {
  if (papers.length === 0) return "";
  return papers.map((paper) => `<br>• ${escapeHtml(shortTitle(paper.title))}`).join("");
}

function prototypePapers(extractions: Extraction[]): Extraction[] {
  const selected = extractions.filter((paper) => PROTOTYPE_KEYS.includes(paper.citation_key));
  return selected.length > 0 ? selected : extractions.slice(0, 5);
}

function count(papers: Extraction[], predicate: (paper: Extraction) => boolean): number {
  return papers.filter(predicate).length;
}

function present(
  values: string[],
  papers: Extraction[],
  field: "type" | "theme" | "method_family" | "sample_unit",
): string[] {
  return values.filter((value) => papers.some((paper) => paper[field] === value));
}

function baseOption(p: Palette, animate: boolean) {
  return {
    backgroundColor: "transparent",
    animation: animate,
    // Long enough to be seen: the entrance runs for over a second, with
    // per-mark delays stacked on top.
    animationDuration: 1300,
    animationDurationUpdate: 800,
    animationEasing: "cubicOut" as const,
    animationEasingUpdate: "cubicInOut" as const,
    textStyle: {
      fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      fontSize: 12,
      color: p.ink,
    },
    tooltip: {
      trigger: "item",
      backgroundColor: p.surface,
      borderColor: p.rule,
      borderWidth: 1,
      padding: [8, 10],
      extraCssText: "border-radius:0;box-shadow:none;",
      textStyle: { color: p.ink, fontSize: 12 },
    },
  };
}

function chartTheme(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const themes = present(THEMES, papers, "theme");
  const innerShades = [0.86, 0.64, 0.44];

  const data = themes.map((theme, index) => {
    const inTheme = papers.filter((paper) => paper.theme === theme);
    const children = present(TYPE_ORDER, inTheme, "type").map((type) => {
      const subset = inTheme.filter((paper) => paper.type === type);
      return {
        name: TYPE_LABEL[type],
        value: subset.length,
        detail: `${theme} · ${TYPE_LABEL[type]} — ${paperCount(subset.length)}`,
        papers: subset,
        itemStyle: { color: TYPE_COLORS[type] },
      };
    });

    return {
      name: theme,
      detail: `${theme} — ${paperCount(inTheme.length)}`,
      papers: inTheme,
      itemStyle: { color: withAlpha(p.ink, innerShades[index] ?? 0.5) },
      children,
    };
  });

  return {
    ...baseOption(p, animate),
    tooltip: {
      ...baseOption(p, animate).tooltip,
      formatter: (params: unknown) => {
        const point = params as { data: { detail?: string; papers?: Extraction[] } };
        return `<strong>${escapeHtml(point.data.detail ?? "")}</strong>${paperList(point.data.papers ?? [])}`;
      },
    },
    series: [
      {
        type: "sunburst",
        data,
        radius: ["10%", "94%"],
        center: ["50%", "50%"],
        sort: null,
        nodeClick: false,
        itemStyle: { borderColor: p.surface, borderWidth: 2 },
        label: { color: p.surface, fontSize: 12, rotate: 0, minAngle: 4 },
        levels: [
          {},
          {
            r0: "6%",
            r: "60%",
            label: {
              rotate: 0,
              formatter: (params: unknown) => {
                const point = params as { name: string };
                return THEME_SHORT[point.name] ?? point.name;
              },
            },
          },
          { r0: "60%", r: "94%", label: { show: false } },
        ],
        emphasis: { focus: "ancestor" },
        animationDuration: 1500,
        animationDelay: (index: number) => index * 130,
      },
    ],
  };
}

function chartType(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const types = present(TYPE_ORDER, papers, "type");
  const data = types.map((type) => {
    const subset = papers.filter((paper) => paper.type === type);
    return {
      name: TYPE_LABEL[type],
      value: subset.length,
      detail: `${TYPE_LABEL[type]} — ${paperCount(subset.length)}`,
      papers: subset,
      itemStyle: { color: TYPE_COLORS[type] },
    };
  });

  return {
    ...baseOption(p, animate),
    title: {
      text: String(papers.length),
      subtext: "papers",
      left: "center",
      top: "43%",
      textAlign: "center",
      textStyle: { color: p.ink, fontSize: 26, fontWeight: 600 },
      subtextStyle: { color: p.muted, fontSize: 11 },
    },
    tooltip: {
      ...baseOption(p, animate).tooltip,
      formatter: (params: unknown) => {
        const point = params as { data: { detail?: string; papers?: Extraction[] } };
        return `<strong>${escapeHtml(point.data.detail ?? "")}</strong>${paperList(point.data.papers ?? [])}`;
      },
    },
    series: [
      {
        type: "pie",
        radius: ["48%", "74%"],
        center: ["50%", "52%"],
        startAngle: 90,
        itemStyle: { borderColor: p.surface, borderWidth: 2 },
        label: { color: p.ink, formatter: "{b}\n{c}", lineHeight: 16 },
        labelLine: { length: 10, length2: 10, lineStyle: { color: withAlpha(p.muted, 0.6) } },
        animationType: "scale",
        animationDelay: (index: number) => index * 160,
        emphasis: { scale: true, scaleSize: 5, itemStyle: { opacity: 0.9 } },
        data,
      },
    ],
  };
}

function chartSample(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const units = present(SAMPLE_ORDER, papers, "sample_unit");
  const values = units.map((unit) => count(papers, (paper) => paper.sample_unit === unit));
  const max = Math.max(1, ...values);

  return {
    ...baseOption(p, animate),
    tooltip: {
      ...baseOption(p, animate).tooltip,
      formatter: () => {
        return units
          .map((unit, index) => {
            const subset = papers.filter((paper) => paper.sample_unit === unit);
            return `<strong>${escapeHtml(unit)} — ${paperCount(values[index])}</strong>${paperList(subset)}`;
          })
          .join("<br><br>");
      },
    },
    radar: {
      indicator: units.map((unit) => ({ name: unit, max })),
      radius: "62%",
      center: ["50%", "54%"],
      shape: "polygon",
      axisName: { color: p.muted, fontSize: 11 },
      axisLine: { lineStyle: { color: withAlpha(p.muted, 0.45) } },
      splitLine: { lineStyle: { color: withAlpha(p.muted, 0.45) } },
      splitArea: { show: false },
    },
    series: [
      {
        type: "radar",
        symbol: "circle",
        symbolSize: 6,
        data: [
          {
            name: "Papers",
            value: values,
            itemStyle: { color: ACCENT },
            lineStyle: { color: ACCENT, width: 2 },
            areaStyle: { color: withAlpha(ACCENT, 0.18) },
          },
        ],
        animationDuration: 1400,
        animationEasing: "cubicOut" as const,
        emphasis: { lineStyle: { width: 3 } },
      },
    ],
  };
}

function chartMethod(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const families = present(METHOD_ORDER, papers, "method_family");

  const data = families.map((family) => {
    const members = papers.filter((paper) => paper.method_family === family);
    const groups = new Map<string, Extraction[]>();
    for (const paper of members) {
      const key = paper.method_subfamily ?? "Not specified";
      groups.set(key, [...(groups.get(key) ?? []), paper]);
    }

    return {
      name: family,
      itemStyle: { color: withAlpha(p.ink, 0.26) },
      children: [...groups].map(([subfamily, subset]) => ({
        name: subfamily,
        value: subset.length,
        detail: `${family} · ${subfamily} — ${paperCount(subset.length)}`,
        papers: subset,
        itemStyle: { color: withAlpha(p.ink, subfamily === "Not specified" ? 0.1 : 0.15) },
      })),
    };
  });

  return {
    ...baseOption(p, animate),
    tooltip: {
      ...baseOption(p, animate).tooltip,
      formatter: (params: unknown) => {
        const point = params as { data: { detail?: string; papers?: Extraction[] } };
        if (!point.data.detail) return "";
        return `<strong>${escapeHtml(point.data.detail)}</strong>${paperList(point.data.papers ?? [])}`;
      },
    },
    series: [
      {
        type: "treemap",
        data,
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        itemStyle: { borderColor: p.surface, borderWidth: 2, gapWidth: 2 },
        label: { color: p.ink, fontSize: 12, overflow: "truncate" },
        upperLabel: { show: true, height: 22, color: p.ink, fontSize: 11, fontWeight: 600 },
        levels: [
          { itemStyle: { borderWidth: 0, gapWidth: 2 } },
          {
            itemStyle: { borderWidth: 2, borderColor: p.surface, gapWidth: 3 },
            upperLabel: { show: true },
          },
          {
            itemStyle: { borderWidth: 1, borderColor: p.surface, gapWidth: 1 },
            label: { show: true },
          },
        ],
        animationDuration: 1300,
        animationEasing: "quinticOut" as const,
        animationDelay: (index: number) => index * 110,
      },
    ],
  };
}

function chartSubThemes(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const groups = new Map<string, Extraction[]>();
  for (const paper of papers) {
    for (const theme of new Set(paper.sub_themes)) {
      groups.set(theme, [...(groups.get(theme) ?? []), paper]);
    }
  }

  const nodes = [...groups].map(([name, subset]) => ({
    name,
    value: subset.length,
    symbolSize: 18 + subset.length * 8,
    itemStyle: { color: withAlpha(ACCENT, 0.42 + Math.min(subset.length, 5) * 0.11) },
    papers: subset,
  }));

  const pairs = new Map<string, { source: string; target: string; papers: Extraction[] }>();
  for (const paper of papers) {
    const list = [...new Set(paper.sub_themes)];
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const [source, target] = [list[i], list[j]].sort();
        const key = `${source}|${target}`;
        const entry = pairs.get(key) ?? { source, target, papers: [] };
        entry.papers.push(paper);
        pairs.set(key, entry);
      }
    }
  }

  const links = [...pairs.values()].map((pair) => ({
    source: pair.source,
    target: pair.target,
    value: pair.papers.length,
    detail: `${pair.source} + ${pair.target} — ${paperCount(pair.papers.length)}`,
    papers: pair.papers,
    lineStyle: {
      width: 1 + pair.papers.length * 0.9,
      opacity: 0.35 + pair.papers.length * 0.12,
    },
  }));

  return {
    ...baseOption(p, animate),
    tooltip: {
      ...baseOption(p, animate).tooltip,
      formatter: (params: unknown) => {
        const point = params as {
          dataType?: "node" | "edge";
          data: { name?: string; value?: number; detail?: string; papers?: Extraction[] };
        };
        const title =
          point.dataType === "edge"
            ? (point.data.detail ?? "")
            : `${point.data.name ?? ""} — ${paperCount(point.data.value ?? 0)}`;
        return `<strong>${escapeHtml(title)}</strong>${paperList(point.data.papers ?? [])}`;
      },
    },
    series: [
      {
        type: "graph",
        layout: "force",
        data: nodes,
        links,
        roam: false,
        left: 24,
        right: 24,
        top: 16,
        bottom: 16,
        force: {
          repulsion: 520,
          edgeLength: [90, 170],
          gravity: 0.07,
          layoutAnimation: true,
        },
        lineStyle: { color: p.muted, curveness: 0.1 },
        label: { show: true, position: "right", distance: 6, color: p.ink, fontSize: 11 },
        labelLayout: { moveOverlap: "shiftY" },
        emphasis: { focus: "adjacency", label: { fontWeight: 600 } },
        animationDuration: 1200,
        animationDurationUpdate: 1000,
        animationEasingUpdate: "quinticInOut" as const,
      },
    ],
  };
}

function optionFor(
  id: string,
  papers: Extraction[],
  p: Palette,
  animate: boolean,
): EChartsCoreOption {
  switch (id) {
    case "chart-theme":
      return chartTheme(papers, p, animate);
    case "chart-type":
      return chartType(papers, p, animate);
    case "chart-sample":
      return chartSample(papers, p, animate);
    case "chart-method":
      return chartMethod(papers, p, animate);
    case "chart-subthemes":
      return chartSubThemes(papers, p, animate);
    default:
      return {};
  }
}

export function interactiveSectionMarkup(extractions: Extraction[]): string {
  const papers = prototypePapers(extractions);
  const rows = papers
    .map(
      (paper) => `
      <li>
        <strong>${escapeHtml(paper.citation_key)}</strong> — ${escapeHtml(paper.title)}
        <span>${escapeHtml(TYPE_LABEL[paper.type])} · ${escapeHtml(paper.theme)} · ${escapeHtml(
          paper.method_family,
        )}${paper.method_subfamily ? ` / ${escapeHtml(paper.method_subfamily)}` : ""} · ${escapeHtml(
          paper.sample_unit,
        )}</span>
      </li>`,
    )
    .join("");

  const cards = CHARTS.map((spec) => {
    const classes = ["chart-card"];
    if (spec.wide) classes.push("chart-wide");
    if (spec.graph) classes.push("chart-graph");
    const key = spec.key
      ? `<p class="chart-key">${["accelerator", "incubator", "both"]
          .map(
            (type) =>
              `<span class="chart-key-item"><span class="dot" style="background:${TYPE_COLORS[type]}"></span>${TYPE_LABEL[type]}</span>`,
          )
          .join("")}</p>`
      : "";
    return `
        <div class="${classes.join(" ")}" data-chart-id="${spec.id}">
          <h3>${escapeHtml(spec.title)}</h3>
          <div class="chart" id="${spec.id}"></div>
          ${key}
          <p class="chart-note">${escapeHtml(spec.note)}</p>
        </div>`;
  }).join("");

  return `
    <section id="interactive" class="section">
      <div class="section-head">
        <p class="eyebrow">02 — Interactive prototype</p>
        <h2>Five papers, live</h2>
        <p class="section-intro">
          Apache ECharts prototype built from five newly extracted papers: a sunburst, a doughnut,
          a radar, a treemap and a co-occurrence graph. Hover any mark to see the papers behind it.
          Every chart animates as it scrolls into view. This is a small sample for judging the
          interaction, not the full 34-paper extraction set.
        </p>
      </div>
      <div class="interactive-grid">${cards}
      </div>
      <ul class="prototype-list">${rows}</ul>
    </section>`;
}

export function mountInteractiveCharts(extractions: Extraction[]): void {
  const papers = prototypePapers(extractions);
  const section = document.getElementById("interactive");
  if (!section) return;

  const charts = new Map<string, ECharts>();
  const rendered = new Set<string>();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const render = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    let chart = charts.get(id);
    if (!chart) {
      chart = echarts.init(element);
      charts.set(id, chart);
    }
    chart.setOption(optionFor(id, papers, palette(), !reducedMotion.matches), { notMerge: true });
    rendered.add(id);
  };

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const card = entry.target as HTMLElement;
          const id = card.dataset.chartId;
          if (!id) continue;
          render(id);
          observer.unobserve(card);
        }
      },
      { threshold: 0.35, rootMargin: "0px 0px -6% 0px" },
    );
    for (const card of section.querySelectorAll<HTMLElement>(".chart-card[data-chart-id]")) {
      observer.observe(card);
    }
  } else {
    for (const spec of CHARTS) render(spec.id);
  }

  const grid = section.querySelector(".interactive-grid");
  if (grid) {
    new ResizeObserver(() => charts.forEach((chart) => chart.resize())).observe(grid);
  }

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    for (const id of rendered) render(id);
  });
}
