import { type UnitView, unitViews } from "@/lib/recipe";
import { useUrlState } from "@/lib/useUrlState";

type View = { scale: number; units: UnitView };

function read(params: URLSearchParams): View {
  const scale = Number(params.get("scale"));
  return {
    scale: Number.isFinite(scale) && scale > 0 ? scale : 1,
    units: unitViews.find((v) => v.value === params.get("units"))?.value ?? "default",
  };
}

function write({ scale, units }: View) {
  const params = new URLSearchParams();
  if (scale !== 1) params.set("scale", String(scale));
  if (units !== "default") params.set("units", units);
  return params;
}

/** Scale and units live in the URL, so they survive a reload and carry over to cook mode. */
export function useView() {
  const [view, set] = useUrlState(read, write);
  const search = write(view).toString();
  return { ...view, set, search: search && `?${search}` };
}
