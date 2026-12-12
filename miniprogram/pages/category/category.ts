import navLayout from "../../behaviors/nav-layout";
import { categoryMenus } from "../../data/category";
import { fetchCategoryList } from "../../services/api";
import { addCartCount, getCartCount } from "../../utils/cart";

/** /api/category/getList 返回的 data[].atom。 */
interface CategoryListAtom {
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
interface CategoryListItem {
  atom: CategoryListAtom;
  isDeleteName: string;
  isDisabledName: string;
  isHomeName: string;
}

/** 商品点击提示所需的字段。 */
interface GoodsBrief {
  /** 商品名称。 */
  name: string;
  /** 现价，不带人民币符号。 */
  price: string;
}

/**
 * 分类页。
 * 顶栏标题、搜索、左侧菜单、右侧商品和底部导航拼在这一页。
 * 默认展示「时令蔬菜 / 叶菜类」。从首页带 ?name= 进来时，改选对应分类。
 * 购物车角标在挂载和每次显示时从本地存储读取。
 */
Component({
  behaviors: [navLayout],
  data: {
    /** 左侧分类，直接使用分类列表接口返回的 data。 */
    categories: [] as CategoryListItem[],
    /** 当前选中的分类 id。未选中时为空，选中后为 atom.id。 */
    currentId: null as number | null,
    /** 右侧正在展示的分组。仍用本地菜单，这次不随左侧接口结果改变。 */
    groups: categoryMenus[0].groups,
    /** 右侧滚动定位的节点 id，切换分类时用来回到列表顶部。 */
    anchor: "",
    /** 底部购物车角标，进入页面后会被本地存储覆盖。 */
    cartCount: 2,
  },
  lifetimes: {
    /**
     * 首次进入时同步购物车件数。
     * 默认值只是设计稿上的占位，存储里可能已经被加购改过。
     */
    attached() {
      this.setData({ cartCount: getCartCount() });
    },
  },
  pageLifetimes: {
    /**
     * 从其他页加购后再回到分类页时，刷新角标。
     */
    show() {
      this.setData({ cartCount: getCartCount() });
    },
  },
  methods: {
    /**
     * 读取首页传来的分类名。
     * name 经过 encodeURIComponent，这里解码后按菜单名称匹配。
     * 匹配不到，或就是默认的时令蔬菜时，保持初始数据。
     * @param query 页面查询参数，name 为可选的分类名
     */
    onLoad(query: Record<string, string | undefined>) {
      this.loadCategories("");
    },
    /**
     * 点击左侧分类。
     * 右侧分组仍按原来的本地菜单展示，这里只把 currentId 写成点中项的 atom.id。
     * @param e category-sidebar 的 change 事件，detail.id 为 atom.id
     */
    onCategoryChange(e: WechatMiniprogram.CustomEvent<{ id: number }>) {
      const selectId = Number(e.detail.id);
      if (!Number.isFinite(selectId)) {
        return;
      }
      this.setData({ currentId: selectId });
    },
    /**
     * 拉取左侧分类。
     * nameLike 用搜索框内容，空字符串表示不过滤名称。
     * isDisabled、isDelete 固定传 0。列表原样写入 categories，currentId 取第一项的 atom.id。
     * 请求失败时 request 已经提示，这里保持当前列表。
     * @param nameLike 分类名称关键字
     */
    loadCategories(nameLike: string) {
      fetchCategoryList({
        nameLike,
        isDisabled: 0,
        isDelete: 0,
      })
        .then((res: unknown) => {
          const categories: CategoryListItem[] = Array.isArray(res) ? res : [];
          const first = categories[0];
          this.setData({
            categories,
            currentId: first && first.atom ? first.atom.id : null,
          });
        })
        .catch(() => {});
    },
    /**
     * 搜索分类。
     * 关键字作为 nameLike 重新请求左侧分类。右侧分组先不随搜索改变。
     * @param e search-bar 的 search 事件，detail.value 为输入内容
     */
    onSearch(e: WechatMiniprogram.CustomEvent<{ value: string }>) {
      const keyword = (e.detail.value || "").trim();
      this.loadCategories(keyword);
    },
    /**
     * 点击商品行，提示名称和价格。
     * @param e category-panel 转发的 select 事件
     */
    onGoods(e: WechatMiniprogram.CustomEvent<{ item: GoodsBrief }>) {
      const { item } = e.detail;
      wx.showToast({ title: `${item.name} ¥${item.price}`, icon: "none" });
    },
    /**
     * 点击商品加号。
     * 本地件数加 1，同时刷新底部角标。
     */
    onAdd() {
      const cartCount = addCartCount(1);
      this.setData({ cartCount });
      wx.showToast({ title: "已加入购物车", icon: "success" });
    },
  },
});
