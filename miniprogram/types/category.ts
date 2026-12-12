/** /api/category/getList 返回的 data[].atom。 */
export interface CategoryListAtom {
  createId: number;
  createTime: string;
  id: number;
  image: string;
  isDelete: number;
  isDisabled: number;
  isHome: number;
  name: string;
  sort: number;
  updateId: number;
  updateTime: string;
}

/**
 * /api/category/getList 返回的 data 项。
 * request 已拆掉 code/msg，页面拿到的就是这个数组，不再改成旧的 id、name。
 */
export interface CategoryListItem {
  atom: CategoryListAtom;
  isDeleteName: string;
  isDisabledName: string;
  isHomeName: string;
}

/** /api/groupInfo/getGoodsCursorPage 返回的 data.list[].goods 项。 */
export interface GoodsCursorItem {
  badge: string;
  coverImage: string;
  id: number;
  marketPrice: number;
  name: string;
  origin: string;
  price: number;
  subtitle: string;
}

/** /api/groupInfo/getGoodsCursorPage 返回的 data.list 项，右侧一组商品。 */
export interface GoodsCursorGroup {
  goods: GoodsCursorItem[];
  id: number;
  name: string;
}

/** 商品点击提示所需的字段。 */
export interface GoodsBrief {
  /** 商品名称。 */
  name: string;
  /** 现价，不带人民币符号。 */
  price: string | number;
}

/** 游标分页的 data。request 已拆掉 code/msg，这里只取 cursor、list、hasMore。 */
export interface GoodsCursorPage {
  cursor: string | number | undefined | any;
  list: GoodsCursorGroup[];
  hasMore: boolean;
}
