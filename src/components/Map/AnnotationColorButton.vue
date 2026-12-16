<template>
  <v-menu v-model="open" :close-on-content-click="false" location="end">
    <template #activator="{ props: menuProps }">
      <!-- Hidden while the menu is open, so it doesn't cover it. -->
      <v-tooltip :disabled="open" location="end" :text="label">
        <template #activator="{ props: tooltipProps }">
          <v-btn
            v-bind="mergeProps(menuProps, tooltipProps)"
            :aria-label="label"
            class="color-button"
            icon
            size="small"
            variant="text"
          >
            <div class="color-button-content">
              <v-icon v-if="icon" :icon="icon" size="18" />
              <span
                :class="['color-swatch', { 'color-swatch-full': !icon }]"
                :style="{ '--swatch': toRgba(modelValue) }"
              ></span>
            </div>
          </v-btn>
        </template>
      </v-tooltip>
    </template>
    <v-card>
      <v-color-picker
        elevation="0"
        :model-value="modelValue"
        :modes="alpha ? ['hexa', 'rgba'] : ['hex', 'rgb']"
        show-swatches
        :swatches="COLOR_SWATCHES"
        @update:model-value="onPick"
      />
    </v-card>
  </v-menu>
</template>

<script setup>
import { mergeProps, ref } from 'vue'
import { COLOR_SWATCHES, toRgba } from '@/utils/annotationStyles'

const props = defineProps({
  modelValue: { type: String, required: true },
  label: { type: String, required: true },
  icon: { type: String, default: null },
  // Whether the colour's opacity can be picked too.
  alpha: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const open = ref(false)

// Opacity given to a colour picked while the current one is invisible (a
// shape's default fill), so picking a swatch doesn't hide the map under it.
const REVEALED_ALPHA = '66'

const onPick = (color) => {
  const wasInvisible = props.alpha && /^#[0-9a-f]{6}00$/i.test(props.modelValue)
  emit(
    'update:modelValue',
    wasInvisible && color.length === 7 ? color + REVEALED_ALPHA : color,
  )
}
</script>

<style scoped>
.color-button-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1;
}
.color-swatch {
  /* A checkerboard shows through partly transparent colours. */
  background:
    linear-gradient(var(--swatch), var(--swatch)),
    repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 6px 6px;
  border: 1px solid rgba(0, 0, 0, 0.3);
  border-radius: 2px;
  display: block;
  height: 5px;
  margin-top: 1px;
  width: 20px;
}
.color-swatch-full {
  border-radius: 50%;
  height: 20px;
  margin-top: 0;
}
</style>
