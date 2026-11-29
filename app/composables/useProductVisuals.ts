import type { Product } from '~/types/models'

export interface ProductVisual {
  shortLabel: string
  category: string
  image: string
  fallback: string
  badgeClass: string
  iconBgClass: string
  description: string
}

const fallbackSvgs: Record<string, string> = {
  '3 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23059669"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">LPG 3 kg (Melon)</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23A7F3D0">Distribusi Resmi Subsidi</text></svg>',
  '5,5 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23DB2777"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Bright Gas 5,5 kg</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23FBCFE8">Non-Subsidi Katup Ganda</text></svg>',
  '12 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23E11D48"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Bright Gas 12 kg</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23FECDD3">Kapasitas Besar UMKM</text></svg>'
}

const productVisuals: Record<string, ProductVisual> = {
  '3': {
    shortLabel: '3 KG',
    category: 'Subsidi',
    image: '/images/gas-3kg.jpg',
    fallback: fallbackSvgs['3 KG']!,
    badgeClass: 'badge-emerald',
    iconBgClass: 'badge-emerald-light',
    description: 'Tabung gas bersubsidi untuk rumah tangga, usaha mikro, dan mitra pengecer resmi terdaftar.'
  },
  '5.5': {
    shortLabel: '5,5 KG',
    category: 'Non-Subsidi',
    image: '/images/bright-gas-5-5kg.jpg',
    fallback: fallbackSvgs['5,5 KG']!,
    badgeClass: 'badge-pink',
    iconBgClass: 'badge-pink-light',
    description: 'Tabung gas praktis dengan teknologi katup ganda (Double Spindle Valve) yang lebih aman.'
  },
  '12': {
    shortLabel: '12 KG',
    category: 'Non-Subsidi',
    image: '/images/bright-gas-12kg.jpg',
    fallback: fallbackSvgs['12 KG']!,
    badgeClass: 'badge-rose',
    iconBgClass: 'badge-rose-light',
    description: 'Kapasitas besar untuk kebutuhan rumah tangga intensif dan pelaku UMKM kuliner.'
  }
}

const defaultVisual: ProductVisual = {
  shortLabel: 'LPG',
  category: 'Pangkalan',
  image: '',
  fallback: fallbackSvgs['3 KG']!,
  badgeClass: 'badge-emerald',
  iconBgClass: 'badge-emerald-light',
  description: 'Tabung gas LPG resmi pangkalan untuk kebutuhan mitra pengecer.'
}

export function useProductVisuals() {
  function getVisual(sizeKg: number): ProductVisual {
    return productVisuals[String(sizeKg)] || defaultVisual
  }

  function handleImageError(event: Event, product: Pick<Product, 'size_kg'>) {
    const target = event.target as HTMLImageElement | null
    if (!target || target.dataset.fallbackApplied) return
    target.dataset.fallbackApplied = 'true'
    target.src = getVisual(Number(product.size_kg)).fallback
  }

  return { getVisual, handleImageError }
}
