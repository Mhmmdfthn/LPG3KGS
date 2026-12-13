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
  '12 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23E11D48"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Bright Gas 12 kg</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23FECDD3">Kapasitas Besar UMKM</text></svg>',
  KOMPOR: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23EA580C"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Kompor Gas</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23FED7AA">Peralatan Dapur Pangkalan</text></svg>',
  REGULATOR: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%230F766E"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Regulator LPG</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%2399F6E4">Aksesoris Tabung Gas</text></svg>',
  AKSESORIS: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23374151"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Aksesoris LPG</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23D1D5DB">Peralatan Pendukung Tabung</text></svg>'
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

const defaultAccessoryVisual: ProductVisual = {
  shortLabel: 'Aksesoris',
  category: 'Aksesoris',
  image: '',
  fallback: fallbackSvgs.AKSESORIS!,
  badgeClass: 'badge-emerald',
  iconBgClass: 'badge-emerald-light',
  description: 'Peralatan pendukung tabung LPG yang dijual resmi oleh pangkalan.'
}

const accessoryVisuals: Record<string, ProductVisual> = {
  kompor: {
    shortLabel: 'Kompor',
    category: 'Aksesoris',
    image: '',
    fallback: fallbackSvgs.KOMPOR!,
    badgeClass: 'badge-emerald',
    iconBgClass: 'badge-emerald-light',
    description: 'Kompor gas untuk kebutuhan rumah tangga dan usaha mitra pengecer.'
  },
  regulator: {
    shortLabel: 'Regulator',
    category: 'Aksesoris',
    image: '',
    fallback: fallbackSvgs.REGULATOR!,
    badgeClass: 'badge-emerald',
    iconBgClass: 'badge-emerald-light',
    description: 'Regulator LPG pengatur tekanan gas yang aman untuk tabung melon maupun Bright Gas.'
  }
}

export function useProductVisuals() {
  /** sizeKg null = aksesoris (kompor/regulator), visual dipilih dari nama produk. */
  function getVisual(sizeKg: number | null | undefined, name = '', customImage?: string | null): ProductVisual {
    const base = sizeKg === null || sizeKg === undefined
      ? (() => { const normalized = name.toLowerCase(); if (normalized.includes('kompor')) return accessoryVisuals.kompor!; if (normalized.includes('regulator')) return accessoryVisuals.regulator!; return defaultAccessoryVisual })()
      : productVisuals[String(sizeKg)] || defaultVisual
    return customImage ? { ...base, image: customImage } : base
  }

  function handleImageError(event: Event, product: Pick<Product, 'size_kg' | 'name'>) {
    const target = event.target as HTMLImageElement | null
    if (!target || target.dataset.fallbackApplied) return
    target.dataset.fallbackApplied = 'true'
    target.src = getVisual(product.size_kg, product.name).fallback
  }

  return { getVisual, handleImageError }
}
