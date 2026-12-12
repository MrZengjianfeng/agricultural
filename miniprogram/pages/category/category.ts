import navLayout from "../../behaviors/nav-layout";
import { BASE_URL } from "../../config/env";
import { fetchCategoryList, fetchGoodsCursorPage } from "../../services/api";
import { addCartCount } from "../../utils/cart";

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

/** /api/groupInfo/getGoodsCursorPage 返回的 data.list[].goods 项。 */
interface GoodsCursorItem {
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
interface GoodsCursorGroup {
  goods: GoodsCursorItem[];
  id: number;
  name: string;
}

/** 商品点击提示所需的字段。 */
interface GoodsBrief {
  /** 商品名称。 */
  name: string;
  /** 现价，不带人民币符号。 */
  price: string | number;
}

/** 上传文件的访问地址：BASE_URL + /api/uploads/ + 相对路径。已经是 http(s) 的原样返回。 */
function toUploadDisplayUrl(url: string): string {
  const path = (url || "").trim();
  if (!path || /^https?:\/\//i.test(path)) {
    return path;
  }
  const base = BASE_URL.trim().replace(/\/$/, "");
  return `${base}/api/uploads/${path.replace(/^\//, "")}`;
}

/**
 * 真机 image 不加载未配置 downloadFile 域名的 http 地址。
 * 先下到临时文件，再用本地路径显示。https 原样返回；下载失败时仍用原地址。
 */
function resolveGoodsImage(url: string): Promise<string> {
  if (!/^http:\/\//i.test(url)) {
    return Promise.resolve(url);
  }
  return new Promise((resolve) => {
    wx.downloadFile({
      url,
      success(res) {
        if (res.statusCode === 200 && res.tempFilePath) {
          resolve(res.tempFilePath);
          return;
        }
        resolve(url);
      },
      fail() {
        resolve(url);
      },
    });
  });
}

/** 游标分页的 data。request 已拆掉 code/msg，这里只取 cursor、list、hasMore。 */
interface GoodsCursorPage {
  cursor: string | number | undefined | any;
  list: GoodsCursorGroup[];
  hasMore: boolean;
}

/** 从 data.list 取出分组。不是数组时当作空分组。 */
function readGoodsGroups(list: unknown): GoodsCursorGroup[] {
  return Array.isArray(list) ? (list as GoodsCursorGroup[]) : [];
}

/** 按接口字段取 nextCursor、list、hasMore。 */
function readGoodsCursorPage(res: unknown): GoodsCursorPage {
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
function mergeGoodsGroups(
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
function attachGoodsImages(
  groups: GoodsCursorGroup[],
): Promise<GoodsCursorGroup[]> {
  const pending: Array<Promise<void>> = [];
  groups.forEach((group) => {
    const goods = Array.isArray(group.goods) ? group.goods : [];
    group.goods = goods;
    goods.forEach((item) => {
      const display = toUploadDisplayUrl(item.coverImage || "");
      pending.push(
        resolveGoodsImage(display).then((src) => {
          item.coverImage = src;
        }),
      );
    });
  });
  return Promise.all(pending).then(() => groups);
}

/**
 * 分类页。
 * 顶栏标题、搜索、左侧菜单、右侧商品和底部导航拼在这一页。
 * 左侧分类来自分类列表，右侧分组来自商品游标分页的 list。
 * 右侧滑到底时用当前 page、pageSize、cursor 继续请求，把下一页按分组 id 并进已有列表。
 * 右侧下拉时回到第 1 页并清空 cursor，用本次 list 替换当前分组。
 */
Component({
  behaviors: [navLayout],
  data: {
    /** 左侧分类，直接使用分类列表接口返回的 data。 */
    categories: [] as CategoryListItem[],
    /** 当前选中的分类 id。未选中时为空，选中后为 atom.id。 */
    currentId: null as number | null,
    /** 右侧分组，使用商品游标分页接口返回的 list。 */
    groups: [] as GoodsCursorGroup[],
    /** 右侧滚动定位的节点 id，切换分类时用来回到列表顶部。 */
    anchor: "",
    /** 商品游标分页的页码，从 1 开始，成功后再加 1。 */
    page: 1,
    /** 每页条数，和 cursor 一起传给商品分页接口。 */
    pageSize: 10,
    /** 下一页游标。首次和切换分类时为空，之后用接口返回的 cursor。 */
    cursor: undefined as string | number | undefined,
    /** 右侧商品请求进行中，避免上拉连发。 */
    loading: false,
    /** 接口返回的 hasMore。为 true 时右侧还能上拉。 */
    hasMore: false,
    /** 右侧下拉刷新进行中。为 true 时保持刷新动画，结束后置回 false。 */
    refreshing: false,
  },
  methods: {
    /**
     * 进入分类页时拉取左侧分类。
     * 分类返回后按第一项的 atom.id 加载右侧分组。
     * @param query 页面查询参数
     */
    onLoad(query: Record<string, string | undefined>) {
      this.loadCategories(null);
    },
    /**
     * 点击左侧分类。
     * 选中项的 atom.id 写入 currentId，并按这个分类重新拉右侧分组。
     * @param e category-sidebar 的 change 事件，detail.id 为 atom.id
     */
    onCategoryChange(e: WechatMiniprogram.CustomEvent<{ id: number }>) {
      const selectId = Number(e.detail.id);
      if (!Number.isFinite(selectId)) {
        return;
      }
      // prettier-ignore
      this.setData({
        currentId: selectId,
        groups: [],
        anchor: "",
        page: 1,
        cursor: undefined,
        hasMore: false,
        loading: true,
        refreshing: false,
      },()=>{
        this.loadGoods();
      });
    },
    /**
     * 拉取左侧分类。
     * nameLike 用搜索框内容，空字符串表示不过滤名称。
     * isDisabled、isDelete 固定传 0。列表原样写入 categories，currentId 取第一项的 atom.id。
     * 有选中分类时，接着按该 id 拉右侧分组。
     * 请求失败时 request 已经提示，这里保持当前列表。
     * @param nameLike 分类名称关键字
     */
    loadCategories(nameLike: string | null) {
      this.setData({
        groups: [],
        anchor: "",
        page: 1,
        cursor: undefined,
        hasMore: false,
        loading: true,
        refreshing: false,
      });
      // prettier-ignore
      fetchCategoryList({
        nameLike,
        isDisabled: 0,
        isDelete: 0,
      }).then((res: unknown) => {
          const categories: CategoryListItem[] = Array.isArray(res) ? res : [];
          const first = categories[0];
          const currentId = first && first.atom ? first.atom.id : null;
          this.setData({
            categories,
            currentId,
          });
          this.loadGoods();
        }).catch(() => {});
    },
    /**
     * 用外面组好的参数请求右侧分组，这里只处理返回数据。
     * 返回取 data.cursor、data.list、data.hasMore。cursor 留给下一页，list 作为分组。
     * 下拉刷新时用本次 list 替换 groups，上拉加载仍按分组 id 拼接。
     * 已有这个 id，就把本次 goods 接到该组后面；没有就新增一组。
     * hasMore 为 false 时不再上拉。
     * 封面先补上传地址，http 再下到本地后显示。
     * 分类已经切走时丢掉这次结果。请求失败时 request 已经提示。
     * @param params categoryId、page、pageSize、cursor
     */
    loadGoods() {
      let params = {
        categoryId: this.data.currentId,
        page: this.data.page,
        pageSize: this.data.pageSize,
        cursor: this.data.cursor || undefined,
      };
      fetchGoodsCursorPage(params)
        .then((res: unknown) => {
          if (Number(this.data.currentId) !== params.categoryId) {
            return {
              list: [],
              cursor: undefined,
              hasMore: false,
            };
          }
          const pageData = readGoodsCursorPage(res);
          return attachGoodsImages(pageData.list).then((list) => ({
            list,
            cursor: pageData.cursor || undefined,
            hasMore: pageData.hasMore,
          }));
        })
        .then((payload) => {
          // prettier-ignore
          const groups = this.data.refreshing ? payload.list || [] : mergeGoodsGroups(this.data.groups, payload.list || []);
          this.setData({
            groups,
            cursor: payload.cursor || undefined,
            hasMore: payload.hasMore,
            loading: false,
            refreshing: false,
          });
        })
        .catch(() => {
          this.setData({ loading: false, refreshing: false });
        });
    },
    /**
     * 右侧列表滑到底，用下一页的 page、当前 pageSize 和 cursor 再请求。
     * 首次进入仍由 loadGoods 用 page 1 拉取。这里先把 page 加 1，再交给 loadGoods。
     */
    onLoadMore() {
      const categoryId = Number(this.data.currentId);
      // prettier-ignore
      if (!Number.isFinite(categoryId) || this.data.loading || this.data.refreshing || !this.data.hasMore) {
        return;
      }
      // prettier-ignore
      this.setData({
        loading: true,
        page: this.data.page + 1,
      },() => { 
        this.loadGoods();
      });
    },
    /**
     * 右侧下拉刷新。
     * 页码回到 1，cursor 清成空字符串，再按当前分类请求第一页。
     * setData 会忽略 undefined，空字符串才能把上一页游标清掉；请求时再当成没有 cursor。
     * 返回的 list 替换当前分组，不和已加载的后续页拼接。
     * 刷新动画保持到这次请求结束。
     */
    onRefresh() {
      const categoryId = Number(this.data.currentId);
      // prettier-ignore
      if (!Number.isFinite(categoryId)) {
         // prettier-ignore
        this.setData({ 
          refreshing: true
         }, () => {
          this.setData({ refreshing: false });
        });
        return;
      }
      if (this.data.refreshing) {
        return;
      }
      // prettier-ignore
      this.setData({
          refreshing: true,
          loading: true,
          page: 1,
          cursor: "",
        },() => {
          this.loadGoods();
        },
      );
    },
    /**
     * 搜索分类。
     * 关键字作为 nameLike 重新请求左侧分类，右侧分组跟着新的选中分类刷新。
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
     * 本地件数加 1。
     */
    onAdd() {
      addCartCount(1);
      wx.showToast({ title: "已加入购物车", icon: "success" });
    },
  },
});
