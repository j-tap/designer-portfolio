<template>
  <div class="project-uiux">
    <ul
      v-if="pagesDefault.length"
      ref="pagesEl"
      class="project-uiux__pages uiux-pages"
    >
      <li
        v-for="(page, ind) in pagesDefault"
        :key="page.id"
        :class="[
          'uiux-pages__item',
          'uiux-page',
          { 'uiux-pages__item_first-two': ind === firstIndToTwoColumn }
        ]"
      >
        <h2 class="uiux-page__title">{{ page.title }}</h2>
        <h3 v-if="page.subtitle" class="uiux-page__subtitle">{{ page.subtitle }}</h3>
        <ul v-if="page.images.length" class="uiux-page__images">
          <li
            v-for="(img, imgInd) in page.images"
            :key="img.id"
            class="uiux-page__images-item"
          >
            <ImgBlock
              class="uiux-page__images-img"
              :src="mediaUrl(img.url)"
              :srcset="mediaSrcset(img)"
              sizes="(max-width: 767px) 100vw, 50vw"
              :blurhash="img.blurhash"
              :width="img.width"
              :height="img.height"
              :alt="imageAlt(img, { project: props.data.title, section: page.title, category: props.category, n: imgInd + 1 })"
              itemprop
            />
          </li>
        </ul>
      </li>
    </ul>

    <ProjectFonts
      :items="props.data.fonts"
      class="project-uiux__fonts"
    />
    <ProjectColors
      :items="props.data.colors"
      class="project-uiux__colors"
    />
    <ProjectViewsItem
      v-if="displayOthers"
      :data="viewOther"
      :project="props.data.title"
      :display-hint="displayOthers"
      images-size="large"
      class="project-uiux__other-pages"
    />
    <ProjectViewsItem
      v-if="displayAdaptive"
      :data="viewAdaptive"
      :project="props.data.title"
      :display-hint="!displayOthers"
      images-size="small"
      class="project-uiux__mobile-pages"
    />
  </div>
</template>

<script setup>
import { ImgBlock } from '~/components/common'
import { ProjectViewsItem, ProjectColors, ProjectFonts } from '~/components/sections'
import { pageTypes, getPagesByType } from '~/utils/projectPages'

const { mediaUrl, mediaSrcset } = useMedia()
const imageAlt = useProjectImageAlt()

const { t } = useI18n()
const props = defineProps({
  data: Object,
  // Категория проекта — раздел в alt картинок страницы без названия
  category: String,
})

const pagesEl = ref(null)
const firstIndToTwoColumn = ref(-1)
const pagesDefault = computed(() => getPagesByType(props.data.pages, pageTypes.default))

const pagesOther = computed(() => getPagesByType(props.data.pages, pageTypes.other))
const pagesMobile = computed(() => getPagesByType(props.data.pages, pageTypes.mobile))
const viewOther = computed(() => ({
  title: t('project.other_pages'),
  subtitle: t('project.other_pages_subtitle'),
  images: pagesOther.value.map(o => o.images).flat(),
}))
const viewAdaptive = computed(() => ({
  title: t('project.adaptive_version'),
  subtitle: t('project.adaptive_version_subtitle'),
  images: pagesMobile.value.map(o => o.images).flat(),
}))
const displayOthers = computed(() => !!viewOther.value?.images.length)
const displayAdaptive = computed(() => !!viewAdaptive.value?.images.length)

onMounted(() => {
  setTimeout(() => {
    setIndFirstItemInTwoColumn()
  }, 500)
})

function setIndFirstItemInTwoColumn () {
  if (!pagesEl.value) {
    return
  }

  const parentTop = pagesEl.value?.offsetTop
  let ind = 0

  for (let i = 0; i < pagesEl.value.childNodes.length; ++i) {
    const item =  pagesEl.value.childNodes[i]

    if (item.tagName === 'LI' && firstIndToTwoColumn.value === -1) {
      const itemTop = item.offsetTop

      if (ind > 0 && inRange(itemTop, parentTop, parentTop + 200)) {
        firstIndToTwoColumn.value = ind
      }

      ind += 1
    }
  }
}

function inRange (top = 0, min = 0, max = 0) {
  return ((top - min) * (top - max) <= 0)
}
</script>

<style lang="scss" src="./style.scss" scoped/>