import { IconBook, IconBus, IconDeviceGamepad2, IconHome, IconPackage, IconToolsKitchen2 } from '@tabler/icons-react'
import type { Category } from '../../api/types'

const icons = { food: IconToolsKitchen2, home: IconHome, bus: IconBus, book: IconBook, game: IconDeviceGamepad2, other: IconPackage }

export function CategoryBadge({ category }: { category: Pick<Category, 'icon' | 'color'> }) {
  const Icon = icons[category.icon]
  return <span className="badge" data-tone={category.color}><Icon size={18} aria-hidden /></span>
}
