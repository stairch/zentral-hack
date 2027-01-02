// 3D climb of the partner search homepage, loaded on demand by partner-journey.tsx.
// Plain Three.js without React, so scrolling never causes a React render.
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
  WebGLRenderer
} from "three"

export type JourneyStepId =
  | "start"
  | "search"
  | "talents"
  | "hours"
  | "challenges"
  | "bronze"
  | "silver"
  | "gold"
  | "summit"

interface MountainSceneOptions {
  // Sticky viewport-sized element, receives the canvas
  stage: HTMLElement
  // Scrolling element around stage and steps
  journey: HTMLElement
  // Steps in scroll order. Their first child is the panel that fades in and out.
  steps: { id: JourneyStepId; element: HTMLElement }[]
  // The mountain of the first step starts below this element
  startAnchor: HTMLElement
  participants: number
  flagText: string
  reducedMotion: boolean
  onDaylightChange: (isDay: boolean) => void
  onCount: (count: number) => void
  onContextLost: () => void
}

export interface MountainScene {
  setFlagText: (text: string) => void
  // Call when the text layout changed without a resize, e.g. after a language switch
  measure: () => void
  dispose: () => void
}

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const smooth = (value: number) => {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const color = (css: string) => new Color().setStyle(css, LinearSRGBColorSpace)
const at = (x: number, y: number, z: number) => new Vector3(x, y, z)

// Ridge, exactly the silhouette of the logo
const RIDGE = (
  [
    [0, 0],
    [18, 30],
    [34.8, 54.8],
    [47.5, 39],
    [58, 54],
    [82.3, 91],
    [94.7, 71],
    [104, 80],
    [118.9, 122],
    [136, 88],
    [144.3, 109.3],
    [163, 72],
    [178.5, 53.3],
    [188, 80],
    [202.1, 100.8],
    [215, 72],
    [229, 46],
    [238.7, 70.3],
    [257, 39],
    [270.2, 54.8],
    [287, 30],
    [305, 0]
  ] as const
).map(([x, height]) => [(x - 152.5) / 30, height / 30] as const)
const RIDGE_END = RIDGE[RIDGE.length - 1][0]
const SUMMIT = at((118.9 - 152.5) / 30, 122 / 30, 0)
const DEPTH = 3.9

function ridgeHeight(x: number) {
  if (x <= RIDGE[0][0] || x >= RIDGE_END) return 0
  let i = 1
  while (RIDGE[i][0] < x) i++
  const [a, b] = [RIDGE[i - 1], RIDGE[i]]
  return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]))
}

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function noise(x: number, y: number) {
  const a = Math.floor(x)
  const b = Math.floor(y)
  const u = smooth(x - a)
  return mix(mix(hash(a, b), hash(a + 1, b), u), mix(hash(a, b + 1), hash(a + 1, b + 1), u), smooth(y - b))
}

function terrainHeight(x: number, z: number) {
  const distance = Math.abs(z)
  const coarse = noise(x * 1.5 + 7, z * 1.5 + 3)
  const fine = noise(x * 3.7, z * 3.7 + 9)
  const away = clamp(distance * 0.8)
  const falloff = Math.pow(clamp(1 - distance / DEPTH), 1.6)
  return Math.max(
    0,
    ridgeHeight(x + (coarse - 0.5) * 1.5 * away) * falloff * (1 + (fine - 0.5) * 0.55 * away) +
      (noise(x * 0.9, z * 0.9) - 0.45) * 0.9 * away * falloff
  )
}

