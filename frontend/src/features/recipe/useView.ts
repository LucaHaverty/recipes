import { useSearchParams } from "react-router";
import { type UnitView, unitViews } from "@/lib/recipe";

/** Scale and units live in the URL, so they survive a reload and carry over to cook mode. */
export function useView() {
  const [params, setParams] = useSearchParams();
  const given = Number(params.get("scale"));
  const scale = Number.isFinite(given) && given > 0 ? given : 1;
  const units = unitViews.find((v) => v.value === params.get("units"))?.value ?? "default";
  const set = (next: { scale?: number; units?: UnitView }) => {
    const merged = { scale, units, ...next };
    const query = new URLSearchParams(params);
    query.delete("scale");
    query.delete("units");
    if (merged.scale !== 1) query.set("scale", String(merged.scale));
    if (merged.units !== "default") query.set("units", merged.units);
    setParams(query, { replace: true, preventScrollReset: true });
  };
  return { scale, units, set, search: params.size > 0 ? `?${params.toString()}` : "" };
}
