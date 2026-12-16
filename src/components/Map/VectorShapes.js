import { ref, toRaw } from 'vue'
import VectorSource from 'ol/source/Vector'
import VectorLayer from 'ol/layer/Vector'
import Draw, { createBox } from 'ol/interaction/Draw'
import Modify from 'ol/interaction/Modify'
import Translate from 'ol/interaction/Translate'
import { Collection } from 'ol'
import { never } from 'ol/events/condition'
import { Style, Stroke, Fill } from 'ol/style'
import { Point } from 'ol/geom'
import RegularShape from 'ol/style/RegularShape'
import { getCenter, getHeight, getWidth } from 'ol/extent.js'

import {
  DEFAULT_SHAPE_STYLE,
  lineDashArray,
  toRgba,
} from '@/utils/annotationStyles'

const SHAPE_ID_PROPERTY = 'shapeId'
// Set on the copies drawn into the animation export: line widths are scaled
// by it and the selection halo is left out.
export const EXPORT_SCALE_PROPERTY = 'exportScale'

const HALO_COLOR = 'rgba(33, 150, 243, 0.45)'
const HIT_TOLERANCE = 6

// getStyle(id) returns a shape's style from the store; isSelected(id) whether
// it is the selected annotation. onCreate({ id, type }) is called when a shape
// is drawn, onSelect(id) when one is clicked or dragged (null for a click
// that missed every shape), and onDrawingChange with the shape type being
// drawn (or null).
export function useVectorShapes(
  reactiveMapObj,
  { getStyle, isSelected, onCreate, onSelect, onDrawingChange },
) {
  // Through Vue's proxy, the map's interaction and layer collections hand
  // back proxies, so removeInteraction/removeLayer can't find the originals.
  const mapObj = toRaw(reactiveMapObj)
  const shapes = {}
  // Deleted shapes, kept while their deletion can be undone.
  const deletedShapes = {}
  let shapeIndex = 0
  let activeDraw = null
  const drawing = ref(false)

  function shapeStyle(feature) {
    return getStyle(feature.get(SHAPE_ID_PROPERTY)) || DEFAULT_SHAPE_STYLE
  }

  // Line width and selection state for a feature on the map or in the export.
  function strokeParams(feature) {
    const style = shapeStyle(feature)
    const scale = feature.get(EXPORT_SCALE_PROPERTY)
    const width = style.strokeWidth * (scale || 1)
    return {
      style,
      width,
      selected: !scale && isSelected(feature.get(SHAPE_ID_PROPERTY)),
      stroke: new Stroke({
        color: toRgba(style.stroke),
        width,
        lineDash: lineDashArray(style.lineDash, width),
        lineCap: style.lineDash === 'dotted' ? 'round' : 'butt',
        lineJoin: 'round',
      }),
    }
  }

  function haloStroke(width) {
    return new Stroke({
      color: HALO_COLOR,
      width: width + 8,
      lineJoin: 'round',
    })
  }

  function areaStyleFunction(feature) {
    const { style, width, selected, stroke } = strokeParams(feature)
    const geometry = (f) => f.get('modifyGeometry')?.geometry || f.getGeometry()
    const styles = []
    if (selected) {
      styles.push(new Style({ geometry, stroke: haloStroke(width) }))
    }
    styles.push(
      new Style({
        geometry,
        fill: new Fill({ color: toRgba(style.fill) }),
        stroke,
      }),
    )
    return styles
  }

  function arrowStyleFunction(feature) {
    const { style, width, selected, stroke } = strokeParams(feature)
    const geometry = feature.getGeometry()
    const start = geometry.getCoordinateAt(0)
    const end = geometry.getCoordinateAt(1)
    const rotation = Math.atan2(end[1] - start[1], end[0] - start[0])
    const headRadius = 4 + width * 2

    const head = (fillColor, radius) =>
      new Style({
        geometry: new Point(end),
        image: new RegularShape({
          fill: new Fill({ color: fillColor }),
          points: 3,
          radius,
          rotation: -rotation,
          angle: Math.PI / 2,
        }),
      })

    const styles = []
    if (selected) {
      styles.push(new Style({ stroke: haloStroke(width) }))
      styles.push(head(HALO_COLOR, headRadius + 6))
    }
    styles.push(new Style({ stroke }))
    styles.push(head(toRgba(style.stroke), headRadius))
    return styles
  }

  function stopDrawing() {
    if (!activeDraw) return
    mapObj.removeInteraction(activeDraw.draw)
    document.removeEventListener('keydown', activeDraw.onKeyDown)
    mapObj
      .getViewport()
      .removeEventListener('contextmenu', activeDraw.onContextMenu)
    if (!activeDraw.finished) {
      mapObj.removeLayer(activeDraw.layer)
    }
    activeDraw = null
    drawing.value = false
    onDrawingChange(null)
  }

  function addGeometry(type, styleFunction, drawParams, modifyParams, options) {
    stopDrawing()
    const source = new VectorSource()
    const layer = new VectorLayer({
      zIndex: 9999,
      source,
      style: styleFunction,
    })
    mapObj.addLayer(layer)

    const draw = new Draw({ source, stopClick: true, ...drawParams })
    activeDraw = {
      draw,
      layer,
      finished: false,
      onKeyDown: (event) => {
        if (event.key === 'Escape') stopDrawing()
      },
      onContextMenu: (event) => {
        event.preventDefault()
        stopDrawing()
      },
    }
    document.addEventListener('keydown', activeDraw.onKeyDown)
    mapObj
      .getViewport()
      .addEventListener('contextmenu', activeDraw.onContextMenu)

    draw.on('drawend', (evt) => {
      activeDraw.finished = true
      stopDrawing()

      const id = `shape-${shapeIndex++}`
      const feature = evt.feature
      feature.set(SHAPE_ID_PROPERTY, id)

      const modify = new Modify({
        source,
        features: new Collection([feature]),
        pixelTolerance: 10,
        ...modifyParams(source),
      })
      const translate = new Translate({
        features: new Collection([feature]),
        hitTolerance: HIT_TOLERANCE,
        condition: options.translateCondition?.(feature),
      })
      translate.setActive(false)

      modify.on('modifystart', (event) => {
        onSelect(id)
        options.modifyStart?.(event)
      })
      if (options.modifyEnd) modify.on('modifyend', options.modifyEnd)
      translate.on('translatestart', () => onSelect(id))

      shapes[id] = {
        feature,
        layer,
        modify,
        translate,
        interactionOrder: options.interactionOrder,
      }
      for (const name of options.interactionOrder) {
        mapObj.addInteraction(shapes[id][name])
      }
      onCreate({ id, type })
    })

    mapObj.addInteraction(draw)
    drawing.value = true
    onDrawingChange(type)
  }

  function shapeIdAtPixel(pixel) {
    return mapObj.forEachFeatureAtPixel(
      pixel,
      (feature) => feature.get(SHAPE_ID_PROPERTY),
      {
        hitTolerance: HIT_TOLERANCE,
        layerFilter: (layer) =>
          Object.values(shapes).some((shape) => shape.layer === layer),
      },
    )
  }

  // Only one shape can be dragged at a time, so overlapping shapes don't move
  // together.
  function enableDragOnly(id) {
    for (const [shapeId, shape] of Object.entries(shapes)) {
      shape.translate.setActive(shapeId === id)
    }
  }

  // With a mouse, the shape under the pointer can be dragged.
  mapObj.on('pointermove', (evt) => {
    if (evt.dragging || drawing.value) return
    const id = shapeIdAtPixel(evt.pixel)
    enableDragOnly(id)
    mapObj.getViewport().style.cursor = id ? 'move' : ''
  })

  // Touch has no hover, so a press decides instead: only the selected shape
  // under the finger can be dragged (tap to select, then drag), and a drag
  // starting anywhere else pans the map. Captured on the map's element so it
  // runs before OpenLayers handles the same press.
  mapObj.getTargetElement().addEventListener(
    'pointerdown',
    (evt) => {
      if (drawing.value || evt.pointerType === 'mouse') return
      const id = shapeIdAtPixel(mapObj.getEventPixel(evt))
      enableDragOnly(id && isSelected(id) ? id : null)
    },
    true,
  )

  mapObj.on('click', (evt) => {
    if (drawing.value) return
    onSelect(shapeIdAtPixel(evt.pixel) ?? null)
  })

  // Takes a shape off the map, keeping it until restoreShape or forgetShape.
  function deleteShape(id) {
    const shape = shapes[id]
    if (!shape) return
    mapObj.removeInteraction(shape.modify)
    mapObj.removeInteraction(shape.translate)
    mapObj.removeLayer(shape.layer)
    mapObj.getViewport().style.cursor = ''
    deletedShapes[id] = shape
    delete shapes[id]
  }

  function restoreShape(id) {
    const shape = deletedShapes[id]
    if (!shape) return
    mapObj.addLayer(shape.layer)
    for (const name of shape.interactionOrder) {
      mapObj.addInteraction(shape[name])
    }
    shape.translate.setActive(false)
    shapes[id] = shape
    delete deletedShapes[id]
  }

  function forgetShape(id) {
    delete deletedShapes[id]
  }

  // Moves the shapes, deleted ones included, into a new map projection. A
  // circle's radius is converted along one direction only, so it can change
  // size slightly.
  function transformShapes(from, to) {
    ;[...Object.values(shapes), ...Object.values(deletedShapes)].forEach(
      (shape) => shape.feature.getGeometry().transform(from, to),
    )
  }

  // Redraws the shapes after a style or selection change.
  function refresh() {
    Object.values(shapes).forEach((shape) => shape.feature.changed())
  }

  function addArrow() {
    function isPixelNear([x1, y1], [x2, y2], tolerance) {
      return Math.hypot(x2 - x1, y2 - y1) <= tolerance
    }
    addGeometry(
      'arrow',
      arrowStyleFunction,
      { type: 'LineString', maxPoints: 2 },
      () => ({ insertVertexCondition: never }),
      {
        interactionOrder: ['modify', 'translate'],
        // Leave the ends to the Modify interaction.
        translateCondition: (feature) => (event) => {
          const pixel = mapObj.getPixelFromCoordinate(event.coordinate)
          const coordinates = feature.getGeometry().getCoordinates()
          return !coordinates.some((c) =>
            isPixelNear(pixel, mapObj.getPixelFromCoordinate(c), 10),
          )
        },
      },
    )
  }

  function calculateCenter(geometry) {
    let center, coordinates, minRadius
    const type = geometry.getType()
    if (type === 'Polygon') {
      let x = 0
      let y = 0
      let i = 0
      coordinates = geometry.getCoordinates()[0].slice(1)
      coordinates.forEach(function (coordinate) {
        x += coordinate[0]
        y += coordinate[1]
        i++
      })
      center = [x / i, y / i]
    } else if (type === 'LineString') {
      center = geometry.getCoordinateAt(0.5)
      coordinates = geometry.getCoordinates()
    } else {
      center = getCenter(geometry.getExtent())
    }
    let sqDistances
    if (coordinates) {
      sqDistances = coordinates.map(function (coordinate) {
        const dx = coordinate[0] - center[0]
        const dy = coordinate[1] - center[1]
        return dx * dx + dy * dy
      })
      minRadius = Math.sqrt(Math.max.apply(Math, sqDistances)) / 3
    } else {
      minRadius =
        Math.max(
          getWidth(geometry.getExtent()),
          getHeight(geometry.getExtent()),
        ) / 3
    }
    return {
      center: center,
      coordinates: coordinates,
      minRadius: minRadius,
      sqDistances: sqDistances,
    }
  }

  function addBox() {
    function modifyParams(source) {
      const defaultStyle = new Modify({ source: source })
        .getOverlay()
        .getStyleFunction()
      return {
        deleteCondition: never,
        insertVertexCondition: never,
        // Dragging a corner scales and rotates the box about its centre.
        style: function (feature) {
          feature.get('features').forEach(function (modifyFeature) {
            const modifyGeometry = modifyFeature.get('modifyGeometry')
            if (modifyGeometry) {
              const point = feature.getGeometry().getCoordinates()
              let modifyPoint = modifyGeometry.point
              if (!modifyPoint) {
                // save the initial geometry and vertex position
                modifyPoint = point
                modifyGeometry.point = modifyPoint
                modifyGeometry.geometry0 = modifyGeometry.geometry
                // get anchor and minimum radius of vertices to be used
                const result = calculateCenter(modifyGeometry.geometry0)
                modifyGeometry.center = result.center
                modifyGeometry.minRadius = result.minRadius
              }

              const center = modifyGeometry.center
              const minRadius = modifyGeometry.minRadius
              let dx, dy
              dx = modifyPoint[0] - center[0]
              dy = modifyPoint[1] - center[1]
              const initialRadius = Math.sqrt(dx * dx + dy * dy)
              if (initialRadius > minRadius) {
                const initialAngle = Math.atan2(dy, dx)
                dx = point[0] - center[0]
                dy = point[1] - center[1]
                const currentRadius = Math.sqrt(dx * dx + dy * dy)
                if (currentRadius > 0) {
                  const currentAngle = Math.atan2(dy, dx)
                  const geometry = modifyGeometry.geometry0.clone()
                  geometry.scale(
                    currentRadius / initialRadius,
                    undefined,
                    center,
                  )
                  geometry.rotate(currentAngle - initialAngle, center)
                  modifyGeometry.geometry = geometry
                }
              }
            }
          })
          return defaultStyle(feature)
        },
      }
    }
    addGeometry(
      'rectangle',
      areaStyleFunction,
      { type: 'Circle', geometryFunction: createBox() },
      modifyParams,
      {
        interactionOrder: ['translate', 'modify'],
        modifyStart: (event) => {
          event.features.forEach((feature) => {
            feature.set(
              'modifyGeometry',
              { geometry: feature.getGeometry().clone() },
              true,
            )
          })
        },
        modifyEnd: (event) => {
          event.features.forEach((feature) => {
            const modifyGeometry = feature.get('modifyGeometry')
            if (modifyGeometry) {
              feature.setGeometry(modifyGeometry.geometry)
              feature.unset('modifyGeometry', true)
            }
          })
        },
      },
    )
  }

  function addCircle() {
    addGeometry('circle', areaStyleFunction, { type: 'Circle' }, () => ({}), {
      interactionOrder: ['translate', 'modify'],
    })
  }

  function addPolygon() {
    addGeometry('polygon', areaStyleFunction, { type: 'Polygon' }, () => ({}), {
      interactionOrder: ['translate', 'modify'],
    })
  }

  return {
    addArrow,
    addBox,
    addCircle,
    addPolygon,
    deleteShape,
    drawing,
    forgetShape,
    refresh,
    restoreShape,
    stopDrawing,
    transformShapes,
  }
}
