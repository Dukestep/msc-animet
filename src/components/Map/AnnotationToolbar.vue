<template>
  <div class="annotation-toolbar">
    <!-- mousedown.prevent keeps the caret in a text box while it is styled. -->
    <v-sheet
      v-if="annotation && !isAnimating"
      class="toolbar-sheet"
      elevation="4"
      rounded="lg"
      @mousedown.prevent
    >
      <template v-if="selection.kind === 'shape'">
        <annotation-color-button
          icon="mdi-border-color"
          :label="t('AnnotationLineColor')"
          :model-value="style.stroke"
          @update:model-value="update({ stroke: $event })"
        />
        <v-menu
          v-model="openMenus.width"
          :close-on-content-click="false"
          location="end"
        >
          <template #activator="{ props: menuProps }">
            <v-tooltip
              :disabled="openMenus.width"
              location="end"
              :text="t('AnnotationLineWidth')"
            >
              <template #activator="{ props: tooltipProps }">
                <v-btn
                  v-bind="mergeProps(menuProps, tooltipProps)"
                  :aria-label="t('AnnotationLineWidth')"
                  icon
                  size="small"
                  variant="text"
                >
                  <div class="stacked-button-content">
                    <v-icon icon="mdi-format-line-weight" size="18" />
                    <span class="caption">{{ style.strokeWidth }}</span>
                  </div>
                </v-btn>
              </template>
            </v-tooltip>
          </template>
          <v-card class="pa-3 pb-0" width="220">
            <v-slider
              density="compact"
              :label="t('AnnotationLineWidth')"
              :max="16"
              :min="1"
              :model-value="style.strokeWidth"
              :step="1"
              thumb-label
              @update:model-value="update({ strokeWidth: $event })"
            />
          </v-card>
        </v-menu>
        <v-menu v-model="openMenus.dash" location="end">
          <template #activator="{ props: menuProps }">
            <v-tooltip
              :disabled="openMenus.dash"
              location="end"
              :text="t('AnnotationLineStyle')"
            >
              <template #activator="{ props: tooltipProps }">
                <v-btn
                  v-bind="mergeProps(menuProps, tooltipProps)"
                  :aria-label="t('AnnotationLineStyle')"
                  icon
                  size="small"
                  variant="text"
                >
                  <dash-preview :dash="currentDash.preview" />
                </v-btn>
              </template>
            </v-tooltip>
          </template>
          <v-list density="compact">
            <v-list-item
              v-for="dash in LINE_DASHES"
              :key="dash.value"
              :active="style.lineDash === dash.value"
              color="primary"
              :title="t(dash.label)"
              @click="update({ lineDash: dash.value })"
            >
              <template #prepend>
                <dash-preview class="mr-3" :dash="dash.preview" />
              </template>
            </v-list-item>
          </v-list>
        </v-menu>
        <annotation-color-button
          v-if="annotation.type !== 'arrow'"
          alpha
          icon="mdi-format-color-fill"
          :label="t('AnnotationFill')"
          :model-value="style.fill"
          @update:model-value="update({ fill: $event })"
        />
      </template>

      <template v-else-if="selection.kind === 'text'">
        <!-- Whether the buttons below format the selected text or the box. -->
        <v-tooltip
          location="end"
          :text="
            t(textSelection ? 'AnnotationScopeSelection' : 'AnnotationScopeBox')
          "
        >
          <template #activator="{ props: tooltipProps }">
            <v-icon
              v-bind="tooltipProps"
              class="my-1"
              :color="textSelection ? 'primary' : undefined"
              :icon="
                textSelection
                  ? 'mdi-format-text-variant-outline'
                  : 'mdi-form-textbox'
              "
              size="18"
            />
          </template>
        </v-tooltip>
        <v-divider class="toolbar-divider" />
        <toolbar-button
          :disabled="textFormat.fontSize >= FONT_SIZES[FONT_SIZES.length - 1]"
          icon="mdi-format-font-size-increase"
          :label="t('AnnotationLarger')"
          @click="stepFontSize(1)"
        />
        <v-tooltip location="end" :text="t('AnnotationFontSize')">
          <template #activator="{ props: tooltipProps }">
            <span v-bind="tooltipProps" class="font-size">{{
              textFormat.fontSize
            }}</span>
          </template>
        </v-tooltip>
        <toolbar-button
          :disabled="textFormat.fontSize <= FONT_SIZES[0]"
          icon="mdi-format-font-size-decrease"
          :label="t('AnnotationSmaller')"
          @click="stepFontSize(-1)"
        />
        <v-divider class="toolbar-divider" />
        <toolbar-button
          :active="textFormat.bold"
          icon="mdi-format-bold"
          :label="t('AnnotationBold')"
          @click="formatText('bold', { bold: !textFormat.bold })"
        />
        <toolbar-button
          :active="textFormat.italic"
          icon="mdi-format-italic"
          :label="t('AnnotationItalic')"
          @click="formatText('italic', { italic: !textFormat.italic })"
        />
        <toolbar-button
          :active="textFormat.underline"
          icon="mdi-format-underline"
          :label="t('AnnotationUnderline')"
          @click="formatText('underline', { underline: !textFormat.underline })"
        />
        <annotation-color-button
          icon="mdi-format-color-text"
          :label="t('AnnotationTextColor')"
          :model-value="textFormat.color"
          @update:model-value="
            formatText('color', { color: $event }, $event.slice(0, 7))
          "
        />
        <toolbar-button
          icon="mdi-format-clear"
          :label="t('AnnotationClearFormatting')"
          @click="formatText('clear')"
        />
        <v-divider class="toolbar-divider" />
        <toolbar-button
          v-for="align in TEXT_ALIGNS"
          :key="align.value"
          :active="style.align === align.value"
          :icon="align.icon"
          :label="t(align.label)"
          @click="update({ align: align.value })"
        />
        <annotation-color-button
          alpha
          icon="mdi-format-color-fill"
          :label="t('AnnotationBackground')"
          :model-value="style.background"
          @update:model-value="update({ background: $event })"
        />
      </template>

      <template v-else-if="selection.kind === 'icon'">
        <annotation-color-button
          :label="t('AnnotationIconColor')"
          :model-value="style.color"
          @update:model-value="update({ color: $event.slice(0, 7) })"
        />
        <toolbar-button
          :disabled="style.color === defaultIconColor"
          icon="mdi-restore"
          :label="t('AnnotationResetColor')"
          @click="update({ color: defaultIconColor })"
        />
      </template>

      <v-divider class="toolbar-divider" />
      <toolbar-button
        color="error"
        icon="mdi-delete-outline"
        :label="t('AnnotationDelete')"
        @click="emit('delete', selection)"
      />
      <toolbar-button
        icon="mdi-check"
        :label="t('AnnotationClose')"
        @click="store.selectAnnotation(null)"
      />
    </v-sheet>

    <v-sheet v-if="drawing" class="draw-hint" elevation="4" rounded="lg">
      <v-icon class="mr-2" icon="mdi-gesture-tap" size="18" />
      {{ t(DRAW_HINTS[drawing]) }} {{ t('DrawHintCancel') }}
    </v-sheet>
  </div>
