// Liquid colour behind a pane of fluted glass, drawn with WebGL.
//
// For every pixel, in order:
// 1. Ripples from recent clicks nudge the pixel, which also bends the glass.
// 2. The glass is split into vertical ribs. Each rib shows a slightly wider
//    slice of the scene than it covers, so the picture jumps at every rib edge.
// 3. The scene behind the glass is twisted around the cursor and pushed through
//    a few slow travelling waves, which gives it the liquid folds.
// 4. Two soft pools of ink are read at that position, and the amount of ink
//    picks a colour from paper, through ink, to deep.
//
// Lengths are in "stage" units: 1 is the shorter side of the canvas, and (0, 0)
// is the centre with y pointing up.

export const LOOK = {
  // Light enough that the page's grey text stays readable over all of it.
  // Keep paper in sync with --safe-area-color in index.css and theme-color in
  // index.html, which fill the page before this draws and the bars on phones.
  paper: "#f3f4fb",
  ink: "#c9d3f8",
  deep: "#a3b5f5",

  ribs: 36.7, // ribs per stage unit
  refraction: 2.2, // how much extra scene each rib squeezes in
  ribShade: 0.07, // darkening towards the shaded edge of each rib

  flowSpeed: 0.6,
  startTime: 5, // seconds into the flow the first frame shows

  cursorTwist: 1.2, // radians of twist right under the cursor
  cursorReach: 0.35, // how far the twist spreads
  cursorPull: 0.3, // how far the folds slide along with the cursor
  cursorLag: 0.19, // seconds the effect takes to catch up

  rippleSize: 0.022, // how far a click pushes the glass
  rippleSpeed: 0.6, // stage units per second
  rippleLife: 4, // seconds
};

export type Look = typeof LOOK;

const MAX_RIPPLES = 3;

const VERTEX = `
attribute vec2 aCorner;
void main() {
  gl_Position = vec4(aCorner, 0.0, 1.0);
}
`;

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uCanvas;
uniform float uTime;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uDeep;
uniform vec3 uGlass;                  // ribs, refraction, shade
uniform vec3 uCursor;                 // x, y, presence
uniform vec3 uCursorFeel;             // twist, reach, pull
uniform vec3 uRipple[${MAX_RIPPLES}]; // x, y, age (negative when unused)
uniform vec3 uRippleFeel;             // size, speed, life

vec2 turn(vec2 v, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

// How far the clicks push this point: a short train of waves behind a front
// that travels outwards and dies away.
vec2 rippleOffset(vec2 p) {
  vec2 push = vec2(0.0);
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    float age = uRipple[i].z;
    if (age < 0.0) continue;
    vec2 away = p - uRipple[i].xy;
    float far = length(away);
    float behind = far - age * uRippleFeel.y;
    float train = exp(-behind * behind * 40.0) * sin(behind * 40.0);
    float fade = exp(-age) * smoothstep(uRippleFeel.z, 0.0, age);
    push += away / (far + 0.04) * train * fade * uRippleFeel.x;
  }
  return push;
}

// Travelling waves, each one bending the space the next one runs through.
vec2 liquid(vec2 p, float t) {
  p += vec2(0.59, -0.81) * 0.20 * sin(dot(p, vec2(2.9, 2.0)) + t * 0.45);
  p += vec2(0.81, 0.59) * 0.17 * sin(dot(p, vec2(-2.6, 3.1)) - t * 0.35 + 1.9);
  p += vec2(-0.28, 0.96) * 0.13 * sin(dot(p, vec2(4.6, 1.2)) + t * 0.51 + 4.2);
  return p;
}

float pool(vec2 p, vec2 centre, vec2 size) {
  vec2 d = (p - centre) / size;
  return exp(-dot(d, d));
}

float inkAt(vec2 p, float t) {
  vec2 a = vec2(-0.51 + 0.10 * sin(t * 0.23), -0.26 + 0.08 * cos(t * 0.31));
  vec2 b = vec2(0.51 + 0.09 * cos(t * 0.19), -0.20 + 0.10 * sin(t * 0.27 + 2.0));
  return pool(p, a, vec2(0.48, 0.36)) + pool(p, b, vec2(0.55, 0.38));
}