function createTerrainGeometry() {
  const xs = [-5.6, -5.35]
  RIDGE.forEach(([x], i) => {
    if (i === 0) return
    const from = RIDGE[i - 1][0]
    const count = Math.ceil((x - from) / 0.17)
    for (let k = 0; k < count; k++) xs.push(mix(from, x, k / count))
  })
  xs.push(RIDGE_END, 5.35, 5.6)

  const rows = 15
  const vertices: number[] = []
  const indices: number[] = []
  for (let b = 0; b <= rows * 2; b++) {
    const k = b - rows
    const z = Math.sign(k) * DEPTH * Math.pow(Math.abs(k) / rows, 1.2)
    xs.forEach((x, a) => {
      // The ridge itself stays untouched so it matches the logo
      const jitter = z ? 1 : 0
      const px = x + (hash(a, b) - 0.5) * 0.13 * jitter
      const pz = z + (hash(b, a + 50) - 0.5) * 0.16 * jitter
      vertices.push(px, terrainHeight(px, pz), pz)
      if (a && b) {
        const q = b * xs.length + a
        const o = q - xs.length
        if ((a + b) % 2) indices.push(o - 1, q - 1, o, o, q - 1, q)
        else indices.push(o - 1, q, o, o - 1, q - 1, q)
      }
    })
  }

  const indexed = new BufferGeometry()
  indexed.setAttribute("position", new Float32BufferAttribute(vertices, 3))
  indexed.setIndex(indices)
  const flat = indexed.toNonIndexed()
  flat.computeVertexNormals()
  indexed.dispose()
  return flat
}

function createRidgeLineGeometry() {
  const path: Vector3[] = []
  for (let i = 1; i < RIDGE.length; i++) {
    for (let k = 0; k < 12; k++) {
      const t = k / 12
      path.push(at(mix(RIDGE[i - 1][0], RIDGE[i][0], t), mix(RIDGE[i - 1][1], RIDGE[i][1], t) + 0.01, 0))
    }
  }
  return new TubeGeometry(new CatmullRomCurve3(path), 1000, 0.05, 8)
}

