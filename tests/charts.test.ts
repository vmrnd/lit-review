import { describe, expect, it } from "vite-plus/test";
import * as echarts from "echarts";
import siteJson from "../src/data/site.json";
import { CHARTS, optionFor } from "../src/interactive.ts";
import type { SiteData } from "../src/types.ts";

const site = siteJson as unknown as SiteData;
const palette = {
  ink: "#111111",
  muted: "#666666",
  rule: "#e3e3e3",
  surface: "#ffffff",
};

describe("chart options", () => {
  for (const spec of CHARTS) {
    it(`renders ${spec.id}`, () => {
      const option = optionFor(spec.id, site, palette, false);
      expect(option).toHaveProperty("series");

      const chart = echarts.init(null, null, {
        renderer: "svg",
        ssr: true,
        width: 900,
        height: 480,
      });
      chart.setOption(option);
      const svg = chart.renderToSVGString();
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg.length).toBeGreaterThan(1000);
      chart.dispose();
    });
  }
});
