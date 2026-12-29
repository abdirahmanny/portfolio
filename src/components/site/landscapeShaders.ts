// The texture and the still share the same crop. Coordinates start at the top left.
export const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

export const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D photo;
uniform float time;
uniform bool home;
uniform bool mountain;

// All motion completes an integer number of cycles in 84 seconds.
const float tau = 6.28318530718;
float cycle;

float hash(vec2 p, float period) {
  p.x = mod(p.x, period);
  vec3 h = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  h += dot(h, h.yzx + 33.33);
  return fract((h.x + h.y) * h.z);
}

float noise(vec2 p, float period) {
  vec2 cell = floor(p);
  vec2 w = smoothstep(0.0, 1.0, fract(p));
  return mix(mix(hash(cell, period), hash(cell + vec2(1, 0), period), w.x),
             mix(hash(cell + vec2(0, 1), period), hash(cell + 1.0, period), w.x), w.y);
}

// Two scales of wind-blown haze, kept off the rocks, tower and snow.
float mist(vec2 p) {
  vec2 wind = vec2(cycle, 0.0);
  vec2 position = p * vec2(5.0, 17.0);
  return noise(position - 5.0 * wind, 5.0) * 0.68
       + noise(position * 2.7 - 17.0 * wind, 17.0) * 0.32;
}

vec3 ocean(float horizon, float flare) {
  // Perspective compresses the distant crests and damps their motion.
  float depth = (uv.y - horizon) / (1.0 - horizon);
  vec2 sea = vec2(uv.x - 0.5, -0.7) / (depth + 0.28);
  vec3 phases = sea.x * vec3(5.2, -17.0, 36.0) + sea.y * vec3(24.0, 53.0, 93.0)
              - tau * cycle * vec3(17.0, 26.0, 35.0);
  vec3 waves = sin(phases);
  float lift = dot(waves, vec3(1.0, 0.42, 0.18));
  vec2 drift = vec2(waves.y * 0.0017, lift * 0.0055) * depth;
  vec3 water = texture(photo, uv + drift).rgb;
  // The sunlit face of a wave brightens before its crest reaches the viewer.
  float slope = dot(cos(phases), vec3(0.45, 0.36, 0.19));
  float glint = smoothstep(0.42, 0.95, slope) * smoothstep(0.0, 0.2, depth);
  water *= 1.0 + glint * 0.32 + slope * depth * 0.12;
  if (home) {
    float reflection = (uv.x - 0.73 + drift.y) / (0.018 + 0.07 * depth);
    water += vec3(0.19, 0.15, 0.09) * exp(-reflection * reflection)
             * glint * flare * (1.0 - depth);
  }
  return water;
}

vec3 beacon(vec3 sky, float angle, float flare, float fog) {
  // Neutralize the fixed shaft with samples of adjacent sky, outside the lantern glass.
  vec2 offset = uv - vec2(0.729, 0.343);
  if (uv.x > 0.741 && abs(offset.y) < 0.1) {
    // Sample past the right edge of the gallery and its railing.
    float clearX = max(uv.x, 0.764);
    vec3 above = texture(photo, vec2(clearX, 0.253)).rgb;
    vec3 below = texture(photo, vec2(clearX, 0.443)).rgb;
    vec3 skyOnly = mix(above, below, smoothstep(0.253, 0.443, uv.y));
    float edge = 0.741 + 0.012 * smoothstep(0.013, 0.032, abs(offset.y));
    float mask = smoothstep(edge, edge + 0.007, uv.x)
               * (1.0 - smoothstep(0.042, 0.093, abs(offset.y)));
    sky = mix(sky, skyOnly, mask);
  }

  // A rotating horizontal beam foreshortens as it turns toward the viewer.
  offset.x *= 1.778;
  float side = cos(angle);
  float facing = sin(angle);
  // Dim the photographed lamp as the lens turns away.
  float glass = 1.0 - smoothstep(0.009, 0.035, length(offset));
  sky *= 1.0 - glass * (1.0 - smoothstep(-0.95, 0.35, facing)) * 0.65;
  float distanceAlong = offset.x * sign(side);
  float reach = 0.66 * abs(side) + 0.001;
  float progress = max(0.0, distanceAlong) / reach;
  float height = offset.y - progress * facing * 0.16;
  float spread = 0.012 + 0.057 * progress;
  float shaft = exp(-pow(abs(height) / spread, 2.0))
              * (1.0 - smoothstep(0.0, 1.0, progress))
              * smoothstep(0.09, 0.32, abs(side))
              * smoothstep(0.0, 0.026, distanceAlong)
              * smoothstep(-1.0, -0.24, facing);
  float glow = exp(-length(offset) * 23.0) * flare;
  return sky + vec3(1.0, 0.8, 0.55) * (shaft * (0.26 + 0.13 * fog) + glow * 0.56);
}

void main() {
  cycle = fract(time / 84.0);
  float horizon = home ? 0.707 : 0.405;
  float angle = tau * cycle * 6.0;
  float flare = pow(max(0.0, sin(angle)), 12.0);
  if (!mountain && uv.y > horizon) {
    color = vec4(ocean(horizon, flare), 1.0);
    return;
  }

  vec3 sky = texture(photo, uv).rgb;
  float fog = mist(uv);
  if (mountain) {
    float highSky = 1.0 - smoothstep(0.20, 0.33, uv.y);
    float valley = smoothstep(0.55, 0.66, uv.y) * (1.0 - smoothstep(0.66, 0.8, uv.y));
    // High cirrus moves with the wind, fading to zero before the summit.
    float shift = 0.024 * sin(tau * cycle) * highSky;
    sky = texture(photo, uv - vec2(shift, 0.0)).rgb;
    sky += vec3(0.11, 0.105, 0.14) * (fog - 0.36) * (highSky + valley * 0.72);
  } else {
    float band = 1.0 - smoothstep(0.0, 0.28, abs(uv.y - horizon + 0.09));
    float haze = smoothstep(0.32, 0.93, fog) * band;
    if (home) {
      sky = beacon(sky, angle, flare, fog);
      haze *= smoothstep(0.018, 0.06, abs(uv.x - 0.726));
    }
    sky += vec3(0.085, 0.094, 0.10) * haze * smoothstep(0.0, 0.05, horizon - uv.y);
  }
  color = vec4(sky, 1.0);
}`;
