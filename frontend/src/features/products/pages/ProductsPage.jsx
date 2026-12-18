import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import useProductCatalog from '../hooks/useProductCatalog'
import ProductCard from '../components/ProductCard'
import SearchIcon from '../../../assets/icons/SearchIcon'
import { highlightSearchMatches, normalizeSearchText } from '../utils/productSearch'
import { categorySlugToTarget, productTypeToCategoryKey } from '../utils/productCategoryKeys'
import ImagePlaceholder from '../../../shared/components/ImagePlaceholder/ImagePlaceholder'
import { useContentImages } from '../../contentImages/ContentImagesContext'

const PRODUCTS_PER_PAGE = 12

function ProductsPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { images } = useContentImages()
  const { categories, products, isLoading, error } = useProductCatalog()
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1)
  const searchTerm = searchParams.get('search') ?? ''
  const selectedCategory = searchParams.get('category') ?? ''
  const requestedPage = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)

  const indexedProducts = useMemo(() => products.map((product) => ({
    product,
    searchText: normalizeSearchText([
      product.name,
      product.shortDescription,
      product.description,
      product.guide,
      product.categoryName,
      product.searchCategoryName,
      product.categorySlug,
      ...(product.searchModelNames ?? []),
      ...(product.searchTranslations ?? []),
    ].flat().join(' ')),
  })), [products])

  const visibleProducts = useMemo(() => {
    const searchTerms = normalizeSearchText(searchTerm).trim().split(/\s+/).filter(Boolean)

    return indexedProducts
      .filter(({ product, searchText }) => {
        const matchesCategory = !selectedCategory || product.categorySlug === selectedCategory
        const matchesSearch = searchTerms.every((term) => searchText.includes(term))

        return matchesCategory && matchesSearch
      })
      .map(({ product }) => product)
  }, [indexedProducts, searchTerm, selectedCategory])
  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / PRODUCTS_PER_PAGE))
  const currentPage = Math.min(requestedPage, totalPages)
  const firstVisiblePage = Math.min(
    Math.max(1, currentPage - 2),
    Math.max(1, totalPages - 4),
  )
  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) => firstVisiblePage + index,
  )
  const pageProducts = visibleProducts.slice(
    (currentPage - 1) * PRODUCTS_PER_PAGE,
    currentPage * PRODUCTS_PER_PAGE,
  )

  const suggestions = useMemo(() => {
    const searchTerms = normalizeSearchText(searchTerm).trim().split(/\s+/).filter(Boolean)
    if (!searchTerms.length) return []

    return indexedProducts
      .filter(({ product, searchText }) => (
        (!selectedCategory || product.categorySlug === selectedCategory)
        && searchTerms.every((term) => searchText.includes(term))
      ))
      .map(({ product }) => product)
  }, [indexedProducts, searchTerm, selectedCategory])

  const openProduct = (product) => {
    setSuggestionsOpen(false)
    navigate(`/products/${product.slug}`)
  }

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Escape') {
      setSuggestionsOpen(false)
      setActiveSuggestionIndex(-1)
      return
    }
    if (!suggestionsOpen || suggestions.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveSuggestionIndex((index) => (index + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveSuggestionIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1))
    } else if (event.key === 'Enter' && activeSuggestionIndex >= 0) {
      event.preventDefault()
      openProduct(suggestions[activeSuggestionIndex])
    }
  }

  const selectCategory = (slug) => {
    const nextParams = new URLSearchParams(searchParams)
    if (slug) nextParams.set('category', slug)
    else nextParams.delete('category')
    nextParams.delete('page')
    setSearchParams(nextParams)
  }

  const updateSearch = (value) => {
    const nextParams = new URLSearchParams(searchParams)
    if (value.trim()) nextParams.set('search', value.trim())
    else nextParams.delete('search')
    nextParams.delete('page')
    setSearchParams(nextParams, { replace: true })
  }

  const selectPage = (page) => {
    const nextParams = new URLSearchParams(searchParams)
    if (page > 1) nextParams.set('page', String(page))
    else nextParams.delete('page')
    setSearchParams(nextParams)
  }

  return (
    <main>
      <section className="relative isolate overflow-hidden">
        {images['products-hero'] && (
          <img
            src={images['products-hero']}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-white/95 via-white/85 to-white/15"
        />
        <div className="site-container flex min-h-[320px] items-center py-12 sm:min-h-[380px] md:min-h-[430px]">
          <div className="max-w-xl">
            <p className="inline-flex rounded-full border border-brand-600/20 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-700 shadow-sm">
              {t('productsPage.eyebrow')}
            </p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight text-dark sm:text-5xl md:text-6xl">
              {t('productsPage.title')}
            </h1>
            <p className="mt-4 max-w-xl leading-7 text-dark/75 sm:text-lg">
              {t('productsPage.description')}
            </p>
            <a href="#product-catalog" className="mt-6 inline-flex items-center rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600">
              {t('home.products.action')}
              <span aria-hidden="true" className="ml-2">&rarr;</span>
            </a>
          </div>
        </div>
      </section>

      <section className="section-spacing">
        <div id="product-catalog" className="site-container scroll-mt-28">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => selectCategory('')}
              aria-pressed={!selectedCategory}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                !selectedCategory ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-200 text-dark hover:border-brand-500'
              }`}
            >
              {t('productsPage.all')}
            </button>
            {categories.map((category) => {
              const label = t(`categories.${productTypeToCategoryKey(category.slug)}`, category.name)
              const className = `rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                selectedCategory === category.slug ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-200 text-dark hover:border-brand-500'
              }`

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => selectCategory(category.slug)}
                  aria-pressed={selectedCategory === category.slug}
                  className={className}
                >
                  {label}
                </button>
              )
            })}
          </div>

          <div
            className="relative mt-5 max-w-2xl"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setSuggestionsOpen(false)
            }}
          >
            <label className="relative block">
              <span className="sr-only">{t('productsPage.search')}</span>
              <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-concrete" />
              <input
                type="search"
                value={searchTerm}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={suggestionsOpen && suggestions.length > 0}
                aria-controls="product-search-suggestions"
                aria-activedescendant={activeSuggestionIndex >= 0 ? `product-suggestion-${activeSuggestionIndex}` : undefined}
                onFocus={() => setSuggestionsOpen(true)}
                onKeyDown={handleSearchKeyDown}
                onChange={(event) => {
                  updateSearch(event.target.value)
                  setSuggestionsOpen(true)
                  setActiveSuggestionIndex(-1)
                }}
                placeholder={t('productsPage.search')}
                className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-12 pr-12 text-sm shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => updateSearch('')}
                  aria-label={t('productsPage.clearSearch')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-concrete transition hover:bg-gray-100 hover:text-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="m5 5 10 10M15 5 5 15" />
                  </svg>
                </button>
              )}
            </label>
            {suggestionsOpen && searchTerm.trim() && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-y-auto overflow-x-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
                {suggestions.length > 0 ? (
                  <>
                    <p className="px-4 pb-2 pt-3 text-xs font-semibold uppercase tracking-wide text-concrete">
                      {t('productsPage.suggestions')}
                    </p>
                    <ul id="product-search-suggestions" role="listbox" aria-label={t('productsPage.suggestions')} className="pb-1">
                      {suggestions.map((product, index) => (
                        <li key={product.slug} role="presentation">
                          <button
                            id={`product-suggestion-${index}`}
                            type="button"
                            role="option"
                            aria-selected={activeSuggestionIndex === index}
                            onMouseEnter={() => setActiveSuggestionIndex(index)}
                            onClick={() => openProduct(product)}
                            className={`flex w-full flex-col items-start px-4 py-3 text-left transition-colors ${activeSuggestionIndex === index ? 'bg-brand-50' : 'hover:bg-gray-50'}`}
                          >
                            <span className="font-semibold text-dark">{highlightSearchMatches(product.name, searchTerm)}</span>
                            <span className="mt-0.5 text-xs text-concrete">
                              {highlightSearchMatches(product.categoryName, searchTerm)}
                              {product.shortDescription && (
                                <> · {highlightSearchMatches(product.shortDescription, searchTerm)}</>
                              )}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="px-4 py-4 text-sm text-concrete">{t('productsPage.noSuggestions')}</p>
                )}
              </div>
            )}
          </div>

          {error && products.length > 0 && (
            <p className="mt-8 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {t('productsPage.loadError')}
            </p>
          )}

          {!isLoading && !error && selectedCategory !== 'other' && (
            <p className="mt-6 text-sm text-concrete" aria-live="polite">
              {t('productsPage.results', { count: visibleProducts.length })}
              {searchTerm.trim() && <span> {t('productsPage.forQuery', { query: searchTerm.trim() })}</span>}
            </p>
          )}

          {isLoading ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="h-80 animate-pulse rounded-2xl bg-gray-100" />
              ))}
            </div>
          ) : visibleProducts.length > 0 || selectedCategory === 'other' ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {pageProducts.map((product) => (
                <ProductCard key={product.id ?? product.slug} product={product} />
              ))}
              {selectedCategory === 'other' && (
                <Link
                  to={categorySlugToTarget('other')}
                  className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  <span className="block aspect-[4/3] overflow-hidden bg-gray-50">
                    {images['category-other'] ? (
                      <img
                        src={images['category-other']}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <ImagePlaceholder label={t('categories.other')} className="h-full min-h-0" />
                    )}
                  </span>
                  <span className="block p-5">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-brand-600">{t('categories.other')}</span>
                    <span className="mt-2 block font-semibold text-dark">{t('productsPage.otherHelpTitle')}</span>
                    <span className="mt-2 block text-sm leading-6 text-concrete">{t('productsPage.otherHelpDescription')}</span>
                    <span className="mt-4 inline-flex text-sm font-semibold text-brand-600">
                      {t('productsPage.otherHelpAction')} <span className="ml-2" aria-hidden="true">&rarr;</span>
                    </span>
                  </span>
                </Link>
              )}
            </div>
          ) : (
            <div className="mt-10 rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center">
              <p className="font-semibold text-dark">{t('productsPage.empty')}</p>
              <p className="mt-2 text-sm text-concrete">{t('productsPage.emptyHint')}</p>
              {(searchTerm || selectedCategory) && (
                <button
                  type="button"
                  onClick={() => setSearchParams(new URLSearchParams())}
                  className="mt-5 rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
                >
                  {t('productsPage.clearFilters')}
                </button>
              )}
            </div>
          )}

          {!isLoading && totalPages > 1 && (
            <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label={t('productsPage.pagination')}>
              <button
                type="button"
                onClick={() => selectPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-dark transition hover:border-brand-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t('productsPage.previousPage')}
              </button>
              {pageNumbers.map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => selectPage(page)}
                  aria-current={page === currentPage ? 'page' : undefined}
                  className={`h-10 min-w-10 rounded-full border px-3 text-sm font-semibold transition ${page === currentPage ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-200 text-dark hover:border-brand-500'}`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                onClick={() => selectPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-dark transition hover:border-brand-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t('productsPage.nextPage')}
              </button>
            </nav>
          )}
        </div>
      </section>
    </main>
  )
}

export default ProductsPage
