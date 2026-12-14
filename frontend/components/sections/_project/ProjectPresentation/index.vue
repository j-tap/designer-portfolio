<script setup>
import { ImgBlock } from '~/components/common'

const { mediaUrl, mediaSrcset } = useMedia()
const imageAlt = useProjectImageAlt()

const props = defineProps({
  images: Array,
  // Название проекта и категория — для alt картинок без описания
  project: String,
  category: String,
})

const sortedImages = computed(() => {
  const list = props.images ?? []
  return [...list].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
})
</script>

<template>
  <div class="project-presentation">
    <ImgBlock
      v-for="(img, index) in sortedImages"
      :key="img.id"
      :eager="index === 0"
      :src="mediaUrl(img.url)"
      :srcset="mediaSrcset(img)"
      :blurhash="img.blurhash"
      :width="img.width"
      :height="img.height"
      :alt="imageAlt(img, { project, category, n: index + 1 })"
      class="project-presentation__img"
      itemprop
    />
  </div>
</template>

<style lang="scss" src="./style.scss" scoped />
