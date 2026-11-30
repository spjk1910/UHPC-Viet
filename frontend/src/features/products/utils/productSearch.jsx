export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111/g, 'd')
    .replace(/\u0110/g, 'D')
    .toLocaleLowerCase()
}

export function matchesProductSearch(product, query) {
  const terms = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean)
  if (!terms.length) return true

  const searchableText = normalizeSearchText([
    product.name,
    product.shortDescription,
    product.description,
    product.guide,
    product.categoryName,
    product.searchCategoryName,
    product.categorySlug,
    ...(product.searchModelNames ?? []),
    ...(product.searchTranslations ?? []),
  ].flat().join(' '))

  return terms.every((term) => searchableText.includes(term))
}

export function highlightSearchMatches(value, query) {
  const text = String(value ?? '')
  const terms = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean)
  if (!text || !terms.length) return text

  let originalOffset = 0
  const sourceMap = []
  const normalizedText = Array.from(text).map((character) => {
    const start = originalOffset
    originalOffset += character.length
    const normalizedCharacter = normalizeSearchText(character)
    for (let index = 0; index < normalizedCharacter.length; index += 1) {
      sourceMap.push({ start, end: originalOffset })
    }
    return normalizedCharacter
  }).join('')

  const ranges = []
  terms.forEach((term) => {
    let matchIndex = normalizedText.indexOf(term)
    while (matchIndex !== -1) {
      const firstCharacter = sourceMap[matchIndex]
      const lastCharacter = sourceMap[matchIndex + term.length - 1]
      if (firstCharacter && lastCharacter) ranges.push([firstCharacter.start, lastCharacter.end])
      matchIndex = normalizedText.indexOf(term, matchIndex + 1)
    }
  })

  if (!ranges.length) return text
  ranges.sort((left, right) => left[0] - right[0])

  const mergedRanges = ranges.reduce((merged, range) => {
    const previous = merged[merged.length - 1]
    if (previous && range[0] <= previous[1]) previous[1] = Math.max(previous[1], range[1])
    else merged.push([...range])
    return merged
  }, [])

  const parts = []
  let lastOffset = 0
  mergedRanges.forEach(([start, end], index) => {
    if (start > lastOffset) parts.push(text.slice(lastOffset, start))
    parts.push(
      <strong key={`match-${index}`} className="font-extrabold text-brand-700">
        {text.slice(start, end)}
      </strong>,
    )
    lastOffset = end
  })
  if (lastOffset < text.length) parts.push(text.slice(lastOffset))
  return parts
}
