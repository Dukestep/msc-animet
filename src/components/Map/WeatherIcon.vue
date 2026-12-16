<template>
  <DraggableResizable
    class="weather-icon-resizable"
    :initialPosition="initialPosStyle()"
    resizeDirection="horizontal"
    @checkIntersect="checkIntersect"
  >
    <div
      :id="`weather-icon-${id}`"
      :class="['weather-icon', { 'annotation-selected': selected }]"
      @mousedown="select"
      @touchstart.passive="select"
      v-html="svgMarkup"
    ></div>
  </DraggableResizable>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { getCurrentInstance } from 'vue'
import { getWeatherIconSvg } from '@/utils/weatherIcons'

// `restore` ({ position }) brings back a deleted icon where it was.
const props = defineProps(['id', 'coord', 'slug', 'color', 'restore'])
const { proxy } = getCurrentInstance()

const store = inject('store')

const selected = computed(
  () =>
    store.getSelectedAnnotation?.kind === 'icon' &&
    store.getSelectedAnnotation?.id === props.id,
)

// Markup comes from the bundled icons; colours are only ever set as
// attribute values, so it is safe to inject.
const svgMarkup = computed(() =>
  getWeatherIconSvg(props.slug, props.color, {
    idPrefix: `weather-icon-${props.id}`,
  }),
)

const select = () => {
  store.selectAnnotation({ kind: 'icon', id: props.id })
}

onMounted(() => {
  proxy.emitter.on('checkIntersect', checkIntersect)
  checkIntersect()
})

onBeforeUnmount(() => {
  store.removeIntersect(`weather-icon-${props.id}`)
  proxy.emitter.off('checkIntersect', checkIntersect)
})

const initialPosStyle = () => {
  if (props.restore) return props.restore.position
  const pixelPosition = proxy.$mapCanvas.mapObj.getPixelFromCoordinate(
    props.coord,
  )
  return {
    top: `${pixelPosition[1]}px`,
    left: `${pixelPosition[0]}px`,
  }
}

const checkIntersect = () => {
  const previewDims = document
    .getElementById('animation-rect')
    .getBoundingClientRect()
  const imgDims = document
    .getElementById(`weather-icon-${props.id}`)
    .getBoundingClientRect()
  if (
    imgDims.top < previewDims.top ||
    imgDims.bottom > previewDims.bottom ||
    imgDims.left < previewDims.left ||
    imgDims.right > previewDims.right
  ) {
    store.setIntersect([`weather-icon-${props.id}`, true])
  } else {
    store.setIntersect([`weather-icon-${props.id}`, false])
  }
}
</script>

<style scoped>
.weather-icon-resizable {
  width: 80px;
  min-width: 24px;
}
.weather-icon {
  display: block;
  width: 100%;
  aspect-ratio: 1;
}
.weather-icon :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
