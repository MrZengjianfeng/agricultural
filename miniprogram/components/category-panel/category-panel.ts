/**
 * 分类页右侧商品区。
 * 白底纵向滚动，按分组展示标题和商品行。分组数据由页面算好后传入，
 * 组件只负责展示，以及把卡片点击、加号点击原样转发给页面。
 *
 * 属性：
 * - groups 分组列表，每组含 id、name、goods
 * - anchor 要滚到的节点 id。页面切换分类时先清空再写入，才能重复滚回顶部
 * - loading 正在请求商品
 * - hasMore 接口返回的 hasMore，为 true 时还能上拉
 * - refreshing 页面正在刷新。变回 false 时收起下拉动画
 *
 * 事件：
 * - select 点击商品行时触发，detail.item 为该商品
 * - add 点击加号时触发，detail.item 为该商品
 * - loadmore 列表滚到底时触发，页面据此请求下一页
 * - refresh 下拉刷新时触发，页面据此回到第一页重新请求
 */
Component({
  properties: {
    /** 当前要展示的分组。为空时显示空态，而不是空白。 */
    groups: {
      type: Array,
      value: [],
    },
    /** scroll-into-view 的目标 id，对应某个分组节点的 id。 */
    anchor: {
      type: String,
      value: '',
    },
    /** 页面正在请求商品。 */
    loading: {
      type: Boolean,
      value: false,
    },
    /** 为 true 时底部显示「上拉加载更多」，否则显示「没有更多了」。 */
    hasMore: {
      type: Boolean,
      value: false,
    },
    /** 页面正在刷新。变回 false 时收起下拉动画。 */
    refreshing: {
      type: Boolean,
      value: false,
    },
  },
  data: {
    /** 下拉刷新动画。在刷新回调里立刻打开，避免松手后马上回弹。 */
    triggered: false,
  },
  observers: {
    /**
     * 页面刷新结束时收起动画。
     * @param refreshing 页面是否还在刷新
     */
    refreshing(refreshing: boolean) {
      if (!refreshing && this.data.triggered) {
        this.setData({ triggered: false });
      }
    },
  },
  methods: {
    /**
     * 转发商品行点击。
     * @param e category-sku 的 select 事件，detail.item 为商品
     */
    onSelect(e: WechatMiniprogram.CustomEvent) {
      this.triggerEvent('select', e.detail)
    },
    /**
     * 转发加号点击。
     * @param e category-sku 的 add 事件，detail.item 为商品
     */
    onAdd(e: WechatMiniprogram.CustomEvent) {
      this.triggerEvent('add', e.detail)
    },
    /**
     * 列表滚到底，交给页面拉下一页。
     */
    onScrollToLower() {
      this.triggerEvent('loadmore')
    },
    /**
     * 下拉刷新。先打开动画，再交给页面回到第一页重新请求。
     * 动画在页面把 refreshing 置回 false 后收起。
     */
    onRefresh() {
      if (this.data.triggered) {
        return
      }
      this.setData({ triggered: true })
      this.triggerEvent('refresh')
    },
  },
})
