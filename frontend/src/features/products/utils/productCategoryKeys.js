export function categoryKeyToSlug(categoryKey) {
  return String(categoryKey).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
}

export function categorySlugToKey(categorySlug) {
  return String(categorySlug).replace(/_([a-z0-9])/g, (_, character) => character.toUpperCase())
}

export function categoryKeyToProductType(categoryKey) {
  return categoryKeyToSlug(categoryKey).toUpperCase()
}

export function productTypeToCategoryKey(productType) {
  return categorySlugToKey(String(productType).toLowerCase())
}

export function categorySlugToTarget(categorySlug) {
  if (categorySlug === 'other') return '/contact?type=other-product#contact-form'
  return `/products?category=${encodeURIComponent(categorySlug)}`
}
