/**
 * 首页促销轮播。
 * 自动循环播放，左下角叠标题、副标题和按钮，图片下方用圆点表示当前项。
 *
 * 属性：
 * - banners 轮播列表，项为接口 data 元素，图片在 atom.image，唯一标识在 atom.id
 *
 * 事件：
 * - action 点击某一帧时触发，detail.item 为该帧的完整数据
 *
 * 空数组时仍保留轮播和圆点的高度，等数据到达后再挂载 swiper。
 */
Component({
  properties: {
    /** 轮播数据。空数组时只显示同尺寸占位。 */
    banners: {
      type: Array,
      value: [],
    },
  },
  data: {
    /** 当前帧下标，用来点亮对应圆点。 */
    current: 0,
  },
  methods: {
    /**
     * 轮播切换后同步圆点。
     * @param e swiper change 事件，detail.current 是新的下标
     */
    onChange(e: { detail: { current: number } }) {
      this.setData({ current: e.detail.current })
    },
    /**
     * 点击当前轮播卡片。
     * 用 data-index 取回对应项，再通过 action 事件交给页面。
     * @param e 点击事件，dataset.index 为轮播下标
     */
    onTap(e: WechatMiniprogram.TouchEvent) {
      const index = Number(e.currentTarget.dataset.index)
      const banners = this.properties.banners as Array<Record<string, unknown>>
      const item = banners[index]
      if (item) {
        this.triggerEvent('action', { item })
      }
    },
    /**
     * 图片加载失败时打出原因。真机上失败是静默的，控制台能看到域名或地址错误。
     * @param e image 的 error 事件，detail.errMsg 为失败原因
     */
    onImageError(e: { detail: { errMsg: string } }) {
      console.log('[promo-banner] image error', e.detail.errMsg)
    },
  },
})
