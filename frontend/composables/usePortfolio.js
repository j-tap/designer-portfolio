import { portfolioPath } from '~/config/portfolio'
import { getPagesByType, pageTypes } from '~/utils/projectPages'

// Как в usePageMeta: длиннее поисковики обрезают описание
const DESCRIPTION_MAX = 160

const PROJECTS_SORT = [
  { time: { start: 'desc', end: 'desc' } },
  { rank: 'asc' },
]

// Превью в списке нужны только обложки: страницы, шрифты и цвета проекта не грузим
const PREVIEW_POPULATE = { preview: true, preview_hover: true }

/**
 * Проекты для списка (категория, подкатегория, «Ещё проекты»): сначала новые.
 */
export function useProjectsList (filters, { limit = 100, ...options } = {}) {
  return useStrapiData('projects', {
    filters,
    sort: PROJECTS_SORT,
    populate: PREVIEW_POPULATE,
    pagination: { pageSize: limit },
  }, options)
}

// Страницы, скрытые в админке (active: false), на сайте не показываются
function withActivePages (project) {
  return project && { ...project, pages: project.pages?.filter(page => page.active !== false) }
}

/**
 * Проект для страницы проекта. required: false — когда адрес может оказаться и не проектом
 * (/portfolio/<категория>/<подкатегория>), иначе ненайденный проект — 404.
 */
export function useProject (filters, { required = true } = {}) {
  const load = required ? useRequiredStrapiData : useStrapiData
  return load('projects', { filters }, { single: true, transform: withActivePages })
}

/**
 * Языки, на которых проект открывается по этому адресу (filters — те же, что у useProject).
 * Связи с категориями и подкатегориями в Strapi у каждого языка свои: перевод без связи с разделом
 * по адресу на своём языке не найдётся, там покажется оригинал (копия с canonical на него).
 * hreflang и canonical строятся по этим языкам, а не по всем переводам записи (definePageLocales).
 * null — список не загрузился: тогда действуют все переводы записи.
 */
export function useProjectLocales (filters) {
  const { find } = useStrapi()

  return useAsyncData(`strapi:projects:locales:${JSON.stringify(filters)}`, async () => {
    const { data } = await find('projects', { locale: '*', filters, fields: ['locale'] })
    return data.map(item => item.locale)
  }, { default: () => null })
}

/**
 * Хлебные крошки портфолио: Портфолио → категория → подкатегория → проект (что есть).
 * Адреса без префикса языка — его добавляет useStructuredData.
 */
export function usePortfolioBreadcrumbs (crumbs) {
  const { t } = useI18n()

  return computed(() => {
    const { category, subcategory, project } = toValue(crumbs)
    const list = [{ name: t('menu.portfolio'), url: '/portfolio' }]

    if (category?.title) {
      list.push({ name: category.title, url: portfolioPath(category.slug) })
    }
    if (subcategory?.title) {
      list.push({ name: subcategory.title, url: portfolioPath(category?.slug, subcategory.slug) })
    }
    if (project?.title) {
      list.push({ name: project.title, url: portfolioPath(category?.slug, subcategory?.slug, project.slug) })
    }
    return list
  })
}

// Подпись из Strapi, если в ней есть слова: у некоторых страниц проекта вместо названия стоит «.»
function meaningful (text) {
  const value = text?.trim()
  return value && /\p{L}/u.test(value) ? value : null
}

/**
 * alt картинки проекта: описание из медиатеки Strapi (alternativeText), а если его нет —
 * «<проект> — <раздел>, изображение N». Раздел — страница проекта (section), иначе категория.
 */
export function useProjectImageAlt () {
  const { t } = useI18n()

  return (file, { project, section, category, n }) => {
    const own = meaningful(file?.alternativeText)
    if (own && own !== file.name) return own
    return t('project.image_alt_{project}_{section}_{n}', {
      project: project?.trim() || '',
      section: meaningful(section) || meaningful(category) || t('menu.portfolio'),
      n,
    })
  }
}

