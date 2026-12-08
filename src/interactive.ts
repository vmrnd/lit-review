import * as echarts from "echarts/core";
import type { ECharts, EChartsCoreOption } from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { Extraction } from "./types.ts";

echarts.use([BarChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

const PROTOTYPE_KEYS = [
  "krishnan2020interaction",
  "murillorojas2024hatching",
  "fuentes2026paradox",
  "kolympiris2017effects",
  "woolley2021influence",
];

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

const THEMES = ["Ecosystem and network", "Cognition and knowledge", "Resource providers"];
const METHOD_ORDER = ["Quantitative", "Qualitative", "Mixed methods", "Review"];
const SAMPLE_ORDER = [
  "Ventures",
  "Founders / teams",
  "Programs",
  "Ecosystem / region",
  "Investors",
  "Literature",
];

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
  field: "type" | "method_family" | "sample_unit",
): string[] {
  return values.filter((value) => papers.some((paper) => paper[field] === value));
}

function baseOption() {
  return {
    animationDuration: 300,
    textStyle: {
      fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      fontSize: 12,
      color: "#333",
    },
    tooltip: {
      backgroundColor: "#fff",
      borderColor: "#e3e3e3",
      textStyle: { color: "#111", fontSize: 12 },
    },
    grid: { left: 148, right: 24, top: 16, bottom: 28 },
  };
}

function barOption(
  labels: string[],
  values: number[],
  colors: string | string[],
  tooltip: (index: number) => string,
  labelWidth = 132,
  left = 148,
) {
  return {
    ...baseOption(),
    grid: { left, right: 24, top: 16, bottom: 28 },
    tooltip: {
      ...baseOption().tooltip,
      trigger: "item",
      formatter: (params: unknown) => {
        const point = params as { dataIndex: number };
        return tooltip(point.dataIndex);
      },
    },
    xAxis: {
      type: "value",
      minInterval: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "#666" },
      splitLine: { lineStyle: { color: "#e3e3e3" } },
    },
    yAxis: {
      type: "category",
      data: labels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "#333", width: labelWidth, overflow: "truncate" },
    },
    series: [
      {
        type: "bar",
        data: values.map((value, index) => ({
          value,
          itemStyle: {
            color: Array.isArray(colors) ? colors[index] : colors,
          },
        })),
        barMaxWidth: 22,
      },
    ],
  };
}

function chartTheme(papers: Extraction[]) {
  const labels = THEMES;
  const types = present(["accelerator", "incubator", "both", "neither"], papers, "type");
  const series = types.map((type) => ({
    name: TYPE_LABEL[type],
    type: "bar",
    stack: "themes",
    barMaxWidth: 24,
    itemStyle: { color: TYPE_COLORS[type] },
    data: labels.map((theme) =>
      count(papers, (paper) => paper.theme === theme && paper.type === type),
    ),
  }));

  return {
    ...baseOption(),
    tooltip: {
      ...baseOption().tooltip,
      trigger: "item",
      formatter: (params: unknown) => {
        const point = params as { dataIndex: number; seriesName: string; value: number };
        const theme = labels[point.dataIndex];
        const subset = papers.filter(
          (paper) => paper.theme === theme && TYPE_LABEL[paper.type] === point.seriesName,
        );
        return `<strong>${escapeHtml(theme)} · ${escapeHtml(point.seriesName)}: ${point.value}</strong>${paperList(subset)}`;
      },
    },
    legend: { top: 0, left: "left", itemWidth: 12, itemHeight: 8, textStyle: { color: "#666" } },
    grid: { left: 188, right: 24, top: 38, bottom: 28 },
    xAxis: {
      type: "value",
      minInterval: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "#666" },
      splitLine: { lineStyle: { color: "#e3e3e3" } },
    },
    yAxis: {
      type: "category",
      data: labels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "#333", width: 170, overflow: "truncate" },
    },
    series,
  };
}

function chartType(papers: Extraction[]) {
  const labels = present(["accelerator", "incubator", "both", "neither"], papers, "type");
  const values = labels.map((type) => count(papers, (paper) => paper.type === type));
  return barOption(
    labels.map((type) => TYPE_LABEL[type]),
    values,
    labels.map((type) => TYPE_COLORS[type]),
    (index) => {
      const type = labels[index];
      const subset = papers.filter((paper) => paper.type === type);
      return `<strong>${escapeHtml(TYPE_LABEL[type])}: ${values[index]}</strong>${paperList(subset)}`;
    },
  );
}

