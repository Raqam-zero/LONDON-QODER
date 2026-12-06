import { palettes } from './projects';

export interface GradientOptions {
  color1: string;
  color2: string;
  color3: string;
  color4: string;
  colorSize: number;
  colorSpacing: number;
  colorRotation: number;
  colorSpread: number;
  colorOffset: [number, number] | number[];
  displacement: number;
  seed: number;
  transformPosition: [number, number] | number[];
  zoom: number;
  spacing: number;
}

let cachedShaders: Promise<[string, string]> | null = null;
function loadShaders(): Promise<[string, string]> {
  if (!cachedShaders) {
    cachedShaders = Promise.all([
      fetch('/shaders/gradient.vert').then(r => r.text()),
      fetch('/shaders/gradient.frag').then(r => r.text()),
    ]);
  }
  return cachedShaders;
}

const rgb = (hex: string) => {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, '0');
  return [0, 2, 4].map(start => parseInt(full.slice(start, start + 2), 16) / 255);
};

function setupProgram(canvas: HTMLCanvasElement, vertex: string, fragment: string) {
  const gl = (canvas.getContext('webgl2', { alpha: false, antialias: true, preserveDrawingBuffer: true }) ||
    canvas.getContext('webgl', { alpha: false, antialias: true, preserveDrawingBuffer: true })) as WebGLRenderingContext | null;
  if (!gl) return null;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'Shader compilation failed');
    return shader;
  };
  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram()!;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.useProgram(program);
  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, 1, 0]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const locations = Object.fromEntries(['viewportSize', 'displacement', 'seed', 'color1', 'color2', 'color3', 'color4'].map(name => [name, uniform(name)]));
  return {
    gl,
    uniform,
    locations,
    destroy() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

export async function createGradient(canvas: HTMLCanvasElement) {
  const [vertex, fragment] = await loadShaders();
  const ctx = setupProgram(canvas, vertex, fragment);
  if (!ctx) return null;
  const { gl, uniform, locations } = ctx;
  for (const [name, value] of Object.entries({ colorSize: .75, colorSpacing: .52, colorRotation: -.381592653589793, colorSpread: 4.52, zoom: .72, spacing: 4.27, noiseSize: .5, noiseIntensity: .04 })) gl.uniform1f(uniform(name), value);
  gl.uniform2f(uniform('colorOffset'), -.7741174697875977, -.20644775390624992);
  gl.uniform2f(uniform('transformPosition'), -.2816110610961914, -.43914794921875);
  const colors = palettes[0].map(rgb);
  let target = colors.map(color => [...color]);
  let source = colors.map(color => [...color]);
  let transitionStart = -800;
  return {
    setPalette(index: number, time: number) {
      source = colors.map(color => [...color]);
      target = palettes[index].map(rgb);
      transitionStart = time;
    },
    render(width: number, height: number, displacement: number, seed: number, time: number) {
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; gl.viewport(0, 0, width, height); }
      gl.uniform2f(locations.viewportSize, width, height);
      gl.uniform1f(locations.displacement, displacement);
      gl.uniform1f(locations.seed, seed);
      const t = Math.min(1, Math.max(0, (time - transitionStart) / 800));
      const ease = 1 - Math.pow(1 - t, 4);
      colors.forEach((color, index) => { color.forEach((_, channel) => { color[channel] = source[index][channel] + (target[index][channel] - source[index][channel]) * ease; }); gl.uniform3fv(locations[`color${index + 1}`], color); });
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
    destroy: ctx.destroy,
  };
}

export async function createStaticGradient(canvas: HTMLCanvasElement, options: GradientOptions) {
  const [vertex, fragment] = await loadShaders();
  const ctx = setupProgram(canvas, vertex, fragment);
  if (!ctx) return null;
  const { gl, uniform, locations } = ctx;
  for (const [name, value] of Object.entries({
    colorSize: options.colorSize,
    colorSpacing: options.colorSpacing,
    colorRotation: options.colorRotation,
    colorSpread: options.colorSpread,
    zoom: options.zoom,
    spacing: options.spacing || 5,
    noiseSize: .5,
    noiseIntensity: .04,
  })) gl.uniform1f(uniform(name), value);
  gl.uniform2f(uniform('colorOffset'), options.colorOffset[0], options.colorOffset[1]);
  gl.uniform2f(uniform('transformPosition'), options.transformPosition[0], options.transformPosition[1]);
  [options.color1, options.color2, options.color3, options.color4].map(rgb).forEach((color, index) => {
    gl.uniform3fv(locations[`color${index + 1}`], color);
  });
  const colorSizeLocation = uniform('colorSize');
  return {
    render(width: number, height: number, displacement: number, seed: number, colorSize?: number) {
      if (width <= 0 || height <= 0) return;
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; gl.viewport(0, 0, width, height); }
      gl.uniform2f(locations.viewportSize, width, height);
      gl.uniform1f(locations.displacement, displacement);
      gl.uniform1f(locations.seed, seed);
      if (colorSize !== undefined) gl.uniform1f(colorSizeLocation, colorSize);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
    destroy: ctx.destroy,
  };
}