// One light per participant
function createLightsGeometry(count: number) {
  const positions: number[] = []
  const order: number[] = []
  for (let i = 0; order.length < count && i < 9000; i++) {
    const x = -4.6 + hash(i, 1) * 9.2
    const z = (hash(i, 2) * 2 - 1) * 2.9
    const y = terrainHeight(x, z)
    if (y > 0.35 && y < 3.2) {
      positions.push(x, y + 0.05, z)
      order.push(order.length / count)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setAttribute("o", new Float32BufferAttribute(order, 1))
  return geometry
}

// Fixed position of every step on the timeline all effects below refer to, also if a package step is missing
const TIMELINE: JourneyStepId[] = [
  "start",
  "search",
  "talents",
  "hours",
  "challenges",
  "bronze",
  "silver",
  "gold",
  "summit"
]
const CAMERA: Record<JourneyStepId, { position: Vector3; target: Vector3; shift: number }> = {
  start: { position: at(0, 4.4, 17), target: at(0, 6.1, 0), shift: 0 },
  search: { position: at(-4.6, 2.3, 10.4), target: at(0, 1.6, 0), shift: 0.22 },
  talents: { position: at(5.2, 2.7, 9.4), target: at(0, 1.55, 0), shift: 0.22 },
  hours: { position: at(10.5, 3.1, 3.6), target: at(0, 1.5, 0), shift: 0.22 },
  challenges: { position: at(4.6, 9.8, 7.2), target: at(0, 0.7, 0), shift: 0.22 },
  bronze: { position: at(6.8, 2.1, 8.6), target: at(0, 1.25, 0), shift: 0.22 },
  silver: { position: at(2.4, 2.9, 9.4), target: at(-0.2, 1.7, 0), shift: 0.22 },
  gold: { position: at(-3.2, 3.8, 7.6), target: at(-0.7, 2.7, 0), shift: 0.22 },
  summit: { position: at(-0.9, 4.75, 4.3), target: at(-0.5, 4.72, 0), shift: 0.22 }
}
// Height range of the mountain that lights up with each package
const TIER_BANDS = [
  { index: 5, from: 0.45, to: 1.6, color: color("#cd7f32") },
  { index: 6, from: 1.6, to: 2.85, color: color("#cfd4da") },
  { index: 7, from: 2.85, to: 4.4, color: color("#f2c94c") }
]
const WHITE = color("#ffffff")
const VIOLET = color("#530a5d")
const FIELD_OF_VIEW = 34
const MOBILE_MAX_WIDTH = 800
// Keeps rendering this long after the last scroll, so the camera and the flag can settle
const SETTLE_MS = 3500

// Adaptive resolution: lower the pixel ratio when a batch of frames is slower than about 50 fps
const QUALITY_BATCH = 30
const QUALITY_SLOW_FRAME_MS = 20
const MIN_PIXEL_RATIO = 1

const FLAG_WIDTH = 1280
const FLAG_HEIGHT = 512

export async function createMountainScene(options: MountainSceneOptions): Promise<MountainScene> {
  const { stage, journey, steps, startAnchor, participants, reducedMotion } = options
  const panels = steps.map(({ element }) => element.firstElementChild as HTMLElement)
  const timelineIndexes = steps.map(({ id }) => TIMELINE.indexOf(id))

  // A fresh canvas per scene, a lost context cannot be reused on remount
  const canvas = document.createElement("canvas")
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
  const isMobile = () => stage.clientWidth <= MOBILE_MAX_WIDTH
  let pixelRatio = Math.min(window.devicePixelRatio, isMobile() ? 1.75 : 2)
  renderer.setPixelRatio(pixelRatio)
  // Colors are brand colors in the shaders already, so skip the conversion
  renderer.outputColorSpace = LinearSRGBColorSpace

  const scene = new Scene()
  const background = VIOLET.clone()
  scene.background = background
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 80)

  const mountain = {
    light: { value: at(0.5, 0.7, 0.6) },
    night: { value: 0 },
    lines: { value: 0 },
    bandFrom: { value: 0 },
    bandTo: { value: 0 },
    band: { value: 0 },
    bandColor: { value: color("#e6ff17") },
    ground: { value: WHITE.clone() },
    flatness: { value: 1 }
  }
  scene.add(
    new Mesh(
      createTerrainGeometry(),
      new ShaderMaterial({
        uniforms: mountain,
        side: DoubleSide,
        vertexShader: `varying vec3 P; varying vec3 N;
void main() { P = position; N = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `uniform vec3 light, bandColor, ground;
uniform float flatness, night, lines, bandFrom, bandTo, band;
varying vec3 P; varying vec3 N;
void main() {
  vec3 n = normalize(N);
  if (n.y < 0.) n = -n;
  float d = clamp(dot(n, normalize(light)), 0., 1.);
  vec3 shade = vec3(.165, .012, .196), bright = vec3(.63, .33, .72);
  vec3 c = mix(shade, bright, pow(d, 1.25));
  c = mix(c, shade + d * vec3(.17, .05, .21), night);
  float q = P.y / .2;
  float line = 1. - smoothstep(.0, 1.3, abs(fract(q - .5) - .5) / fwidth(q));
  c = mix(c, vec3(.835, .76, .97), line * lines * .55);
  float w = fwidth(P.y);
  float inside = smoothstep(bandFrom - w, bandFrom + w, P.y) * (1. - smoothstep(bandTo - w, bandTo + w, P.y));
  c = mix(c, bandColor * (.42 + .62 * d), inside * band);
  c *= 1. - (1. - inside) * band * .35;
  c = mix(c, vec3(.325, .039, .365) * (.72 + .5 * d), flatness);
  c = mix(ground, c, smoothstep(.0, .55, P.y));
  gl_FragColor = vec4(c, 1.);
}`
      })
    )
  )
  scene.add(new Mesh(createRidgeLineGeometry(), new MeshBasicMaterial({ color: color("#e6ff17") })))

  const lights = { amount: { value: 0 }, dpr: { value: pixelRatio } }
  const lightPoints = new Points(
    createLightsGeometry(participants),
    new ShaderMaterial({
      uniforms: lights,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float o; uniform float amount, dpr; varying float A;
void main() {
  A = smoothstep(o, o + .04, amount * 1.05);
  vec4 m = modelViewMatrix * vec4(position, 1.);
  gl_PointSize = A * dpr * 150. / -m.z;
  gl_Position = projectionMatrix * m;
}`,
      fragmentShader: `varying float A;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  gl_FragColor = vec4(.902, 1., .09, (1. - smoothstep(.5, .62, d)) * A);
}`
    })
  )
  scene.add(lightPoints)

  const pole = new Mesh(
    new CylinderGeometry(0.018, 0.018, 1.15, 10),
    new MeshBasicMaterial({ color: 0xffffff })
  )
  pole.position.copy(SUMMIT).add(at(0, 0.55, 0))
  scene.add(pole)

  const flagCanvas = document.createElement("canvas")
  flagCanvas.width = FLAG_WIDTH
  flagCanvas.height = FLAG_HEIGHT
  const flagTexture = new CanvasTexture(flagCanvas)
  flagTexture.anisotropy = 8
  const flag = { map: { value: flagTexture }, time: { value: 0 }, unfurl: { value: 0.001 } }
  const flagMesh = new Mesh(
    new PlaneGeometry(1.5, 0.6, 48, 12).translate(0.75, 0, 0),
    new ShaderMaterial({
      uniforms: flag,
      side: DoubleSide,
      vertexShader: `uniform float time, unfurl; varying vec2 v; varying float S;
void main() {
  v = uv;
  vec3 q = position;
  q.x *= unfurl;
  float a = uv.x * .13;
  q.z += sin(uv.x * 7. - time * 3.) * a;
  q.y += sin(uv.x * 4. - time * 2.) * a * .25;
  S = cos(uv.x * 7. - time * 3.) * uv.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.);
}`,
      fragmentShader: `uniform sampler2D map; varying vec2 v; varying float S;
void main() { gl_FragColor = vec4(texture2D(map, v).rgb * (.95 + .07 * S), 1.); }`
    })
  )
  flagMesh.position.copy(SUMMIT).add(at(0.02, 0.82, 0))
  scene.add(flagMesh)

  let flagText = options.flagText
  // next/font generates the family name, so read it from the variable set on <body>
  const fontFamily =
    getComputedStyle(document.body).getPropertyValue("--font-space-grotesk").trim() || "sans-serif"
  const drawFlag = () => {
    const context = flagCanvas.getContext("2d")
    if (!context) return
    context.fillStyle = "#e6ff17"
    context.fillRect(0, 0, FLAG_WIDTH, FLAG_HEIGHT)
    context.fillStyle = "#530a5d"
    context.textAlign = "center"
    context.textBaseline = "middle"
    const referenceSize = 226
    context.font = `700 ${referenceSize}px ${fontFamily}`
    const fitted = (referenceSize * 1120) / Math.max(1, context.measureText(flagText).width)
    context.font = `700 ${Math.floor(clamp(fitted, 40, referenceSize))}px ${fontFamily}`
    context.fillText(flagText, FLAG_WIDTH / 2, 268)
    flagTexture.needsUpdate = true
  }

  let disposed = false
  let width = 0
  let height = 0
  // Scroll position at which each step is centered
  let centers: number[] = []
  let startOffset = 0

  const position = at(0, 0, 0)
  const target = at(0, 0, 0)
  let progress = -1
  let awakeUntil = 0
  let frame = 0
  let visible = true
  let previous = 0
  let time = 0
  let batchFrames = 0
  let batchTime = 0
  let adaptive = true
  // Ratio and frame time before the last reduction, to check whether it helped
  let beforeReduction: { pixelRatio: number; frameTime: number } | null = null
  let isDay: boolean | null = null
  let shownCount = -1
  const shownOpacity = panels.map(() => -1)

  const applySize = () => {
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(width, height, false)
    lights.dpr.value = pixelRatio
  }

  // Runs after layout changes only, never per frame
  const measure = () => {
    if (disposed) return
    const nextWidth = stage.clientWidth
    const nextHeight = stage.clientHeight
    if (!nextWidth || !nextHeight) return
    // Mobile browsers resize constantly while the address bar moves, so only touch the canvas on real changes
    if (nextWidth !== width || nextHeight !== height) {
      width = nextWidth
      height = nextHeight
      camera.aspect = width / height
      applySize()
    }
    centers = steps.map(({ element }, i) => {
      if (i === 0) return 0
      const rect = element.getBoundingClientRect()
      return rect.top + window.scrollY + Math.max(0, (rect.height - height) / 2)
    })
    // Moves the first view down so the summit starts below the text
    const view = 2 * Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180)) * 17 * (isMobile() ? 1.55 : 1)
    startOffset =
      height * (0.5 + (6.1 - 4.2) / view) -
      (startAnchor.offsetTop + startAnchor.offsetHeight + Math.max(20, height * 0.03))
    wake()
  }

  // Current place on the timeline, fractional between two steps
  const scrollProgress = () => {
    const y = window.scrollY
    if (y <= 0) return 0
    for (let i = 1; i < centers.length; i++) {
      if (y < centers[i]) {
        const t = (y - centers[i - 1]) / (centers[i] - centers[i - 1])
        return mix(timelineIndexes[i - 1], timelineIndexes[i], t)
      }
    }
    return timelineIndexes[timelineIndexes.length - 1]
  }

  const adaptQuality = (frameTime: number) => {
    batchFrames++
    // The first frames after waking up are not representative
    if (batchFrames <= 5) return
    batchTime += frameTime
    if (batchFrames < QUALITY_BATCH + 5) return
    const average = batchTime / QUALITY_BATCH
    if (beforeReduction && average > beforeReduction.frameTime * 0.9) {
      // No faster with fewer pixels: the browser limits the frame rate itself, e.g. to save battery
      pixelRatio = beforeReduction.pixelRatio
      adaptive = false
      applySize()
    } else if (average > QUALITY_SLOW_FRAME_MS && pixelRatio > MIN_PIXEL_RATIO) {
      beforeReduction = { pixelRatio, frameTime: average }
      pixelRatio = Math.max(MIN_PIXEL_RATIO, pixelRatio * 0.8)
      applySize()
    } else {
      beforeReduction = null
    }
    batchFrames = 0
    batchTime = 0
  }

  const updatePanels = () => {
    const last = panels.length - 1
    panels.forEach((panel, i) => {
      const index = timelineIndexes[i]
      const raw =
        i === 0
          ? 1 - (progress - 0.12) / 0.16
          : i === last
            ? (progress - index + 0.42) / 0.2
            : (0.46 - Math.abs(progress - index)) / 0.16
      const opacity = Math.round(clamp(raw) * 100) / 100
      if (opacity === shownOpacity[i]) return
      shownOpacity[i] = opacity
      panel.style.opacity = String(opacity)
      // Keeps links focusable, but invisible ones cannot be clicked by accident
      panel.toggleAttribute("data-hidden", opacity < 0.02)
    })
  }

  const render = (now: number) => {
    frame = 0
    if (disposed) return
    const frameTime = now - previous
    const delta = clamp(frameTime / 1000, 0.001, 0.05)
    previous = now
    if (adaptive && !reducedMotion) adaptQuality(frameTime)

    const wanted = reducedMotion ? Math.round(scrollProgress()) : scrollProgress()
    progress = progress < 0 || reducedMotion ? wanted : mix(progress, wanted, 1 - Math.exp(-delta * 7))
    if (Math.abs(wanted - progress) < 0.0004) progress = wanted

    const i = Math.min(TIMELINE.length - 2, Math.floor(progress))
    const t = smooth((progress - i - 0.14) / 0.72)
    const from = CAMERA[TIMELINE[i]]
    const to = CAMERA[TIMELINE[i + 1]]
    const mobile = width <= MOBILE_MAX_WIDTH
    position.lerpVectors(from.position, to.position, t)
    target.lerpVectors(from.target, to.target, t)
    const shift = mix(from.shift, to.shift, t)
    if (mobile) {
      const distance = mix(i === 0 ? 1.55 : 1.6, 1.6, t)
      position.sub(target).multiplyScalar(distance).add(target)
    }
    camera.position.copy(position)
    camera.lookAt(target)
    camera.setViewOffset(
      width,
      height,
      mobile ? 0 : -width * shift,
      (mobile ? height * shift * 0.78 : 0) + startOffset * (1 - smooth(progress / 0.8)),
      width,
      height
    )

    const day = 1 - smooth((progress - 0.2) / 0.32)
    mountain.night.value = smooth((progress - 1.35) / 0.6) * (1 - smooth((progress - 2.55) / 0.7))
    background.lerpColors(VIOLET, WHITE, day)
    mountain.ground.value.copy(background)
    mountain.flatness.value = day * 0.75
    if (!reducedMotion && day > 0.5 !== isDay) {
      isDay = day > 0.5
      options.onDaylightChange(isDay)
    }

    const sun = -0.7 + smooth((progress - 2.1) / 1.7) * Math.PI * 2
    mountain.light.value.set(Math.sin(sun), 0.75, Math.cos(sun) * 0.8 + 0.25)

    const lit = smooth((progress - 1.4) / 0.55)
    lights.amount.value = lit * (1 - smooth((progress - 4.1) / 0.6))
    lightPoints.visible = lights.amount.value > 0
    const count = reducedMotion ? participants : Math.round(participants * lit)
    if (count !== shownCount) {
      shownCount = count
      options.onCount(count)
    }

    mountain.lines.value = smooth((progress - 3.3) / 0.5) * (1 - smooth((progress - 7.2) / 0.6) * 0.6)
    let band = 0
    for (const tier of TIER_BANDS) {
      const distance = Math.abs(progress - tier.index)
      const strength = smooth(1 - Math.max(0, distance - 0.28) / 0.28)
      if (strength > band) {
        band = strength
        mountain.bandFrom.value = tier.from
        mountain.bandTo.value = tier.to
        mountain.bandColor.value.copy(tier.color)
      }
    }
    mountain.band.value = band

    flag.unfurl.value = Math.max(0.001, smooth((progress - 7.3) / 0.5))
    pole.visible = flagMesh.visible = progress > 7.25
    // The wind calms down before rendering stops, so the flag never freezes abruptly
    time += delta * clamp((awakeUntil - now) / 1500)
    flag.time.value = time

    if (!reducedMotion) updatePanels()
    renderer.render(scene, camera)
    if (visible && now < awakeUntil) frame = requestAnimationFrame(render)
  }

  function wake() {
    if (disposed) return
    awakeUntil = performance.now() + (reducedMotion ? 50 : SETTLE_MS)
    if (frame || !visible) return
    previous = performance.now()
    batchFrames = 0
    batchTime = 0
    frame = requestAnimationFrame(render)
  }

  // Keyboard users may tab to a step that is still faded out, so bring it to its visible position
  const handleFocus = (event: FocusEvent) => {
    const i = steps.findIndex(({ element }) => element.contains(event.target as Node))
    if (i >= 0 && !reducedMotion && Math.abs(scrollProgress() - timelineIndexes[i]) > 0.3) {
      window.scrollTo({ top: centers[i] })
    }
  }
  const handleContextLost = (event: Event) => {
    event.preventDefault()
    options.onContextLost()
  }

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
  })
  const resize = new ResizeObserver(measure)

  const dispose = () => {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    visibility.disconnect()
    resize.disconnect()
    window.removeEventListener("scroll", wake)
    journey.removeEventListener("focusin", handleFocus)
    canvas.removeEventListener("webglcontextlost", handleContextLost)
    scene.traverse((object) => {
      if (object instanceof Mesh || object instanceof Points) {
        object.geometry.dispose()
        object.material.dispose()
      }
    })
    flagTexture.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
    panels.forEach((panel) => {
      panel.style.opacity = ""
      panel.removeAttribute("data-hidden")
    })
  }

  try {
    // Do all expensive one-time work now, so nothing stutters while scrolling
    await document.fonts.load(`700 100px ${fontFamily}`).catch(() => [])
    drawFlag()
    renderer.initTexture(flagTexture)
    await renderer.compileAsync(scene, camera)
  } catch (error) {
    dispose()
    throw error
  }

  stage.append(canvas)
  measure()
  visibility.observe(journey)
  resize.observe(journey)
  resize.observe(stage)
  window.addEventListener("scroll", wake, { passive: true })
  journey.addEventListener("focusin", handleFocus)
  canvas.addEventListener("webglcontextlost", handleContextLost)

  return {
    setFlagText: (text) => {
      if (disposed || text === flagText) return
      flagText = text
      drawFlag()
      wake()
    },
    measure,
    dispose
  }
}