</template>

<script setup>
import { computed, getCurrentInstance, h, mergeProps, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { VBtn, VTooltip } from 'vuetify/components'
import { getWeatherIconDefaultColor } from '@/utils/weatherIcons'

const emit = defineEmits(['delete'])
const store = inject('store')
const { t } = useI18n()

const FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64]
const LINE_DASHES = [
  { value: 'solid', label: 'AnnotationLineSolid', preview: null },
  { value: 'dashed', label: 'AnnotationLineDashed', preview: '6 4' },
  { value: 'dotted', label: 'AnnotationLineDotted', preview: '0.1 4' },
]
const TEXT_ALIGNS = [
  {
    value: 'left',
    label: 'AnnotationAlignLeft',
    icon: 'mdi-format-align-left',
  },
  {
    value: 'center',
    label: 'AnnotationAlignCenter',
    icon: 'mdi-format-align-center',
  },
  {
    value: 'right',
    label: 'AnnotationAlignRight',
    icon: 'mdi-format-align-right',
  },
]
const DRAW_HINTS = {
  arrow: 'DrawHintArrow',
  circle: 'DrawHintCircle',
  polygon: 'DrawHintPolygon',
  rectangle: 'DrawHintRectangle',
}

// Icon button with a tooltip; `active` highlights a toggled option.
const ToolbarButton = (props, { attrs }) =>
  h(
    VTooltip,
    { text: props.label, location: 'end' },
    {
      activator: ({ props: tooltipProps }) =>
        h(
          VBtn,
          mergeProps(tooltipProps, attrs, {
            'aria-label': props.label,
            'aria-pressed':
              props.active === undefined ? undefined : props.active,
            icon: props.icon,
            size: 'small',
            variant: props.active ? 'tonal' : 'text',
            color: props.active ? 'primary' : props.color,
            disabled: props.disabled,
          }),
        ),
    },
  )
