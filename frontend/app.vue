<template>
  <div :class="classes">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <CookieBanner />
  </div>
</template>

<script setup>
import { contentLocales, defaultLocale } from '~/config/i18n'
import CookieBanner from '~/components/common/CookieBanner/index.vue'

const { isLoading } = useLoadingIndicator()

// Мета-информация нужна каждой странице (заголовки, JSON-LD): запрос делается здесь один раз,
// страницы получают те же данные через useSiteMeta()
useSiteMeta()

// canonical, hreflang, og:url, og:locale и lang у <html> для текущей языковой версии (@nuxtjs/i18n).
// Страницы списка постов (?page=2…) канонизируются сами на себя, чтобы посты со 2+ страницы не терялись
const localeHead = useLocaleHead({ seo: { canonicalQueries: ['page'] } })
const { locales: pageLocales, contentLocale, paths: pagePaths } = usePageLocales()
const { locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const absoluteUrl = useAbsoluteUrl()

// - Другие языковые версии (hreflang, og:locale:alternate) — только те, что у страницы есть:
//   у записи Strapi может не быть перевода.
// - Страница без перевода показывает оригинал (useStrapiData) — это копия страницы на языке
//   оригинала: canonical и og:url ведут на неё, чтобы поисковики не считали копию переводом.
// - У версий посадочной страницы свои адреса (slug на каждом языке): hreflang ведёт на них
// - x-default есть всегда: версия на языке по умолчанию, а если её нет — первая существующая
//   по цепочке языков (contentLocales), как и оригинал, который показывается без перевода
useHead(computed(() => {
  const exists = code => pageLocales.value.includes(code)
  const original = contentLocale.value !== locale.value
    && absoluteUrl(pagePaths.value[contentLocale.value] ?? switchLocalePath(contentLocale.value))
  const { link = [], meta = [], ...head } = localeHead.value
  const xDefault = contentLocales(defaultLocale).find(exists) ?? defaultLocale
  const hreflangLocale = hreflang => (hreflang === 'x-default' ? xDefault : hreflang.split('-')[0])

  return {
    ...head,
    link: link
      .filter(({ hreflang }) => !hreflang || exists(hreflangLocale(hreflang)))
      .map((item) => {
        if (original && item.rel === 'canonical') return { ...item, href: original }
        if (!item.hreflang) return item
        const code = hreflangLocale(item.hreflang)
        const own = pagePaths.value[code]
        if (own) return { ...item, href: absoluteUrl(own) }
        // x-default — тот же адрес, что у версии на выбранном языке
        return item.hreflang === 'x-default' && code !== defaultLocale
          ? { ...item, href: absoluteUrl(switchLocalePath(code)) }
          : item
      }),
    meta: meta
      .filter(({ property, content }) => property !== 'og:locale:alternate'
        || exists(content.split('_')[0]))
      .map(item => (original && item.property === 'og:url' ? { ...item, content: original } : item)),
  }
}))

const classes = computed(() => [
  'app-container',
  { 'app-container_loading': isLoading.value },
])
</script>

<style lang="scss" src="~/assets/style/app.scss" />
