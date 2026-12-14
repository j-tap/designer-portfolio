<script setup>
import {
  ProjectTimes,
  ProjectSteps,
  ProjectTypeMobile,
  ProjectTypeUiUx,
  ProjectTypeWeb,
  ProjectPresentation,
  ProjectMore,
  ProjectBack,
} from '~/components/sections'
import { TranslationNotice } from '~/components/common'
import { portfolioPath } from '~/config/portfolio'
import { safeUrl } from '~/utils/url'

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
  moreProjects: {
    type: Array,
    default: () => [],
  },
  categorySlug: {
    type: String,
    required: true,
  },
  // Подкатегория из адреса проекта: «Назад» и «Ещё проекты» ведут в её раздел
  subcategorySlug: {
    type: String,
    default: null,
  },
  // Проект в окне поверх другой страницы (предпросмотр на посадочной): без ссылок «Назад»
  // и «Ещё проекты», уводящих со страницы, и без второго h1 на ней
  embedded: {
    type: Boolean,
    default: false,
  },
})

// Раскладка страницы проекта зависит от категории; у остальных категорий (identity)
// кроме шапки проекта ничего нет
const categoryToComponent = {
  'mobile-development': ProjectTypeMobile,
  'ui-ux-design': ProjectTypeUiUx,
  'web-design': ProjectTypeWeb,
}

const contentLang = useContentLang()

const projectComponent = computed(() => categoryToComponent[props.categorySlug])
// Раздел в alt картинок, у которых нет своего описания и страницы проекта (useProjectImageAlt)
const categoryTitle = computed(() => props.project.categories?.find(item => item.slug === props.categorySlug)?.title)
const listPath = computed(() => portfolioPath(props.categorySlug, props.subcategorySlug))
const presentationImages = computed(() => (Array.isArray(props.project.presentation) ? props.project.presentation : []))
const links = computed(() => (props.project.links || [])
  .map(item => ({ ...item, href: safeUrl(item.link) }))
  .filter(item => item.href))
</script>

<template>
  <div :class="['portfolio-project', { 'portfolio-project_embedded': embedded }]" :lang="contentLang(project)">
    <ul
      v-if="links.length"
      class="portfolio-project__links links-project"
    >
      <li
        v-for="item in links"
        :key="item.id"
        class="links-project__item"
      >
        <NuxtLink
          :to="item.href"
          class="links-project__link"
          target="_blank"
          external
        >
          {{ item.title }}
        </NuxtLink>
      </li>
    </ul>

    <header class="portfolio-project__head">
      <TranslationNotice :locale="project.locale" />
      <Component :is="embedded ? 'h2' : 'h1'" class="portfolio-project__title">
        <NuxtLink
          v-if="safeUrl(project.link)"
          :to="safeUrl(project.link)"
          target="_blank"
          external
        >
          {{ project.title }}
        </NuxtLink>
        <template v-else>{{ project.title }}</template>
      </Component>
      <div
        v-if="project.subtitle"
        class="portfolio-project__subtitle"
      >
        {{ project.subtitle }}
      </div>
    </header>

    <ProjectTimes
      v-if="project.time?.start"
      :time="project.time"
      class="portfolio-project__time"
    />

    <ProjectSteps
      v-if="project.steps?.length"
      :steps="project.steps"
      class="portfolio-project__steps"
    />

    <ProjectBack
      v-if="!embedded"
      class="portfolio-project__back"
      :list-path="listPath"
      :project-id="project.id"
    />

    <div class="portfolio-project__content">
      <ProjectPresentation
        v-if="presentationImages.length"
        :images="presentationImages"
        :project="project.title"
        :category="categoryTitle"
      />
      <Component
        :is="projectComponent"
        v-else-if="projectComponent"
        :data="project"
        :category="categoryTitle"
      />
    </div>

    <ProjectBack
      v-if="!embedded"
      class="portfolio-project__back"
      :list-path="listPath"
      :project-id="project.id"
    />

    <ProjectMore
      v-if="moreProjects.length && !embedded"
      :items="moreProjects"
      :category-slug="categorySlug"
      :subcategory-slug="subcategorySlug"
      class="portfolio-project__more-projects"
    />
  </div>
</template>

<style lang="scss" src="./style.scss" scoped/>
