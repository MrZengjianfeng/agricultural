/**
 * 首页分类八宫格。
 * 固定四列、固定 8 格，有图时图标用页面统一圆角，下方是分类名。
 * 数据不足 8 条或尚未返回时，空格仍占位，高度保持两行。
 *
 * 属性：
 * - categories 分类列表，项为接口 data 元素，名称在 atom.name，图片在 atom.image，唯一标识在 atom.id
 *
 * 事件：
 * - select 点击某个分类时触发，detail.item 为该分类
 */

/** 首页八宫格固定格数。不足时用空位补齐。 */
const SLOT_COUNT = 8

/** 先铺 8 个空位，首屏就按两行高度占住。 */
function emptySlots() {
  const slots: Array<Record<string, unknown> | null> = []
  for (let i = 0; i < SLOT_COUNT; i++) {
    slots.push(null)
  }
  return slots
}

Component({
  properties: {
    /** 分类入口数据，按展示顺序排列。 */
    categories: {
      type: Array,
      value: [],
    },
  },
  data: {
    /** 固定 8 格。有数据的格子放分类，其余为 null。 */
    slots: emptySlots(),
  },
  observers: {
    /**
     * 把分类填进固定 8 格。超出的丢掉，不足的留空。
     * @param list 页面传入的分类列表
     */
    categories(list: Array<Record<string, unknown>>) {
      const source = Array.isArray(list) ? list : []
      const slots = emptySlots()
      const count = source.length < SLOT_COUNT ? source.length : SLOT_COUNT
      for (let i = 0; i < count; i++) {
        slots[i] = source[i]
      }
      this.setData({ slots })
    },
  },
  methods: {
    /**
     * 点击一个分类图标。空位不处理。
     * @param e 点击事件，dataset.index 为分类在列表中的下标
     */
    onTap(e: WechatMiniprogram.TouchEvent) {
      const index = Number(e.currentTarget.dataset.index)
      const categories = this.properties.categories as Array<Record<string, unknown>>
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
