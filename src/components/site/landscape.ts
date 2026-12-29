import type { SceneRoute } from "@/content/scenes";
import { fragment, vertex } from "./landscapeShaders";

export function createLandscape(canvas: HTMLCanvasElement, image: HTMLImageElement, route: SceneRoute) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;

  const program = gl.createProgram();
  const texture = gl.createTexture();
  function dispose() {
    gl?.deleteTexture(texture);
    gl?.deleteProgram(program);
  }
  if (!program || !texture) {
    dispose();
    return;
  }

  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      dispose();
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return;
  }

  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, "home"), Number(route === "/"));
  gl.uniform1i(gl.getUniformLocation(program, "mountain"), Number(route === "/about"));
  const time = gl.getUniformLocation(program, "time");

  // Upload the already-loaded WebP once. CSS applies the same cover crop to both layers.
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  if (gl.getError() !== gl.NO_ERROR) {
    dispose();
    return;
  }

  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);

  // On phones most of the landscape is cropped. Skip those fragments on the GPU.
  const restrictToView = () => {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.max(width / canvas.width, height / canvas.height);
    const visibleWidth = Math.ceil(width / scale);
    const visibleHeight = Math.ceil(height / scale);
    const [x, y] = getComputedStyle(canvas).objectPosition.split(" ").map(parseFloat);
    gl.scissor(
      Math.floor((canvas.width - visibleWidth) * x / 100) - 2,
      Math.floor((canvas.height - visibleHeight) * (1 - y / 100)) - 2,
      visibleWidth + 4,
      visibleHeight + 4,
    );
  };
  gl.enable(gl.SCISSOR_TEST);
  restrictToView();
  const observer = new ResizeObserver(() => {
    restrictToView();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
  observer.observe(canvas);

  return {
    draw(seconds: number) {
      gl.uniform1f(time, seconds);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      observer.disconnect();
      dispose();
    },
  };
}
