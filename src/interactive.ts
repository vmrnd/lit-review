import * as echarts from "echarts/core";
import type { ECharts, EChartsCoreOption } from "echarts/core";
import {
  BarChart,
  BoxplotChart,
  GraphChart,
  HeatmapChart,
  LineChart,
  PieChart,
  RadarChart,
  SunburstChart,
  TreemapChart,
} from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  RadarComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
} from "echarts/components";
import { LabelLayout } from "echarts/features";
import { CanvasRenderer } from "echarts/renderers";
import type { Coword, Extraction, Paper, SiteData } from "./types.ts";

echarts.use([
  BarChart,
  BoxplotChart,
  GraphChart,
  HeatmapChart,
  LineChart,
  PieChart,
  RadarChart,
  SunburstChart,
  TreemapChart,
  GridComponent,
  LegendComponent,
  RadarComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
  LabelLayout,
  CanvasRenderer,
]);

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

const THEMES = ["Ecosystem", "Cognition", "Resources", "Design", "Selection"];

const THEME_COLORS: Record<string, string> = {
  Ecosystem: "#4E79A7",
  Cognition: "#F28E2B",
  Resources: "#59A14F",
  Design: "#B07AA1",
  Selection: "#E15759",
};

const METHOD_ORDER = ["Quantitative", "Qualitative", "Mixed methods", "Review"];

const METHOD_COLORS: Record<string, string> = {
  Quantitative: "#4E79A7",
  Qualitative: "#59A14F",
  "Mixed methods": "#B07AA1",
  Review: "#9C755F",
};

const SAMPLE_ORDER = [
  "Ventures",
  "Founders",
  "Programs",
  "Ecosystem / region",
  "Investors",
  "Literature",
];

type Titled = { title: string };

export type ChartActions = {
  openPaper: (doi: string) => void;
  showPapers: (dois: string[]) => void;
};

type Palette = {
  ink: string;
  muted: string;
  rule: string;
  surface: string;
};

type ChartSpec = {
  id: string;
  group: string;
  title: string;
  note: string;
  wide?: boolean;
  tall?: boolean;
  graph?: boolean;
  key?: boolean;
};