ToolbarButton.props = ['label', 'icon', 'active', 'color', 'disabled']

// A short line drawn with the given dash pattern.
const DashPreview = (props) =>
  h('svg', { width: 22, height: 6, 'aria-hidden': 'true' }, [
    h('line', {
      x1: 2,
      y1: 3,
      x2: 20,
      y2: 3,
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-dasharray': props.dash,
      'stroke-linecap': 'round',
    }),
  ])
DashPreview.props = ['dash']

// Tooltips are hidden while their button's menu is open, so they don't
// cover it.
const openMenus = reactive({ width: false, dash: false })

const isAnimating = computed(() => store.getIsAnimating)

const drawing = computed(() => store.getAnnotationDrawing)
const selection = computed(() => store.getSelectedAnnotation)
const annotation = computed(
  () =>
    selection.value &&
    store.getAnnotation(selection.value.kind, selection.value.id),
)
const style = computed(() => annotation.value.style)

const currentDash = computed(() =>
  LINE_DASHES.find((dash) => dash.value === style.value.lineDash),
)
const defaultIconColor = computed(() =>
  getWeatherIconDefaultColor(annotation.value.slug),
)

const update = (patch) => {
  store.updateAnnotationStyle(selection.value.kind, selection.value.id, patch)
}

// The selected text's formatting while text is selected in the text box;
// the toolbar then formats that text instead of the whole box.
const textSelection = computed(() => {
  const textSelection = store.getTextSelection
  return selection.value?.kind === 'text' &&
    textSelection?.id === selection.value.id
    ? textSelection
    : null
})
const textFormat = computed(() => textSelection.value || style.value)

const { emitter } = getCurrentInstance().proxy

// Formats the selected text (EditableTextBox runs `command`), or else the
// whole box with `stylePatch`; clearing without a selection clears the
// formatting of all of the text.
const formatText = (command, stylePatch, value) => {
  const id = selection.value.id
  if (textSelection.value || !stylePatch) {
    emitter.emit('formatText', { id, command, value })
  } else {
    update(stylePatch)
  }
}

const stepFontSize = (direction) => {
  const size = textFormat.value.fontSize
  const next =
    direction > 0
      ? FONT_SIZES.find((s) => s > size)
      : [...FONT_SIZES].reverse().find((s) => s < size)
  if (next) formatText('fontSize', { fontSize: next }, next)
}
</script>

<style>
/* Outline of the selected weather icon or text box. */
.annotation-selected {
  outline: 2px dashed rgb(33, 150, 243) !important;
  outline-offset: -2px;
}
</style>

<style scoped>
.annotation-toolbar {
  inset: 0;
  /* Covers the map to place its children; ol.css turns pointer events back
     on for controls, so this must win to let clicks reach the map. */
  pointer-events: none !important;
  position: absolute;
  z-index: 5;
}
.toolbar-sheet {
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 2px;
  left: 8px;
  max-height: calc(100% - 16px);
  overflow-y: auto;
  padding: 6px 4px;
  pointer-events: auto;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
}
.toolbar-divider {
  margin: 2px 0;
  width: 70%;
}
.stacked-button-content {
  align-items: center;
  display: flex;
  flex-direction: column;
  line-height: 1;
}
.caption {
  font-size: 0.7rem;
}
.font-size {
  font-size: 0.875rem;
  text-align: center;
}
.draw-hint {
  font-size: 0.875rem;
  left: 50%;
  max-width: calc(100% - 16px);
  padding: 8px 12px;
  pointer-events: auto;
  position: absolute;
  top: 8px;
  transform: translateX(-50%);
}
</style>
