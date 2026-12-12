import { GoodsCursorGroup, GoodsCursorPage } from "../types/category";
import { resolveImage, toUploadDisplayUrl } from "./util";

/** 从 data.list 取出分组。不是数组时当作空分组。 */
function readGoodsGroups(list: unknown): GoodsCursorGroup[] {
  return Array.isArray(list) ? (list as GoodsCursorGroup[]) : [];
}

/** 按接口字段取 nextCursor、list、hasMore。 */
export function readGoodsCursorPage(res: unknown): GoodsCursorPage {
  if (!res || typeof res !== "object") {
    return { cursor: undefined, list: [], hasMore: false };
  }
  const body = res as {
    nextCursor?: unknown;
    list?: unknown;
    hasMore?: unknown;
  };
  const cursor = body.nextCursor;
  return {
    cursor: cursor,
    list: readGoodsGroups(body.list),
    hasMore: body.hasMore === true,
  };
}

/**
 * 按 list 里的分组 id 拼接。
 * 已有这个 id，就把本次 goods 接到该组后面；没有就新增一组。
 */
export function mergeGoodsGroups(
  current: GoodsCursorGroup[],
  incoming: GoodsCursorGroup[],
): GoodsCursorGroup[] {
  const next = current.slice();
  incoming.forEach((group) => {
    const goods = Array.isArray(group.goods) ? group.goods : [];
    const index = next.findIndex((item) => item.id === group.id);
    if (index < 0) {
      next.push({ ...group, goods: goods.slice() });
      return;
    }
    const prev = next[index];
    const prevGoods = Array.isArray(prev.goods) ? prev.goods : [];
    next[index] = {
      ...prev,
      goods: prevGoods.concat(goods),
    };
  });
  return next;
}

/** 把分组里的封面换成可显示地址，再交给页面 setData。 */
export function attachGoodsImages(
  groups: GoodsCursorGroup[],
): Promise<GoodsCursorGroup[]> {
  const pending: Array<Promise<void>> = [];
  groups.forEach((group) => {
    const goods = Array.isArray(group.goods) ? group.goods : [];
    group.goods = goods;
    goods.forEach((item) => {
      const display = toUploadDisplayUrl(item.coverImage || "");
      pending.push(
        resolveImage(display).then((src) => {
          item.coverImage = src;
        }),
      );
    });
  });
  return Promise.all(pending).then(() => groups);
}
