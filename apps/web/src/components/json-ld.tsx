import type { Graph } from "schema-dts";

export const JsonLd = ({ graph }: { graph: Graph }) => (
  <script type="application/ld+json">{JSON.stringify(graph).replaceAll("<", "\\u003c")}</script>
);