float speckle(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uCanvas) / min(uCanvas.x, uCanvas.y);
  p += rippleOffset(p);

  float along = p.x * uGlass.x;
  float rib = floor(along) + 0.5;
  float across = along - rib; // -0.5 at a rib's left edge, 0.5 at its right
  vec2 q = vec2((rib + across * (1.0 + uGlass.y)) / uGlass.x, p.y);

  vec2 fromCursor = q - uCursor.xy;
  float near = exp(-dot(fromCursor, fromCursor) / (uCursorFeel.y * uCursorFeel.y));
  q = uCursor.xy + turn(fromCursor, uCursorFeel.x * near * uCursor.z);

  vec2 slide = uCursor.xy * uCursor.z * uCursorFeel.z;
  float ink = inkAt(liquid(q - slide, uTime) + slide, uTime);
  float cover = smoothstep(0.20, 0.74, ink);
  float depth = smoothstep(0.57, 1.02, ink);
  vec3 color = mix(mix(uPaper, uInk, cover), uDeep, depth);
  color *= 1.0 - uGlass.z * (0.5 - across) * cover;

  // Under one step of 8-bit colour, just enough to stop the soft fades banding.
  color += (speckle(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(color, 1.0);
}
`;

const UNIFORMS = [
  "uCanvas",
  "uTime",
  "uPaper",
  "uInk",
  "uDeep",
  "uGlass",
  "uCursor",
  "uCursorFeel",
  "uRipple",
  "uRippleFeel",
] as const;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "shader compile failed");
  }
  return shader;
}

// Positions passed in are CSS pixels from the canvas's top left corner.
export function createFlutedGlass(gl: WebGLRenderingContext, look: Look = LOOK) {
  const canvas = gl.canvas;
  let at = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  let width = 1;
  let height = 1;
  let time = look.startTime;

  const cursor = { x: 0, y: 0, presence: 0 };
  const target = { x: 0, y: 0, presence: 0 };
  let hasCursor = false;
  let ripples: { x: number; y: number; age: number }[] = [];

  const toStage = (x: number, y: number) => {
    const unit = Math.min(width, height);
    return { x: (x - width / 2) / unit, y: (height / 2 - y) / unit };
  };

  const setup = () => {
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getProgramInfoLog(program) ?? "program link failed");
    }
    gl.useProgram(program);

    // One triangle that covers the whole canvas.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const corner = gl.getAttribLocation(program, "aCorner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

    at = Object.fromEntries(
      UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
    ) as typeof at;
    gl.uniform3fv(at.uPaper, hexToRgb(look.paper));
    gl.uniform3fv(at.uInk, hexToRgb(look.ink));
    gl.uniform3fv(at.uDeep, hexToRgb(look.deep));
    gl.uniform3f(at.uGlass, look.ribs, look.refraction, look.ribShade);
    gl.uniform3f(at.uCursorFeel, look.cursorTwist, look.cursorReach, look.cursorPull);
    gl.uniform3f(at.uRippleFeel, look.rippleSize, look.rippleSpeed, look.rippleLife);
  };

  setup();

  return {
    setup,

    resize(cssWidth: number, cssHeight: number, pixelRatio: number) {
      width = Math.max(1, cssWidth);
      height = Math.max(1, cssHeight);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },

    moveCursor(x: number, y: number) {
      Object.assign(target, toStage(x, y), { presence: 1 });
      // Start under the cursor rather than sweeping in from the centre.
      if (!hasCursor) Object.assign(cursor, toStage(x, y));
      hasCursor = true;
    },

    releaseCursor() {
      target.presence = 0;
    },

    addRipple(x: number, y: number) {
      ripples = [{ ...toStage(x, y), age: 0 }, ...ripples].slice(0, MAX_RIPPLES);
    },

    advance(seconds: number) {
      time += seconds * look.flowSpeed;
      const follow = 1 - Math.exp(-seconds / look.cursorLag);
      cursor.x += (target.x - cursor.x) * follow;
      cursor.y += (target.y - cursor.y) * follow;
      cursor.presence += (target.presence - cursor.presence) * follow;
      ripples = ripples
        .map((r) => ({ ...r, age: r.age + seconds }))
        .filter((r) => r.age < look.rippleLife);
    },

    draw() {
      gl.uniform2f(at.uCanvas, canvas.width, canvas.height);
      gl.uniform1f(at.uTime, time);
      gl.uniform3f(at.uCursor, cursor.x, cursor.y, cursor.presence);
      gl.uniform3fv(
        at.uRipple,
        Array.from({ length: MAX_RIPPLES }, (_, i) => {
          const r = ripples[i];
          return r ? [r.x, r.y, r.age] : [0, 0, -1];
        }).flat(),
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
