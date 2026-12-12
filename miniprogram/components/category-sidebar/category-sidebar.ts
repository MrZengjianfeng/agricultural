/**
 * 分类页左侧菜单。
 * 纵向铺满父级高度，选中项白底、绿字，并在左缘画一条短绿条。
 * 每项固定高度，分类超出一屏时在本列上下滚动。
 *
 * 属性：
 * - categories 菜单项，名称为 atom.name，唯一标识为 atom.id
 * - currentId 当前选中项的 atom.id，数字
 *
 * 事件：
 * - change 点中另一项时触发，detail.id 为分类 id，detail.name 为分类名。
 *   再次点中当前项不会触发。
 */
import { CategoryListItem } from "../../types/category";

Component({
  properties: {
    /** 左侧分类，顺序与设计稿一致。 */
    categories: {
      type: Array,
      value: [],
    },
    /** 当前高亮分类的 atom.id。用数字，避免传进来时被转成字符串。 */
    currentId: {
      type: Number,
      value: 0,
    },
  },
  methods: {
    /**
     * 切换分类。
     * 没有 id、或点的就是当前项时直接返回，避免右侧列表无意义刷新。
     * @param e 点击事件，dataset.id 为 atom.id
     */
    onTap(e: WechatMiniprogram.TouchEvent) {
      const id = Number(e.currentTarget.dataset.id)
      if (!Number.isFinite(id) || id === Number(this.properties.currentId)) {
        return
      }
      const categories = this.properties.categories as CategoryListItem[]
      const item = categories.find(
        (category) => Number(category.atom && category.atom.id) === id,
      )
      if (!item || !item.atom) {
        return
      }
      this.triggerEvent('change', { id, name: item.atom.name })
    },
  },
})