export const CHARTS: ChartSpec[] = [
  {
    id: "chart-year-type",
    group: "The corpus",
    title: "Output rises; accelerators pull ahead",
    note: "Papers per year, stacked by programme type.",
    wide: true,
  },
  {
    id: "chart-journal-type",
    group: "The corpus",
    title: "Two literatures, different journals",
    note: "Top 12 journals by paper count; the rest grouped as Other.",
    wide: true,
    tall: true,
  },
  {
    id: "chart-coword",
    group: "The corpus",
    title: "Shared and separate vocabularies",
    note: "Co-word map of titles and abstracts. Node size is document frequency; colour is the accelerator–incubator balance.",
    wide: true,
    graph: true,
  },
  {
    id: "chart-type",
    group: "The corpus",
    title: "Programme type",
    note: "Accelerator, incubator, both or neither.",
  },
  {
    id: "chart-theme-type",
    group: "What they study",
    title: "Cognition and ecosystem dominate",
    note: "Primary theme per paper, stacked by programme type.",
    wide: true,
  },
  {
    id: "chart-theme",
    group: "What they study",
    title: "Themes by programme type",
    note: "A paper can appear under more than one theme.",
    wide: true,
    key: true,
  },
  {
    id: "chart-theme-cooccurrence",
    group: "What they study",
    title: "Themes travel in pairs",
    note: "Diagonal: papers with a theme. Off-diagonal: papers carrying both.",
    wide: true,
    tall: true,
  },
  {
    id: "chart-theme-network",
    group: "What they study",
    title: "How the themes connect",
    note: "Node size is papers with the theme; edge width is papers carrying both.",
    wide: true,
    graph: true,
  },
  {
    id: "chart-theme-time",
    group: "What they study",
    title: "Cognition rises to the recent frontier",
    note: "Primary theme per year; stacked counts sum to the yearly total.",
    wide: true,
  },
  {
    id: "chart-method-theme",
    group: "How they study it",
    title: "Qualitative work concentrates in cognition and design",
    note: "Papers per theme and method family; themes overlap.",
    wide: true,
    tall: true,
  },
  {
    id: "chart-sample-theme",
    group: "How they study it",
    title: "Ventures carry selection and resources",
    note: "Papers per theme and sample unit; themes overlap.",
    wide: true,
    tall: true,
  },
  {
    id: "chart-method-sample",
    group: "How they study it",
    title: "The evidence base is quantitative-venture and qualitative-programme",
    note: "Papers per method family and sample unit.",
    wide: true,
    tall: true,
  },
  {
    id: "chart-sample",
    group: "How they study it",
    title: "Unit of analysis",
    note: "The level at which the main claim is made.",
  },
  {
    id: "chart-method",
    group: "How they study it",
    title: "Method family",
    note: "Each paper is coded to one family; the design detail lives in the methodology field.",
  },
  {
    id: "chart-impact",
    group: "Impact",
    title: "Resources and ecosystem papers are cited most per year",
    note: "Citations per year by primary theme. Recent papers are still accumulating citations.",
    wide: true,
    tall: true,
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

function mixColor(from: string, to: string, t: number): string {
  const parse = (color: string) => {
    const hex = color.replace("#", "");
    const value = Number.parseInt(hex, 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  };
  const [r1, g1, b1] = parse(from);
  const [r2, g2, b2] = parse(to);
  const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
  return `rgb(${clamp(r1 + (r2 - r1) * t)}, ${clamp(g1 + (g2 - g1) * t)}, ${clamp(b1 + (b2 - b1) * t)})`;
}

function balanceColor(share: number): string {
  return share >= 0
    ? mixColor("#bdbdbd", TYPE_COLORS.accelerator, share)
    : mixColor("#bdbdbd", TYPE_COLORS.incubator, -share);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function paperCount(n: number): string {
  return `${n} paper${n === 1 ? "" : "s"}`;
}

function paperList(papers: Titled[], limit = 6): string {
  if (papers.length === 0) return "";
  const shown = papers.slice(0, limit);
  const rest = papers.length - shown.length;
  const lines = shown.map((paper) => `• ${escapeHtml(paper.title)}`).join("<br>");
  return lines + (rest > 0 ? `<br>…and ${rest} more; click to see all` : "");
}

function count(papers: Extraction[], predicate: (paper: Extraction) => boolean): number {
  return papers.filter(predicate).length;
}

function present(
  values: string[],
  papers: Extraction[],
  field: "type" | "method_family" | "sample_unit",
): string[] {
  return values.filter((value) => papers.some((paper) => paper[field] === value));
}

function withTheme(papers: Extraction[], theme: string): Extraction[] {
  return papers.filter((paper) => paper.themes.includes(theme));
}

function withPrimary(papers: Extraction[], theme: string): Extraction[] {
  return papers.filter((paper) => paper.themes[0] === theme);
}

function citationMap(references: Paper[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const reference of references) {
    if (reference.citationsPerYear != null) {
      map.set(reference.doi.toLowerCase(), reference.citationsPerYear);
    }
  }
  return map;
}

function boxStats(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const quantile = (q: number) => {
    const position = (sorted.length - 1) * q;
    const base = Math.floor(position);
    const rest = position - base;
    const next = sorted[base + 1] ?? sorted[base];
    return sorted[base] + rest * (next - sorted[base]);
  };
  const round = (value: number) => Math.round(value * 100) / 100;
  return [
    round(sorted[0]),
    round(quantile(0.25)),
    round(quantile(0.5)),
    round(quantile(0.75)),
    round(sorted[sorted.length - 1]),
  ];
}

function itemFormatter(params: unknown): string {
  const point = params as {
    data?: { detail?: string; papers?: Titled[] };
    name?: string;
    seriesName?: string;
    value?: number | number[];
  };
  const papers = point.data?.papers ?? [];
  if (papers.length > 0) return paperList(papers);
  const value = Array.isArray(point.value) ? point.value[0] : Number(point.value ?? 0);
  const detail =
    point.data?.detail ?? `${point.seriesName ?? ""} · ${point.name ?? ""} — ${paperCount(value)}`;
  return `<strong>${escapeHtml(detail)}</strong>`;
}

function graphFormatter(params: unknown): string {
  const point = params as {
    dataType?: "node" | "edge";
    data?: { name?: string; detail?: string; value?: number; papers?: Titled[] };
  };
  const papers = point.data?.papers ?? [];
  if (papers.length > 0) return paperList(papers);
  const detail =
    point.data?.detail ??
    (point.dataType === "edge"
      ? "Connection"
      : `${point.data?.name ?? ""} — ${paperCount(Number(point.data?.value ?? 0))}`);
  return `<strong>${escapeHtml(detail)}</strong>`;
}

function baseOption(p: Palette, animate: boolean) {
  return {
    backgroundColor: "transparent",
    animation: animate,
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
      confine: true,
      extraCssText:
        "border-radius:0;box-shadow:none;max-width:460px;white-space:normal;line-height:1.45;",
      textStyle: { color: p.ink, fontSize: 12 },
    },
  };
}

function axisStyle(p: Palette) {
  return {
    axisLine: { lineStyle: { color: p.rule } },
    axisTick: { show: false },
    axisLabel: { color: p.muted, fontSize: 11 },
    splitLine: { lineStyle: { color: p.rule } },
  };
}

function legendStyle(p: Palette) {
  return {
    top: 0,
    left: 0,
    itemWidth: 10,
    itemHeight: 10,
    textStyle: { color: p.muted, fontSize: 11 },
  };
}

// ---------------------------------------------------------------- corpus

function chartYearType(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const years = [...new Set(papers.map((paper) => paper.year))].sort((a, b) => a - b);
  const series = TYPE_ORDER.map((type) => ({
    name: TYPE_LABEL[type],
    type: "bar",
    stack: "total",
    barWidth: "58%",
    itemStyle: { color: TYPE_COLORS[type] },
    emphasis: { focus: "series" },
    data: years.map((year) => {
      const subset = papers.filter((paper) => paper.year === year && paper.type === type);
      return {
        value: subset.length,
        papers: subset,
        detail: `${year} · ${TYPE_LABEL[type]} — ${paperCount(subset.length)}`,
      };
    }),
  }));

  return {
    ...baseOption(p, animate),
    grid: { left: 8, right: 16, top: 46, bottom: 8, containLabel: true },
    legend: legendStyle(p),
    tooltip: { ...baseOption(p, animate).tooltip, formatter: itemFormatter },
    xAxis: { type: "category", data: years, ...axisStyle(p), splitLine: { show: false } },
    yAxis: { type: "value", name: "papers", nameLocation: "middle", nameGap: 42, ...axisStyle(p) },
    series,
  };
}

function chartJournalType(references: Paper[], p: Palette, animate: boolean): EChartsCoreOption {
  const totals = new Map<string, number>();
  for (const reference of references) {
    totals.set(reference.journal, (totals.get(reference.journal) ?? 0) + 1);
  }
  const ranked = [...totals].sort((a, b) => b[1] - a[1]);
  const top = ranked.slice(0, 12).map(([journal]) => journal);
  const grouped = (journal: string) => (top.includes(journal) ? journal : "Other");
  const categories = [...top, "Other"];

  const series = TYPE_ORDER.map((type) => ({
    name: TYPE_LABEL[type],
    type: "bar",
    stack: "total",
    barWidth: "58%",
    itemStyle: { color: TYPE_COLORS[type] },
    emphasis: { focus: "series" },
    data: categories.map((category) => {
      const subset = references.filter(
        (reference) => grouped(reference.journal) === category && reference.type === type,
      );
      return {
        value: subset.length,
        papers: subset,
        detail: `${category} · ${TYPE_LABEL[type]} — ${paperCount(subset.length)}`,
      };
    }),
  }));

  return {
    ...baseOption(p, animate),
    grid: { left: 8, right: 24, top: 46, bottom: 8, containLabel: true },
    legend: legendStyle(p),
    tooltip: { ...baseOption(p, animate).tooltip, formatter: itemFormatter },
    xAxis: { type: "value", name: "papers", nameLocation: "middle", nameGap: 28, ...axisStyle(p) },
    yAxis: {
      type: "category",
      data: categories,
      inverse: true,
      ...axisStyle(p),
      splitLine: { show: false },
    },
    series,
  };
}

function chartCoword(coword: Coword, p: Palette, animate: boolean): EChartsCoreOption {
  const maxFreq = Math.max(1, ...coword.nodes.map((node) => node.value));
  const maxLink = Math.max(1, ...coword.links.map((link) => link.value));

  const nodes = coword.nodes.map((node) => ({
    name: node.name,
    x: node.x,
    y: node.y,
    value: node.value,
    detail: `${node.name} — ${paperCount(node.value)}`,
    papers: [],
    symbolSize: 8 + (node.value / maxFreq) * 26,
    itemStyle: { color: balanceColor(node.share) },
    label: { show: true, position: "right", fontSize: 10, color: p.ink },
  }));

  const links = coword.links.map((link) => ({
    source: link.source,
    target: link.target,
    value: link.value,
    detail: `${link.source} + ${link.target} — ${paperCount(link.value)}`,
    lineStyle: {
      width: 0.6 + (link.value / maxLink) * 3,
      opacity: 0.18 + (link.value / maxLink) * 0.35,
      color: p.muted,
      curveness: 0.08,
    },
  }));

  return {
    ...baseOption(p, animate),
    tooltip: { ...baseOption(p, animate).tooltip, formatter: graphFormatter },
    series: [
      {
        type: "graph",
        layout: "force",
        data: nodes,
        links,
        roam: true,
        left: 30,
        right: 40,
        top: 30,
        bottom: 30,
        force: { repulsion: 240, edgeLength: [60, 150], gravity: 0.08, layoutAnimation: true },
        label: { show: true, position: "right", fontSize: 10, color: p.ink },
        lineStyle: { color: p.muted, opacity: 0.3 },
        emphasis: { focus: "adjacency", lineStyle: { opacity: 0.8 } },
        animationDuration: 1200,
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
    tooltip: { ...baseOption(p, animate).tooltip, formatter: itemFormatter },
    series: [
      {
        type: "pie",
        radius: ["46%", "72%"],
        center: ["50%", "52%"],
        data,
        label: { color: p.ink, fontSize: 11, formatter: "{b}\n{c}" },
        itemStyle: { borderColor: p.surface, borderWidth: 2 },
        animationDuration: 1200,
      },
    ],
  };
}

// ---------------------------------------------------------------- themes

function chartThemeType(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const totals = THEMES.map((theme) => ({
    theme,
    total: count(papers, (paper) => paper.themes[0] === theme),
  })).sort((a, b) => b.total - a.total);
  const themes = totals.map((entry) => entry.theme);

  const series = TYPE_ORDER.map((type) => ({
    name: TYPE_LABEL[type],
    type: "bar",
    stack: "total",
    barWidth: "58%",
    itemStyle: { color: TYPE_COLORS[type] },
    emphasis: { focus: "series" },
    data: themes.map((theme) => {
      const subset = papers.filter((paper) => paper.themes[0] === theme && paper.type === type);
      return {
        value: subset.length,
        papers: subset,
        detail: `${theme} · ${TYPE_LABEL[type]} — ${paperCount(subset.length)}`,
      };
    }),
  }));

  return {
    ...baseOption(p, animate),
    grid: { left: 8, right: 24, top: 46, bottom: 8, containLabel: true },
    legend: legendStyle(p),
    tooltip: { ...baseOption(p, animate).tooltip, formatter: itemFormatter },
    xAxis: { type: "value", name: "papers", nameLocation: "middle", nameGap: 28, ...axisStyle(p) },
    yAxis: {
      type: "category",
      data: themes,
      inverse: true,
      ...axisStyle(p),
      splitLine: { show: false },
    },
    series,
  };
}

function chartTheme(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const themes = THEMES.filter((theme) => papers.some((paper) => paper.themes.includes(theme)));

  const data = themes.map((theme) => {
    const inTheme = withTheme(papers, theme);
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
      itemStyle: { color: THEME_COLORS[theme] ?? ACCENT },
      children,
    };
  });

  return {
    ...baseOption(p, animate),
    tooltip: { ...baseOption(p, animate).tooltip, formatter: itemFormatter },
    series: [
      {
        type: "sunburst",
        data,
        radius: ["10%", "94%"],
        center: ["50%", "50%"],
        sort: null,
        nodeClick: false,
        itemStyle: { borderColor: p.surface, borderWidth: 2 },
        label: {
          color: "#ffffff",
          fontSize: 12,
          rotate: 0,
          minAngle: 4,
          textShadowColor: "rgba(0,0,0,0.35)",
          textShadowBlur: 3,
        },
        levels: [
          {},
          { r0: "6%", r: "60%", label: { rotate: 0 } },
          { r0: "60%", r: "94%", label: { show: false } },
        ],
        emphasis: { focus: "ancestor" },
        animationDuration: 1500,
        animationDelay: (index: number) => index * 130,
      },
    ],
  };
}

function heatmapOption(
  xLabels: string[],
  yLabels: string[],
  cells: { x: number; y: number; value: number; papers: Titled[]; detail: string }[],
  p: Palette,
  animate: boolean,
): EChartsCoreOption {
  const max = Math.max(1, ...cells.map((cell) => cell.value));
  return {
    ...baseOption(p, animate),
    grid: { left: 8, right: 20, top: 10, bottom: 54, containLabel: true },
    tooltip: { ...baseOption(p, animate).tooltip, formatter: itemFormatter },
    xAxis: {
      type: "category",
      data: xLabels,
      ...axisStyle(p),
      splitLine: { show: false },
      axisLabel: { color: p.muted, fontSize: 10, interval: 0, rotate: xLabels.length > 5 ? 18 : 0 },
    },
    yAxis: {
      type: "category",
      data: yLabels,
      inverse: true,
      ...axisStyle(p),
      splitLine: { show: false },
    },
    visualMap: {
      min: 0,
      max,
      calculable: false,
      orient: "horizontal",
      left: "center",
      bottom: 0,
      itemWidth: 10,
      itemHeight: 100,
      textStyle: { color: p.muted, fontSize: 10 },
      inRange: { color: ["#f4f8fb", "#cfe3f2", "#7fb3d5", "#0072B2"] },
    },
    series: [
      {
        type: "heatmap",
        data: cells.map((cell) => ({
          value: [cell.x, cell.y, cell.value],
          papers: cell.papers,
          detail: cell.detail,
        })),
        label: {
          show: true,
          color: p.ink,
          fontSize: 11,
          formatter: (params: unknown) => {
            const point = params as { value?: number[] };
            const value = point.value?.[2] ?? 0;
            return value > 0 ? String(value) : "";
          },
        },
        itemStyle: { borderColor: p.surface, borderWidth: 2 },
        emphasis: { itemStyle: { borderColor: p.ink, borderWidth: 1 } },
        animationDuration: 1000,
      },
    ],
  };
}

function chartThemeCooccurrence(
  papers: Extraction[],
  p: Palette,
  animate: boolean,
): EChartsCoreOption {
  const cells = THEMES.flatMap((row, y) =>
    THEMES.map((column, x) => {
      const subset =
        x === y
          ? withTheme(papers, row)
          : papers.filter((paper) => paper.themes.includes(row) && paper.themes.includes(column));
      return {
        x,
        y,
        value: subset.length,
        papers: subset,
        detail: `${row} × ${column} — ${paperCount(subset.length)}`,
      };
    }),
  );

  return heatmapOption(THEMES, THEMES, cells, p, animate);
}

function chartThemeNetwork(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const nodes = THEMES.map((theme) => {
    const subset = withTheme(papers, theme);
    return {
      name: theme,
      value: subset.length,
      detail: `${theme} — ${paperCount(subset.length)}`,
      papers: subset,
      symbolSize: 20 + subset.length * 1.6,
      itemStyle: { color: THEME_COLORS[theme] ?? ACCENT },
      label: { show: true, position: "right", fontSize: 11, color: p.ink },
    };
  });

  const links: {
    source: string;
    target: string;
    value: number;
    detail: string;
    papers: Extraction[];
    lineStyle: { width: number; opacity: number; color: string; curveness: number };
  }[] = [];
  for (let i = 0; i < THEMES.length; i += 1) {
    for (let j = i + 1; j < THEMES.length; j += 1) {
      const subset = papers.filter(
        (paper) => paper.themes.includes(THEMES[i]) && paper.themes.includes(THEMES[j]),
      );
      if (subset.length === 0) continue;
      links.push({
        source: THEMES[i],
        target: THEMES[j],
        value: subset.length,
        detail: `${THEMES[i]} + ${THEMES[j]} — ${paperCount(subset.length)}`,
        papers: subset,
        lineStyle: {
          width: 1 + subset.length * 0.35,
          opacity: 0.25 + subset.length * 0.03,
          color: p.muted,
          curveness: 0.12,
        },
      });
    }
  }

  return {
    ...baseOption(p, animate),
    tooltip: { ...baseOption(p, animate).tooltip, formatter: graphFormatter },
    series: [
      {
        type: "graph",
        layout: "circular",
        circular: { rotateLabel: false },
        data: nodes,
        links,
        roam: false,
        left: 40,
        right: 40,
        top: 30,
        bottom: 30,
        label: { show: true, position: "right", fontSize: 11, color: p.ink },
        lineStyle: { color: p.muted, opacity: 0.3 },
        emphasis: { focus: "adjacency", lineStyle: { opacity: 0.9 } },
        animationDuration: 1200,
      },
    ],
  };
}

function chartThemeTime(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const years = [...new Set(papers.map((paper) => paper.year))].sort((a, b) => a - b);
  const series = THEMES.map((theme) => ({
    name: theme,
    type: "line",
    stack: "total",
    smooth: false,
    symbol: "circle",
    symbolSize: 5,
    lineStyle: { width: 1.5, color: THEME_COLORS[theme] },
    itemStyle: { color: THEME_COLORS[theme] },
    areaStyle: { opacity: 0.7, color: THEME_COLORS[theme] },
    emphasis: { focus: "series" },
    data: years.map((year) => {
      const subset = papers.filter((paper) => paper.year === year && paper.themes[0] === theme);
      return {
        value: subset.length,
        papers: subset,
        detail: `${year} · ${theme} — ${paperCount(subset.length)}`,
      };
    }),
  }));

  return {
    ...baseOption(p, animate),
    grid: { left: 8, right: 16, top: 46, bottom: 8, containLabel: true },
    legend: { ...legendStyle(p), itemWidth: 14, itemHeight: 8 },
    tooltip: { ...baseOption(p, animate).tooltip, formatter: itemFormatter },
    xAxis: { type: "category", data: years, ...axisStyle(p), splitLine: { show: false } },
    yAxis: { type: "value", name: "papers", nameLocation: "middle", nameGap: 42, ...axisStyle(p) },
    series,
  };
}

// ------------------------------------------------------- methods and samples

function chartMethodTheme(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const methods = METHOD_ORDER;
  const cells = THEMES.flatMap((theme, y) =>
    methods.map((method, x) => {
      const subset = papers.filter(
        (paper) => paper.themes.includes(theme) && paper.method_family === method,
      );
      return {
        x,
        y,
        value: subset.length,
        papers: subset,
        detail: `${theme} · ${method} — ${paperCount(subset.length)}`,
      };
    }),
  );
  return heatmapOption(methods, THEMES, cells, p, animate);
}

function chartSampleTheme(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const samples = SAMPLE_ORDER;
  const cells = THEMES.flatMap((theme, y) =>
    samples.map((sample, x) => {
      const subset = papers.filter(
        (paper) => paper.themes.includes(theme) && paper.sample_unit === sample,
      );
      return {
        x,
        y,
        value: subset.length,
        papers: subset,
        detail: `${theme} · ${sample} — ${paperCount(subset.length)}`,
      };
    }),
  );
  return heatmapOption(samples, THEMES, cells, p, animate);
}

function chartMethodSample(papers: Extraction[], p: Palette, animate: boolean): EChartsCoreOption {
  const methods = METHOD_ORDER;
  const samples = SAMPLE_ORDER;
  const cells = methods.flatMap((method, y) =>
    samples.map((sample, x) => {
      const subset = papers.filter(
        (paper) => paper.method_family === method && paper.sample_unit === sample,
      );
      return {
        x,
        y,
        value: subset.length,
        papers: subset,
        detail: `${method} · ${sample} — ${paperCount(subset.length)}`,
      };
    }),
  );
  return heatmapOption(samples, methods, cells, p, animate);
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
          .map((unit, index) => `${escapeHtml(unit)}: <strong>${values[index]}</strong>`)
          .join("<br>");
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

  const data = families.map((family, index) => {
    const subset = papers.filter((paper) => paper.method_family === family);
    return {
      name: family,
      value: subset.length,
      detail: `${family} — ${paperCount(subset.length)}`,
      papers: subset,
      itemStyle: { color: METHOD_COLORS[family] ?? withAlpha(p.ink, 0.28 - index * 0.05) },
    };
  });

  return {
    ...baseOption(p, animate),
    tooltip: { ...baseOption(p, animate).tooltip, formatter: itemFormatter },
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
        label: {
          show: true,
          color: "#ffffff",
          fontSize: 13,
          formatter: (params: unknown) => {
            const point = params as { name: string; value: number };
            return `${point.name}\n${point.value}`;
          },
        },
        animationDuration: 1300,
        animationEasing: "quinticOut" as const,
        animationDelay: (index: number) => index * 110,
      },
    ],
  };
}

// ---------------------------------------------------------------- impact

function chartImpact(
  papers: Extraction[],
  references: Paper[],
  p: Palette,
  animate: boolean,
): EChartsCoreOption {
  const citations = citationMap(references);
  const rows = THEMES.map((theme) => {
    const subset = withPrimary(papers, theme).filter((paper) =>
      citations.has(paper.doi.toLowerCase()),
    );
    const values = subset
      .map((paper) => citations.get(paper.doi.toLowerCase()))
      .filter((value): value is number => value != null);
    return { theme, subset, values };
  })
    .filter((row) => row.values.length > 0)
    .sort((a, b) => boxStats(b.values)[2] - boxStats(a.values)[2]);

  const categories = rows.map((row) => `${row.theme}\n(n=${row.values.length})`);
  const data = rows.map((row) => ({
    value: boxStats(row.values),
    papers: row.subset,
    detail: `${row.theme} — ${paperCount(row.values.length)}; median ${boxStats(row.values)[2]} citations/year`,
    itemStyle: {
      color: withAlpha(THEME_COLORS[row.theme] ?? ACCENT, 0.2),
      borderColor: THEME_COLORS[row.theme] ?? ACCENT,
    },
  }));

  return {
    ...baseOption(p, animate),
    grid: { left: 8, right: 16, top: 40, bottom: 8, containLabel: true },
    tooltip: {
      ...baseOption(p, animate).tooltip,
      formatter: (params: unknown) => {
        const point = params as {
          data?: { detail?: string; papers?: Titled[]; value?: number[] };
        };
        const papers = point.data?.papers ?? [];
        if (papers.length > 0) return paperList(papers);
        const values = point.data?.value ?? [];
        const detail = point.data?.detail ?? `median ${values[2] ?? "n/a"} citations/year`;
        return `<strong>${escapeHtml(detail)}</strong>`;
      },
    },
    xAxis: { type: "category", data: categories, ...axisStyle(p), splitLine: { show: false } },
    yAxis: {
      type: "value",
      name: "citations / year",
      nameLocation: "middle",
      nameGap: 52,
      ...axisStyle(p),
    },
    series: [
      {
        type: "boxplot",
        data,
        boxWidth: [14, 44],
        itemStyle: {
          borderWidth: 1.5,
        },
        emphasis: { itemStyle: { borderWidth: 2 } },
        animationDuration: 1000,
      },
    ],
  };
}

export function optionFor(
  id: string,
  data: SiteData,
  p: Palette,
  animate: boolean,
): EChartsCoreOption {
  const papers = data.extractions;
  const references = data.references;
  switch (id) {
    case "chart-year-type":
      return chartYearType(papers, p, animate);
    case "chart-journal-type":
      return chartJournalType(references, p, animate);
    case "chart-coword":
      return chartCoword(data.coword, p, animate);
    case "chart-type":
      return chartType(papers, p, animate);
    case "chart-theme-type":
      return chartThemeType(papers, p, animate);
    case "chart-theme":
      return chartTheme(papers, p, animate);
    case "chart-theme-cooccurrence":
      return chartThemeCooccurrence(papers, p, animate);
    case "chart-theme-network":
      return chartThemeNetwork(papers, p, animate);
    case "chart-theme-time":
      return chartThemeTime(papers, p, animate);
    case "chart-method-theme":
      return chartMethodTheme(papers, p, animate);
    case "chart-sample-theme":
      return chartSampleTheme(papers, p, animate);
    case "chart-method-sample":
      return chartMethodSample(papers, p, animate);
    case "chart-sample":
      return chartSample(papers, p, animate);
    case "chart-method":
      return chartMethod(papers, p, animate);
    case "chart-impact":
      return chartImpact(papers, references, p, animate);
    default:
      return {};
  }
}

function chartCard(spec: ChartSpec): string {
  const classes = ["chart-card"];
  if (spec.wide) classes.push("chart-wide");
  if (spec.tall) classes.push("chart-tall");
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
}

export function interactiveSectionMarkup(data: SiteData): string {
  const groups = new Map<string, ChartSpec[]>();
  for (const spec of CHARTS) {
    const list = groups.get(spec.group) ?? [];
    list.push(spec);
    groups.set(spec.group, list);
  }

  const grouped = [...groups]
    .map(
      ([group, specs]) => `
        <div class="chart-group">
          <h3 class="chart-group-title">${escapeHtml(group)}</h3>
          <div class="interactive-grid">${specs.map(chartCard).join("")}</div>
        </div>`,
    )
    .join("");

  return `
    <section id="charts" class="section">
      <div class="section-head">
        <p class="eyebrow">02 — The corpus in charts</p>
        <h2>${data.extractions.length} papers, charted</h2>
        <p class="section-intro">
          Every chart is built from the 96 structured extractions and the bibliometrics. Hover any
          mark to see the papers behind it; click to open a single paper in the corpus, or to pull
          every paper behind an aggregate mark into the table. Themes overlap, so a paper can
          appear under more than one theme.
        </p>
      </div>
      ${grouped}
    </section>`;
}

export function mountInteractiveCharts(data: SiteData, actions: ChartActions): void {
  const section = document.getElementById("charts");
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
    const option = optionFor(id, data, palette(), !reducedMotion.matches);
    chart.setOption(option, { notMerge: true });
    chart.off("click");
    chart.on("click", (params: unknown) => {
      const point = params as {
        seriesIndex?: number;
        dataIndex?: number;
        data?: { papers?: { doi: string }[] };
      };
      if (point.data == null && point.dataIndex == null) return;
      let papers = point.data?.papers;
      if (!papers) {
        // Heatmaps and boxplots hand back the raw value array; recover the
        // paper list from the option data we built for that mark.
        const series = (option as { series?: unknown }).series;
        const list = Array.isArray(series) ? series : [series];
        const seriesItem = list[point.seriesIndex ?? 0] as { data?: unknown } | undefined;
        const items = Array.isArray(seriesItem?.data) ? seriesItem.data : [];
        const item = items[point.dataIndex ?? 0] as { papers?: { doi: string }[] } | undefined;
        papers = item?.papers ?? [];
      }
      if (papers.length === 1) {
        actions.openPaper(papers[0].doi);
      } else if (papers.length > 1) {
        actions.showPapers(papers.map((paper) => paper.doi));
      }
    });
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

  const resize = new ResizeObserver(() => charts.forEach((chart) => chart.resize()));
  for (const grid of section.querySelectorAll(".interactive-grid")) {
    resize.observe(grid);
  }

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    for (const id of rendered) render(id);
  });
}
