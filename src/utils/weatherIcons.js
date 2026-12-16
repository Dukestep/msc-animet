// Meteocons (MIT, https://github.com/basmilius/meteocons), bundled so icons
// work offline and can be recoloured and drawn into the export without CORS.
// The monochrome set is drawn in a single colour.
import clearDay from '@meteocons/svg-static/monochrome/clear-day.svg?raw'
import cloudy from '@meteocons/svg-static/monochrome/cloudy.svg?raw'
import drizzle from '@meteocons/svg-static/monochrome/drizzle.svg?raw'
import extremeRain from '@meteocons/svg-static/monochrome/extreme-rain.svg?raw'
import extremeSnow from '@meteocons/svg-static/monochrome/extreme-snow.svg?raw'
import fog from '@meteocons/svg-static/monochrome/fog.svg?raw'
import hail from '@meteocons/svg-static/monochrome/hail.svg?raw'
import hurricane from '@meteocons/svg-static/monochrome/hurricane.svg?raw'
import partlyCloudyDay from '@meteocons/svg-static/monochrome/partly-cloudy-day.svg?raw'
import rain from '@meteocons/svg-static/monochrome/rain.svg?raw'
import sleet from '@meteocons/svg-static/monochrome/sleet.svg?raw'
import smoke from '@meteocons/svg-static/monochrome/smoke.svg?raw'
import snow from '@meteocons/svg-static/monochrome/snow.svg?raw'
import sunHot from '@meteocons/svg-static/monochrome/sun-hot.svg?raw'
import thermometerColder from '@meteocons/svg-static/monochrome/thermometer-colder.svg?raw'
import thunderstorms from '@meteocons/svg-static/monochrome/thunderstorms.svg?raw'
import tornado from '@meteocons/svg-static/monochrome/tornado.svg?raw'
import wind from '@meteocons/svg-static/monochrome/wind.svg?raw'

import { renderSvgIcon } from './svgIcon'

// `color` is the icon's colour until the user picks another.
export const WEATHER_ICONS = [
  { slug: 'clear-day', labelKey: 'IconClear', svg: clearDay, color: '#FB8C00' },
  {
    slug: 'partly-cloudy-day',
    labelKey: 'IconPartlyCloudy',
    svg: partlyCloudyDay,
    color: '#FB8C00',
  },
  { slug: 'cloudy', labelKey: 'IconCloudy', svg: cloudy, color: '#616161' },
  { slug: 'drizzle', labelKey: 'IconDrizzle', svg: drizzle, color: '#1E88E5' },
  { slug: 'rain', labelKey: 'IconRain', svg: rain, color: '#1E88E5' },
  {
    slug: 'extreme-rain',
    labelKey: 'IconHeavyRain',
    svg: extremeRain,
    color: '#0D47A1',
  },
  { slug: 'sleet', labelKey: 'IconSleet', svg: sleet, color: '#00ACC1' },
  { slug: 'snow', labelKey: 'IconSnow', svg: snow, color: '#00ACC1' },
  {
    slug: 'extreme-snow',
    labelKey: 'IconHeavySnow',
    svg: extremeSnow,
    color: '#0D47A1',
  },
  { slug: 'hail', labelKey: 'IconHail', svg: hail, color: '#00ACC1' },
  {
    slug: 'thunderstorms',
    labelKey: 'IconThunderstorm',
    svg: thunderstorms,
    color: '#8E24AA',
  },
  { slug: 'fog', labelKey: 'IconFog', svg: fog, color: '#616161' },
  { slug: 'wind', labelKey: 'IconWind', svg: wind, color: '#616161' },
  { slug: 'tornado', labelKey: 'IconTornado', svg: tornado, color: '#D81B60' },
  {
    slug: 'hurricane',
    labelKey: 'IconHurricane',
    svg: hurricane,
    color: '#D81B60',
  },
  { slug: 'smoke', labelKey: 'IconSmoke', svg: smoke, color: '#795548' },
  { slug: 'sun-hot', labelKey: 'IconHeat', svg: sunHot, color: '#E53935' },
  {
    slug: 'thermometer-colder',
    labelKey: 'IconCold',
    svg: thermometerColder,
    color: '#1E88E5',
  },
]

const iconsBySlug = Object.fromEntries(WEATHER_ICONS.map((i) => [i.slug, i]))

export function getWeatherIconDefaultColor(slug) {
  return iconsBySlug[slug].color
}

// The icon's SVG markup in `color`. `idPrefix` keeps mask ids unique when
// the same icon is on the map twice.
export function getWeatherIconSvg(slug, color, options = {}) {
  return renderSvgIcon(iconsBySlug[slug].svg, { color, ...options })
}

// Data URL of the icon in its default colour, for menus. Base64, since
// ol-contextmenu puts it in an unquoted CSS url(), which the icons' own
// url(#…) would break.
export function getWeatherIconUrl(slug) {
  return `data:image/svg+xml;base64,${btoa(getWeatherIconSvg(slug, iconsBySlug[slug].color))}`
}
