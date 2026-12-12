import { farmGoods, freshGoods, FLASH_SECONDS } from "../../data/home";
import { fetchBannerList, fetchCategoryInHome } from "../../services/api";
import { GoodsItem, HomeBanner, HomeCategory } from "../../types/home";
import { addCartCount, getCartCount } from "../../utils/cart";
import { isHomeBanner, isHomeCategory } from "../../utils/home";
import { resolveImage, toUploadDisplayUrl } from "../../utils/util";

/** 配送地址可选项，点击顶栏地址后在操作菜单中展示。 */
const LOCATIONS = ["杭州·西湖", "杭州·滨江", "杭州·余杭", "上海·浦东"];

/**
 * 首页。
 * 负责拼装导航、搜索、轮播、分类、今日鲜摘和农场直发，并处理这些模块抛出的事件。
 * 轮播来自 fetchBannerList，分类来自 fetchCategoryInHome，其余商品数据来自 data/home.ts，购物车件数来自本地存储。
 */
Component({
  data: {
    /** 当前配送地址，展示在顶栏左侧。 */
    location: "杭州·西湖",
    /** 顶部轮播，进入页面后由接口填充。 */
    banners: [] as HomeBanner[],
    /** 首页分类，进入页面后由接口填充。 */
    categories: [] as HomeCategory[],
    /** 今日鲜摘商品。 */
    freshGoods,
    /** 农场直发商品。 */
    farmGoods,
    /** 今日鲜摘倒计时的初始秒数。 */
    flashSeconds: FLASH_SECONDS,
    /** 底部购物车角标，页面显示时会按本地存储刷新。 */
    cartCount: 2,
  },
  pageLifetimes: {
    /**
     * 每次显示首页时同步购物车角标，并重新拉取轮播和分类。
     * 其他页面也可能改过件数，回到首页要用最新值。
     */
    show() {
      this.setData({ cartCount: getCartCount() });
      this.loadBanners();
      this.loadCategories();
    },
  },
  methods: {
    /**
     * 拉取首页轮播。
     * 请求失败时 request 已经提示，这里保持当前列表。
     */
    loadBanners() {
      fetchBannerList()
        .then((res: any) => {
          console.log(res);
          const source = Array.isArray(res) ? res : [];
          const pending: Array<Promise<HomeBanner>> = [];
          for (let i = 0; i < source.length; i++) {
            const item = source[i] as HomeBanner;
            if (!isHomeBanner(item)) {
              continue;
            }
            item.id = item.atom.id;
            item.atom.image = toUploadDisplayUrl(item.atom.image);
            pending.push(
              resolveImage(item.atom.image).then((src) => {
                item.atom.image = src;
                return item;
              }),
            );
          }
          return Promise.all(pending);
        })
        .then((list) => {
          this.setData({ banners: list || [] });
        })
        .catch(() => {});
    },
    /**
     * 拉取首页分类。
     * 列表直接用接口 data。图片和轮播一样：相对路径补上传地址，http 先下到本地再显示。
     * 图片地址整理完后，超过 8 条只保留前 8 条。
     * 请求失败时 request 已经提示，这里保持当前列表。
     */
    loadCategories() {
      fetchCategoryInHome()
        .then((res: any) => {
          const source = Array.isArray(res) ? res : [];
          const pending: Array<Promise<HomeCategory>> = [];
          for (let i = 0; i < source.length; i++) {
            const item = source[i] as HomeCategory;
            if (!isHomeCategory(item)) {
              continue;
            }
            item.id = item.atom.id;
            item.atom.image = toUploadDisplayUrl(item.atom.image);
            pending.push(
              resolveImage(item.atom.image).then((src) => {
                item.atom.image = src;
                return item;
              }),
            );
          }
          return Promise.all(pending);
        })
        .then((list) => {
          const categories = (list || []).slice(0, 8);
          this.setData({ categories });
        })
        .catch(() => {});
    },
    /**
     * 点击顶栏配送地址，弹出可选地址。
     * 用户取消菜单时不改地址；选中后只更新本页展示。
     */
    onLocationTap() {
      wx.showActionSheet({
        itemList: LOCATIONS,
        success: (res) => {
          const next = LOCATIONS[res.tapIndex];
          if (next) {
            this.setData({ location: next });
          }
        },
        fail() {
          return;
        },
      });
    },
    /**
     * 搜索框点击键盘搜索。
     * 去掉首尾空格后，空内容提示输入，有内容则提示正在搜索的关键词。
     * @param e search-bar 的 search 事件，detail.value 为输入内容
     */
    onSearch(e: WechatMiniprogram.CustomEvent<{ value: string }>) {
      const value = (e.detail.value || "").trim();
      if (!value) {
        wx.showToast({ title: "请输入想买的食材", icon: "none" });
        return;
      }
      wx.showToast({ title: `搜索「${value}」`, icon: "none" });
    },
    /**
     * 点击轮播卡片。
     * linkType 为 4 时把外链复制出来；不跳转或其他类型不做处理。
     * @param e promo-banner 的 action 事件，detail.item 为该帧数据
     */
    onBanner(e: WechatMiniprogram.CustomEvent<{ item: HomeBanner }>) {
      const { linkType, linkUrl } = e.detail.item.atom;
      if (linkType !== 4 || !linkUrl) {
        return;
      }
      wx.setClipboardData({ data: linkUrl });
    },
    /**
     * 点击分类入口，进入分类页并带上分类名。
     * @param e category-grid 的 select 事件，detail.item.atom.name 为分类名
     */
    onCategory(e: WechatMiniprogram.CustomEvent<{ item: HomeCategory }>) {
      const name = encodeURIComponent(e.detail.item.atom.name);
      wx.reLaunch({ url: `/pages/category/category?name=${name}` });
    },
    /**
     * 点击商品卡片，提示商品名和价格。
     * @param e fresh-pick 或 farm-direct 转发的 select 事件
     */
    onGoods(e: WechatMiniprogram.CustomEvent<{ item: GoodsItem }>) {
      const { item } = e.detail;
      wx.showToast({ title: `${item.name} ¥${item.price}`, icon: "none" });
    },
    /**
     * 点击农场商品的加号。
     * 本地件数加 1，同时刷新底部角标并提示已加入购物车。
     */
    onAdd() {
      const cartCount = addCartCount(1);
      this.setData({ cartCount });
      wx.showToast({ title: "已加入购物车", icon: "success" });
    },
    /**
     * 点击「农场直发」的查看全部。
     * 列表页尚未接入，先给出提示。
     */
    onMoreFarm() {
      wx.showToast({ title: "农场直发列表", icon: "none" });
    },
  },
});