function shuffle (list) {
  const result = [...(list || [])]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// Описание проекта для выдачи, если в Strapi нет своего (meta.description): из того, что о проекте
// уже есть на странице — название, подзаголовок, раздел, год работы и, сколько поместится,
// этапы работы и экраны (основные страницы проекта)
function projectDescription (project, category, labels) {
  const head = [project.title, project.subtitle].map(meaningful).filter(Boolean).join(' — ')
  const year = (project.time?.end || project.time?.start)?.slice(0, 4)
  const facts = [category?.title, year].filter(Boolean).join(', ')
  let text = `${[head, facts].filter(Boolean).map(part => part.replace(/[.\s]+$/, '')).join('. ')}.`

  const lists = labels === null ? [] : [
    [labels.steps, (project.steps ?? []).map(step => step.title)],
    [labels.screens, getPagesByType(project.pages ?? [], pageTypes.default).map(page => page.title)],
  ]
  for (const [label, titles] of lists) {
    const items = [...new Set(titles.map(meaningful).filter(Boolean))]
    for (let count = items.length; count > 0; count--) {
      const next = `${text} ${label}: ${items.slice(0, count).join(', ')}.`
      if (next.length <= DESCRIPTION_MAX) {
        text = next
        break
      }
    }
  }
  return text
}

/**
 * Страница проекта: «Ещё проекты» той же категории (и подкатегории), заголовок, описание, JSON-LD.
 * locales — языки проекта по этому адресу (useProjectLocales).
 */
export function useProjectPage (project, { categorySlug, subcategorySlug = null, locales = null }) {
  const { t, locale } = useI18n()

  const category = computed(() => project.value.categories?.find(item => item.slug === categorySlug) ?? { slug: categorySlug })
  const subcategory = computed(() => subcategorySlug
    ? project.value.subcategories?.find(item => item.slug === subcategorySlug) ?? { slug: subcategorySlug }
    : null)

  // Порядок перемешивается один раз при загрузке и сохраняется в payload страницы:
  // иначе сервер и браузер перемешивали бы по-разному и разметка расходилась при гидратации
  const { data: moreProjects } = useProjectsList({
    slug: { $ne: project.value.slug },
    categories: { slug: { $eq: categorySlug } },
    ...(subcategorySlug && { subcategories: { slug: { $eq: subcategorySlug } } }),
  }, { limit: 15, transform: shuffle, default: () => [] })

  usePageMeta({
    title: () => [project.value.title, category.value.title].filter(Boolean).join(' / '),
    description: () => project.value.meta?.description?.trim()
      // На копии на другом языке этапы и экраны остались бы на языке оригинала — их не перечисляем
      || projectDescription(project.value, category.value, project.value.locale && project.value.locale !== locale.value
        ? null
        : { steps: t('project.steps'), screens: t('project.screens') }),
    image: () => project.value.preview_social?.url
      || project.value.preview?.formats?.medium?.url
      || project.value.pages?.[0]?.images?.[0]?.formats?.medium?.url,
    keywords: () => project.value.meta?.keywords,
  })

  definePageLocales(project, locales)

  useStructuredData('project', {
    project,
    breadcrumbs: usePortfolioBreadcrumbs(() => ({
      category: category.value,
      subcategory: subcategory.value,
      project: project.value,
    })),
  })

  return { moreProjects }
}

/**
 * Страница списка проектов — категории или подкатегории: заголовок, описание, JSON-LD коллекции.
 */
export function usePortfolioListPage ({ title, description, category, subcategory = null, projects }) {
  usePageMeta({ title, description })
  definePageLocales(() => toValue(subcategory) || toValue(category))

  useStructuredData('collection', {
    collection: computed(() => ({
      title: toValue(title),
      description: toValue(description) || toValue(title),
      items: (toValue(projects) || []).map(project => ({
        title: project.title,
        url: portfolioPath(toValue(category).slug, toValue(subcategory)?.slug, project.slug),
      })),
    })),
    breadcrumbs: usePortfolioBreadcrumbs(() => ({
      category: toValue(category),
      subcategory: toValue(subcategory),
    })),
  })
}