function chartMethod(papers: Extraction[]) {
  const labels = present(METHOD_ORDER, papers, "method_family");
  const values = labels.map((method) => count(papers, (paper) => paper.method_family === method));
  return barOption(labels, values, "#0072B2", (index) => {
    const method = labels[index];
    const subset = papers.filter((paper) => paper.method_family === method);
    const rows = subset
      .map((paper) => {
        const detail = paper.method_subfamily ? ` — ${paper.method_subfamily}` : "";
        return `<br>• ${escapeHtml(shortTitle(paper.title))}${escapeHtml(detail)}`;
      })
      .join("");
    return `<strong>${escapeHtml(method)}: ${values[index]}</strong>${rows}`;
  });
}

function chartSample(papers: Extraction[]) {
  const labels = present(SAMPLE_ORDER, papers, "sample_unit");
  const values = labels.map((unit) => count(papers, (paper) => paper.sample_unit === unit));
  return barOption(labels, values, "#0072B2", (index) => {
    const unit = labels[index];
    const subset = papers.filter((paper) => paper.sample_unit === unit);
    return `<strong>${escapeHtml(unit)}: ${values[index]}</strong>${paperList(subset)}`;
  });
}

function chartSubThemes(papers: Extraction[]) {
  const totals = new Map<string, number>();
  for (const paper of papers) {
    for (const theme of paper.sub_themes) totals.set(theme, (totals.get(theme) ?? 0) + 1);
  }
  const labels = [...totals.keys()].sort((a, b) => (totals.get(b) ?? 0) - (totals.get(a) ?? 0));
  const values = labels.map((label) => totals.get(label) ?? 0);
  return barOption(
    labels,
    values,
    "#0072B2",
    (index) => {
      const theme = labels[index];
      const subset = papers.filter((paper) => paper.sub_themes.includes(theme));
      return `<strong>${escapeHtml(theme)}: ${values[index]}</strong>${paperList(subset)}`;
    },
    178,
    196,
  );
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

  return `
    <section id="interactive" class="section">
      <div class="section-head">
        <p class="eyebrow">02 — Interactive prototype</p>
        <h2>Five papers, live</h2>
        <p class="section-intro">
          Apache ECharts prototype built from five newly extracted papers. Hover a bar to see
          the papers behind it. This is a small sample for judging the interaction, not the
          full 34-paper extraction set.
        </p>
      </div>
      <div class="interactive-grid">
        <div class="chart-card">
          <h3>Main theme by programme type</h3>
          <div class="chart" id="chart-theme"></div>
          <p class="chart-note">One main theme per paper.</p>
        </div>
        <div class="chart-card">
          <h3>Programme type</h3>
          <div class="chart" id="chart-type"></div>
          <p class="chart-note">Accelerator, incubator or both.</p>
        </div>
        <div class="chart-card">
          <h3>Method family</h3>
          <div class="chart" id="chart-method"></div>
          <p class="chart-note">Hover for the sub-family.</p>
        </div>
        <div class="chart-card">
          <h3>Unit of analysis</h3>
          <div class="chart" id="chart-sample"></div>
          <p class="chart-note">The level at which the main claim is made.</p>
        </div>
        <div class="chart-card chart-wide">
          <h3>Sub-themes</h3>
          <div class="chart" id="chart-subthemes"></div>
          <p class="chart-note">Multi-label; the main theme is not repeated.</p>
        </div>
      </div>
      <ul class="prototype-list">${rows}</ul>
    </section>`;
}

export function mountInteractiveCharts(extractions: Extraction[]): void {
  const papers = prototypePapers(extractions);
  const charts = [
    ["chart-theme", chartTheme(papers)],
    ["chart-type", chartType(papers)],
    ["chart-method", chartMethod(papers)],
    ["chart-sample", chartSample(papers)],
    ["chart-subthemes", chartSubThemes(papers)],
  ]
    .map(([id, option]) => {
      const element = document.getElementById(id as string);
      if (!element) return null;
      const chart = echarts.init(element);
      chart.setOption(option as EChartsCoreOption);
      return chart;
    })
    .filter((chart): chart is ECharts => chart !== null);

  const grid = document.querySelector(".interactive-grid");
  if (grid) {
    new ResizeObserver(() => charts.forEach((chart) => chart.resize())).observe(grid);
  }
}
