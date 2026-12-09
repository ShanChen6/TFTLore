import { getSet, getSetIndex } from "@/lib/data";
import { buildCompViews, getComps } from "@/lib/comps";

// JSON tĩnh sinh lúc build: /api/sets/<id>/comps/<phần>. Ba phần nặng của tab Đội hình (vài MB) không nhúng
// vào trang nữa mà tải riêng khi người chơi mở đúng tab, nên trang mùa nhẹ và chuyển trang nhanh.
export const dynamic = "force-static";
export const dynamicParams = false;

const PARTS = ["ladder", "smeech-trait", "collab"];

export function generateStaticParams() {
  return getSetIndex()
    .filter((s) => getComps(s.id))
    .flatMap((s) => PARTS.map((part) => ({ setId: s.id, part })));
}

export async function GET(_req: Request, { params }: { params: Promise<{ setId: string; part: string }> }) {
  const { setId, part } = await params;
  const set = getSet(setId);
  const data = getComps(setId);
  if (!set || !data) return Response.json({ error: "not found" }, { status: 404 });
  if (part === "collab") return Response.json(data.collabComps ?? []);
  const views = buildCompViews(set, data);
  if (part === "ladder") return Response.json(views.ladderViews);
  if (part === "smeech-trait") return Response.json(views.smeechTraitViews);
  return Response.json({ error: "not found" }, { status: 404 });
}
