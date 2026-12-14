<template>
  <ul class="project-views">
    <li
      v-for="(item, ind) in list"
      :key="item.id"
      class="project-views__item"
    >
      <ProjectViewsItem
        :data="item"
        :project="project"
        :category="category"
        :display-hint="ind === 0"
        :images-size="imagesSize"
      />
    </li>
  </ul>
</template>

<script setup>
import { ProjectViewsItem } from '~/components/sections'

const props = defineProps({
  list: Array,
  imagesSize: String,
  // Название и категория проекта — для alt картинок (ImagesItems)
  project: String,
  category: String,
})
</script>

<style lang="scss" src="./style.scss" scoped />