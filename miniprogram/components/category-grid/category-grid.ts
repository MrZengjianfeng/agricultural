/**
 * 首页分类八宫格。
 * 固定四列，图标为圆形图片，下方是分类名。
 *
 * 属性：
 * - categories 分类列表，项为接口 data 元素，名称在 atom.name，图片在 atom.image，唯一标识在 atom.id
 *
 * 事件：
 * - select 点击某个分类时触发，detail.item 为该分类
 */
Component({
  properties: {
    /** 分类入口数据，按展示顺序排列。 */
    categories: {
      type: Array,
      value: [],
    },
  },
  methods: {
    /**
     * 点击一个分类图标。
     * @param e 点击事件，dataset.index 为分类在列表中的下标
     */
    onTap(e: WechatMiniprogram.TouchEvent) {
      const index = Number(e.currentTarget.dataset.index)
      const categories = this.properties.categories as Array<Record<string, string>>
      const item = categories[index]
      if (item) {
        this.triggerEvent('select', { item })
      }
    },
    /**
     * 图片加载失败时打出原因。真机上失败是静默的，控制台能看到域名或地址错误。
     * @param e image 的 error 事件，detail.errMsg 为失败原因
     */
    onImageError(e: { detail: { errMsg: string } }) {
      console.log('[category-grid] image error', e.detail.errMsg)
    },
  },
})
