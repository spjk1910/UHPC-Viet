async function getLocaleProducts(locale, signal) {
  const pageSize = 100
  const fetchPage = async (page) => {
    const response = await fetch(
      `/api/products?locale=${locale}&page=${page}&size=${pageSize}`,
      { signal },
    )
    if (!response.ok) throw new Error('Unable to load products')
    return response.json()
  }

  const firstPage = await fetchPage(0)
  if (!Array.isArray(firstPage.content)) {
    throw new Error('Unable to load products')
  }
  const pages = [firstPage]
  for (let startPage = 1; startPage < firstPage.totalPages; startPage += 4) {
    const batch = await Promise.all(
      Array.from(
        { length: Math.min(4, firstPage.totalPages - startPage) },
        (_, index) => fetchPage(startPage + index),
      ),
    )
    pages.push(...batch)
  }
  const products = pages.flatMap((page) => page.content ?? [])
  return products
}

export async function getProductNavigation(locale, signal) {
  const alternateLocale = locale === 'en' ? 'vi' : 'en'
  const [products, alternateProducts] = await Promise.all([
    getLocaleProducts(locale, signal),
    getLocaleProducts(alternateLocale, signal),
  ])
  const alternateBySlug = new Map(alternateProducts.map((product) => [product.slug, product]))
  const localizedProducts = products.map((product) => {
    const alternate = alternateBySlug.get(product.slug)
    return {
      ...product,
      categorySlug: product.productType,
      searchModelNames: (product.models ?? [])
        .flatMap((model) => Object.values(model.productName ?? {})),
      searchTranslations: [
        alternate?.name,
        alternate?.shortDescription,
        alternate?.description,
        alternate?.guide,
        ...(alternate?.models ?? []).flatMap((model) => Object.values(model.productName ?? {})),
      ].filter(Boolean),
    }
  })
  const categories = [...new Set(localizedProducts.map((product) => product.productType))]
    .map((slug) => ({
      id: slug,
      slug,
      name: slug,
      products: localizedProducts.filter((product) => product.productType === slug),
    }))

  return { categories, products: localizedProducts }
}
