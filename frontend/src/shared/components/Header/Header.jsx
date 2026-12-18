
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import ChevronDownIcon from '../../../assets/icons/ChevronDownIcon'
import MenuIcon from '../../../assets/icons/MenuIcon'
import SearchIcon from '../../../assets/icons/SearchIcon'
import LanguageSwitcher from './LanguageSwitcher'
import ProductMegaMenu from './ProductMenu'
import { getProductNavigation } from '../../../features/products/services/productService'
import { highlightSearchMatches, matchesProductSearch } from '../../../features/products/utils/productSearch'
import { productTypeToCategoryKey } from '../../../features/products/utils/productCategoryKeys'
import { useContentImages } from '../../../features/contentImages/ContentImagesContext'

function Header() {
  const { t, i18n } = useTranslation()
  const { images } = useContentImages()
  const navigate = useNavigate()

  const locale = i18n.resolvedLanguage?.startsWith('en')
    ? 'en'
    : 'vi'
  const alternateLocale = locale === 'en' ? 'vi' : 'en'

  const [categories, setCategories] = useState([])
  const [searchProducts, setSearchProducts] = useState([])
  const [productsOpen, setProductsOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1)
  const searchPanelRef = useRef(null)
  const desktopSearchButtonRef = useRef(null)
  const mobileSearchButtonRef = useRef(null)

  useEffect(() => {
    if (!searchOpen) return undefined

    const handleOutsidePointerDown = (event) => {
      const target = event.target
      const clickedSearchButton = [desktopSearchButtonRef, mobileSearchButtonRef]
        .some((buttonRef) => buttonRef.current?.contains(target))
      if (!searchPanelRef.current?.contains(target) && !clickedSearchButton) {
        setSearchOpen(false)
      }
    }
    const handleEscape = (event) => {
      if (event.key === 'Escape') setSearchOpen(false)
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [searchOpen])

  useEffect(() => {
    const controller = new AbortController()

    getProductNavigation(locale, controller.signal)
      .then((data) => {
        setCategories(data.categories ?? [])
        setSearchProducts((data.products ?? []).map((product) => ({
          ...product,
          categoryName: i18n.getResource(
            locale,
            'common',
            `categories.${productTypeToCategoryKey(product.categorySlug)}`,
          ) ?? product.categorySlug,
          searchCategoryName: i18n.getResource(
            alternateLocale,
            'common',
            `categories.${productTypeToCategoryKey(product.categorySlug)}`,
          ) ?? product.categorySlug,
        })))
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error(error)
          setCategories([])
          setSearchProducts([])
        }
      })

    return () => controller.abort()
  }, [i18n, locale])

  const suggestions = useMemo(() => {
    if (!searchTerm.trim()) return []
    return searchProducts.filter((product) => matchesProductSearch(product, searchTerm))
  }, [searchProducts, searchTerm])

  const navLinkClass = ({ isActive }) =>
    `relative whitespace-nowrap py-7 text-sm font-semibold transition-colors ${
      isActive
        ? 'text-brand-700 after:absolute after:bottom-0 after:left-0 after:h-[3px] after:w-full after:bg-brand-500'
        : 'text-dark hover:text-brand-700'
    }`

  const mobileNavLinkClass = ({ isActive }) =>
    `block whitespace-nowrap rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-700'
        : 'text-dark hover:bg-gray-50 hover:text-brand-700'
    }`

  const handleSearch = (event) => {
    event.preventDefault()

    const query = searchTerm.trim()

    if (query) {
      navigate(`/products?search=${encodeURIComponent(query)}`)
      setSearchOpen(false)
    }
  }

  const openProductSuggestion = (product) => {
    navigate(`/products/${product.slug}`)
    setSearchOpen(false)
  }

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Escape') {
      setActiveSuggestionIndex(-1)
      return
    }
    if (suggestions.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveSuggestionIndex((index) => (index + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveSuggestionIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1))
    } else if (event.key === 'Enter' && activeSuggestionIndex >= 0) {
      event.preventDefault()
      openProductSuggestion(suggestions[activeSuggestionIndex])
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/95 backdrop-blur-md">

      <div className="site-container flex h-20 items-center justify-between gap-4 sm:gap-8">

        {/* Logo */}
        <Link to="/" className="shrink-0" onClick={() => setMobileMenuOpen(false)}>
          {images['brand-logo'] ? (
            <img
              src={images['brand-logo']}
              alt="UHPCViet"
              className="h-12 w-auto object-contain sm:h-14"
            />
          ) : (
            <span className="text-xl font-extrabold tracking-tight text-brand-700">UHPC-Việt</span>
          )}
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden h-full items-center gap-10 xl:flex">

          <NavLink to="/" end className={navLinkClass}>
            {t('navigation.home')}
          </NavLink>

          <NavLink to="/about" className={navLinkClass}>
            {t('navigation.about')}
          </NavLink>

          {/* Products */}
          <div
            className="flex h-full items-center"
            onMouseEnter={() => setProductsOpen(true)}
            onMouseLeave={() => setProductsOpen(false)}
            onFocus={() => setProductsOpen(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setProductsOpen(false)
              }
            }}
          >
            <Link
              to="/products"
              aria-haspopup="true"
              aria-expanded={productsOpen}
              className={`${navLinkClass({
                isActive: productsOpen,
              })} flex items-center gap-1`}
            >
              {t('navigation.products')}

              <ChevronDownIcon
                className={`h-4 w-4 transition-transform ${
                  productsOpen ? 'rotate-180' : ''
                }`}
              />
            </Link>

            {productsOpen && (
              <ProductMegaMenu
                categories={categories}
                t={t}
              />
            )}
          </div>

          <NavLink to="/projects" className={navLinkClass}>
            {t('navigation.project')}
          </NavLink>

           <NavLink to="/catalogue" className={navLinkClass}>
            {t('navigation.catalogue')}
          </NavLink>


          <NavLink to="/contact" className={navLinkClass}>
            {t('navigation.contact')}
          </NavLink>

        </nav>

        {/* Right actions */}
        <div className="hidden shrink-0 items-center gap-6 xl:flex">

          <LanguageSwitcher />

          <div className="h-8 w-px bg-gray-200" />

          <button
            ref={desktopSearchButtonRef}
            type="button"
            aria-label={t('header.search')}
            onClick={() => setSearchOpen(!searchOpen)}
            className="text-brand-700 transition-colors hover:text-brand-500"
          >
            <SearchIcon className="h-7 w-7" />
          </button>

          <Link
            to="/contact?type=quote#contact-form"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-brand-700 px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
          >
            {t('contactType.contactQuote')}
            <span aria-hidden="true">→</span>
          </Link>

        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-3 xl:hidden">
          <LanguageSwitcher />
          <button
            ref={mobileSearchButtonRef}
            type="button"
            aria-label={t('search.search')}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((isOpen) => !isOpen)}
            className="rounded-lg p-2 text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <SearchIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
            className="rounded-lg p-2 text-dark transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <MenuIcon isOpen={mobileMenuOpen} className="h-7 w-7" />
          </button>
        </div>

      </div>

      {/* Mobile navigation */}
      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-gray-100 bg-white py-3 shadow-lg xl:hidden"
        >
          <div className="site-container flex flex-col gap-1">
            <NavLink
              to="/"
              end
              className={mobileNavLinkClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('navigation.home')}
            </NavLink>
            <NavLink
              to="/about"
              className={mobileNavLinkClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('navigation.about')}
            </NavLink>
            <NavLink
              to="/products"
              className={mobileNavLinkClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('navigation.products')}
            </NavLink>
            <NavLink
              to="/projects"
              className={mobileNavLinkClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('navigation.project')}
            </NavLink>
            <NavLink
              to="/catalogue"
              className={mobileNavLinkClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('navigation.catalogue')}
            </NavLink>
            <NavLink
              to="/contact"
              className={mobileNavLinkClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('navigation.contact')}
            </NavLink>
            <Link
              to="/contact?type=quote#contact-form"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 inline-flex items-center justify-center whitespace-nowrap rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
            >
              {t('contactType.contactQuote')}
              <span aria-hidden="true" className="ml-2">→</span>
            </Link>
          </div>
        </nav>
      )}

      {/* Search panel */}
      {searchOpen && (
        <form
          ref={searchPanelRef}
          onSubmit={handleSearch}
          className="site-container flex gap-2 border-t border-gray-100 py-3 sm:gap-3 sm:py-4"
        >
          <div className="relative min-w-0 flex-1">
            <input
              aria-label={t('search.search')}
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={suggestions.length > 0}
              aria-controls="header-product-search-suggestions"
              aria-activedescendant={activeSuggestionIndex >= 0 ? `header-product-suggestion-${activeSuggestionIndex}` : undefined}
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value)
                setActiveSuggestionIndex(-1)
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={t('search.search')}
              className="w-full rounded-md border border-gray-200 px-3 py-2 outline-none focus:border-brand-500 sm:px-4 sm:py-3"
              autoFocus
            />
            {searchTerm.trim() && (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto overflow-x-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
                {suggestions.length > 0 ? (
                  <>
                    <p className="px-4 pb-2 pt-3 text-xs font-semibold uppercase tracking-wide text-concrete">
                      {t('productsPage.suggestions')}
                    </p>
                    <ul id="header-product-search-suggestions" role="listbox" aria-label={t('productsPage.suggestions')} className="pb-1">
                      {suggestions.map((product, index) => (
                        <li key={product.slug} role="presentation">
                          <button
                            id={`header-product-suggestion-${index}`}
                            type="button"
                            role="option"
                            aria-selected={activeSuggestionIndex === index}
                            onMouseEnter={() => setActiveSuggestionIndex(index)}
                            onClick={() => openProductSuggestion(product)}
                            className={`flex w-full flex-col items-start px-4 py-3 text-left transition-colors ${activeSuggestionIndex === index ? 'bg-brand-50' : 'hover:bg-gray-50'}`}
                          >
                            <span className="font-semibold text-dark">{highlightSearchMatches(product.name, searchTerm)}</span>
                            <span className="mt-0.5 text-xs text-concrete">
                              {highlightSearchMatches(t(`categories.${productTypeToCategoryKey(product.categorySlug)}`, product.categorySlug), searchTerm)}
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

          <button
            type="submit"
            className="whitespace-nowrap rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 sm:px-6 sm:py-3 sm:text-base"
          >
            {t('search.search')}
          </button>
        </form>
      )}

    </header>
  )
}

export default Header
