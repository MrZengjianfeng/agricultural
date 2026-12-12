/** 商品点击提示所需的最少字段。 */
export interface GoodsItem {
  /** 商品名称。 */
  name: string;
  /** 现价，不带人民币符号。 */
  price: string;
}

/** /api/banner/getList 返回的 data[].atom。 */
export interface HomeBannerAtom {
  createId: number;
  createTime: string;
  endTime: string;
  id: number;
  image: string;
  isDelete: number;
  isDisabled: number;
  linkId: number | null;
  linkType: number;
  linkUrl: string | null;
  remark: string;
  sort: number;
  startTime: string;
  updateId: number;
  updateTime: string;
}

/** /api/banner/getList 返回的 data 项。 */
export interface HomeBanner {
  /** 轮播唯一键，取 atom.id，给 wx:key 用。 */
  id: number;
  atom: HomeBannerAtom;
  createName: string;
  isDeleteName: string;
  isDisabledName: string;
  linkTypeName: string;
  updateName: string;
}

/** /api/category/getCategoryInHome 返回的 data[].atom。 */
export interface HomeCategoryAtom {
  createId: number;
  createTime: string;
  id: number;
  image: string;
  isDisabled: number;
  isHome: number;
  name: string;
  sort: number;
  updateId: number;
  updateTime: string;
}

/** /api/category/getCategoryInHome 返回的 data 项。 */
export interface HomeCategory {
  /** 分类唯一键，取 atom.id，给 wx:key 用。 */
  id: number;
  atom: HomeCategoryAtom;
  createName: string;
  isDisabledName: string;
  isHomeName: string;
  updateName: string;
}
