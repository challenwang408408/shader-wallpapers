export interface ShaderDef {
  name: string
  desc: string
  frag: string
}

export const SHADERS: ShaderDef[] = [
  {
    name: 'Aurora Drift',
    desc: 'Move cursor · Click to pulse',
    frag: `
precision highp float;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_time;
uniform vec4 u_click;
uniform float u_seed;

float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 74.27);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
}
float fbm(vec2 p) {
  float v=0.0,a=0.5;
  for(int i=0;i<6;i++){v+=a*noise(p);p=p*2.1+17.3;a*=0.5;}
  return v;
}

vec3 aurora(vec2 uv, float t, vec2 m) {
  float y = uv.y - 0.5;
  float mx = m.x * 2.0 - 1.0;
  float my = m.y * 2.0 - 1.0;

  vec3 col = vec3(0.0);
  for(int i=0;i<3;i++){
    float fi = float(i);
    float phase = t * (0.18 + fi * 0.07) + fi * 2.1;
    float warp = fbm(vec2(uv.x * 1.4 + phase, fi * 3.7)) - 0.5;
    warp += my * 0.18 * (1.0 + fi * 0.3);
    float band = uv.y + warp * 0.55 + sin(uv.x * 2.8 + phase * 0.7 + mx * 1.2) * 0.08;
    float center = 0.28 + fi * 0.22;
    float ribbon = exp(-abs(band - center) * 12.0) * (0.5 + 0.5 * sin(uv.x * 5.0 + phase));
    ribbon *= 0.6 + 0.4 * fbm(vec2(uv.x * 3.0 + phase * 0.5, uv.y * 4.0));

    vec3 c0 = vec3(0.08, 0.82, 0.62);
    vec3 c1 = vec3(0.18, 0.55, 0.98);
    vec3 c2 = vec3(0.62, 0.18, 0.95);
    vec3 rc = mix(c0, mix(c1, c2, fi * 0.5), fi * 0.5);
    col += rc * ribbon * (0.6 + 0.4 * float(i));
  }

  vec2 sp = floor(uv * 120.0);
  float star = hash(sp) > 0.986 ? pow(hash(sp + 0.5), 3.0) * 0.7 : 0.0;
  col += star;

  vec2 cp = u_click.xy * 2.0 - 1.0; cp.x *= u_res.x/u_res.y;
  vec2 pp = uv * 2.0 - 1.0; pp.x *= u_res.x/u_res.y;
  float age = u_click.z; float str = u_click.w;
  float pd = length(pp - cp);
  float ring = exp(-abs(pd - age * 0.8) * 14.0) * exp(-age * 1.2) * str;
  col += vec3(0.3, 0.8, 1.0) * ring * 0.9;

  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float t = u_time * 0.5;
  vec3 col = aurora(uv, t, u_mouse);

  vec3 sky = mix(vec3(0.01,0.01,0.06), vec3(0.02,0.04,0.12), uv.y);
  col = sky + col * 1.1;
  col = clamp(col, 0.0, 1.0);
  vec2 vig = uv*2.0-1.0;
  float vf = 1.0 - dot(vig,vig)*0.28;
  col *= vf;
  gl_FragColor = vec4(col, 1.0);
}
`
  },

  {
    name: 'Plasma Web',
    desc: 'Move cursor · Click to shockwave',
    frag: `
precision highp float;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_time;
uniform vec4 u_click;
uniform float u_seed;

float hash(vec2 p){p=fract(p*vec2(234.5,876.3));p+=dot(p,p+43.2);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}

float plasma(vec2 p, float t, vec2 m) {
  float mx = m.x*2.0-1.0, my = m.y*2.0-1.0;
  float v = 0.0;
  v += sin(p.x * 3.2 + t);
  v += sin(p.y * 2.8 - t * 0.9);
  v += sin((p.x + p.y) * 2.1 + t * 0.7);
  v += sin(sqrt(
    (p.x - 0.5 - mx*0.3)*(p.x - 0.5 - mx*0.3) +
    (p.y - 0.5 - my*0.3)*(p.y - 0.5 - my*0.3)
  ) * 8.0 - t * 1.2);
  v += sin(sqrt(
    (p.x - mx*0.5)*(p.x - mx*0.5) +
    (p.y - my*0.5)*(p.y - my*0.5)
  ) * 6.0 - t);
  return v / 5.0;
}

vec3 plasmaColor(float v) {
  float hue = v * 0.5 + 0.5;
  vec3 c1 = vec3(1.0, 0.05, 0.55);
  vec3 c2 = vec3(0.0, 0.9, 1.0);
  vec3 c3 = vec3(1.0, 0.9, 0.0);
  vec3 c4 = vec3(0.55, 0.0, 1.0);
  float t4 = hue * 4.0;
  if(t4 < 1.0) return mix(c4, c1, t4);
  if(t4 < 2.0) return mix(c1, c2, t4-1.0);
  if(t4 < 3.0) return mix(c2, c3, t4-2.0);
  return mix(c3, c4, t4-3.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float ar = u_res.x/u_res.y;
  vec2 p = uv; p.x *= ar;
  vec2 mp = u_mouse; mp.x *= ar;

  float t = u_time * 0.55;
  float v = plasma(p, t, vec2(mp.x/ar, mp.y));

  float cv = fract(v * 3.0 + 0.5);
  float edge = 1.0 - smoothstep(0.0, 0.08, abs(cv - 0.5));

  vec3 col = plasmaColor(v);
  col = mix(col * 0.3, col, smoothstep(0.0, 0.5, abs(v)));
  col += edge * vec3(1.0) * 0.7;

  vec2 cp = u_click.xy; cp.x *= ar;
  float age = u_click.z; float str = u_click.w;
  float pd = length(p - cp);
  float shock = (1.0 - smoothstep(0.0, 0.12, abs(pd - age * 1.1))) * exp(-age * 0.9) * str;
  col += vec3(1.0, 1.0, 1.0) * shock * 1.2;

  col = col * 0.85 + vec3(0.02, 0.0, 0.06) * 0.15;
  col = clamp(col, 0.0, 1.0);
  vec2 vig = uv*2.0-1.0;
  col *= 1.0 - dot(vig,vig)*0.22;
  gl_FragColor = vec4(col, 1.0);
}
`
  },

  {
    name: 'Void Lattice',
    desc: 'Move cursor · Click to shatter',
    frag: `
precision highp float;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_time;
uniform vec4 u_click;
uniform float u_seed;

float hash(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+74.27);return fract(p.x*p.y);}
float hash1(float n){return fract(sin(n)*43758.55);}

vec2 voronoi(vec2 p) {
  vec2 ip=floor(p), fp=fract(p);
  float md=8.0; vec2 mv=vec2(0.0);
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
    vec2 g=vec2(float(i),float(j));
    vec2 o=vec2(hash(ip+g+0.5), hash(ip+g+1.5));
    vec2 r=g+o-fp;
    float d=dot(r,r);
    if(d<md){md=d;mv=r;}
  }
  return vec2(sqrt(md), hash(ip+floor(fp+mv+0.5)));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float ar = u_res.x / u_res.y;
  vec2 p = uv * vec2(ar, 1.0);
  vec2 m = u_mouse * vec2(ar, 1.0);

  float t = u_time * 0.22;

  float mdx = (u_mouse.x - 0.5) * 0.6;
  float mdy = (u_mouse.y - 0.5) * 0.4;

  float scale1 = 5.0;
  float scale2 = 9.0;
  vec2 q1 = p * scale1 + vec2(t * 0.4 + mdx, t * 0.3 + mdy);
  vec2 q2 = p * scale2 + vec2(-t * 0.25 - mdx, t * 0.18 + mdy);

  vec2 v1 = voronoi(q1);
  vec2 v2 = voronoi(q2);

  float e1 = 1.0 - smoothstep(0.0, 0.06, v1.x);
  float e2 = 1.0 - smoothstep(0.0, 0.04, v2.x);

  float cellHue = v1.y;
  vec3 cellCol = mix(vec3(0.02,0.03,0.08), vec3(0.05,0.12,0.22), cellHue);
  cellCol = mix(cellCol, vec3(0.0,0.06,0.18)*v2.y, 0.4);

  vec3 edge1col = mix(vec3(0.2,0.5,1.0), vec3(0.8,0.6,1.0), v1.y);
  vec3 edge2col = mix(vec3(1.0,0.6,0.1), vec3(0.3,0.8,1.0), v2.y);

  vec3 col = cellCol;
  col += edge1col * e1 * 0.7;
  col += edge2col * e2 * 0.35;

  float md = length(p - m);
  float mglow = exp(-md * 3.5) * 0.45;
  col += vec3(0.3,0.6,1.0) * mglow;

  vec2 cp = u_click.xy * vec2(ar,1.0);
  float age = u_click.z; float str = u_click.w;
  float pd = length(p - cp);
  float ripple = exp(-abs(pd - age * 0.7) * 20.0) * exp(-age * 1.4) * str;
  float shatter = (1.0-smoothstep(0.0,age*0.8+0.01,pd)) * exp(-age*2.0) * str * 0.5;
  col += vec3(0.5,0.8,1.0) * (ripple + shatter);

  float fog = 1.0 - length((uv-0.5)*1.4);
  col *= max(0.0, fog) * 1.3;
  col = clamp(col, 0.0, 1.0);

  col *= 0.9;
  col += vec3(0.01,0.01,0.04);

  gl_FragColor = vec4(col, 1.0);
}
`
  },

  {
    name: 'Liquid Chrome',
    desc: 'Move cursor · Click to splash',
    frag: `
precision highp float;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_time;
uniform vec4 u_click;
uniform float u_seed;

float hash(vec2 p){p=fract(p*vec2(234.5,876.3));p+=dot(p,p+43.2);return fract(p.x*p.y);}
float noise(vec2 p){
  vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
}
float fbm(vec2 p){float v=0.0,a=0.5;mat2 r=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*noise(p);p=r*p;a*=0.5;}return v;}

vec2 fluidWarp(vec2 p, float t, vec2 m) {
  float mx = m.x*2.0-1.0, my = m.y*2.0-1.0;
  float d = length(p - m);
  float stir = exp(-d * 3.5) * 0.35;
  vec2 curl = vec2(-(p.y-m.y), p.x-m.x) * stir;

  float wx = fbm(p * 1.8 + vec2(t*0.3, 0.0));
  float wy = fbm(p * 1.8 + vec2(0.0, t*0.3) + 5.2);
  return p + vec2(wx - 0.5, wy - 0.5) * 0.55 + curl;
}

vec3 chrome(float v, float angle) {
  float h = fract(v * 0.5 + angle * 0.08);
  vec3 dark  = vec3(0.08,0.08,0.12);
  vec3 mid   = vec3(0.45,0.48,0.58);
  vec3 light = vec3(0.95,0.96,1.00);
  vec3 gold  = vec3(0.90,0.72,0.30);
  vec3 warm  = vec3(0.55,0.35,0.15);
  if(h < 0.2) return mix(dark, mid, h/0.2);
  if(h < 0.4) return mix(mid, light, (h-0.2)/0.2);
  if(h < 0.6) return mix(light, gold, (h-0.4)/0.2);
  if(h < 0.8) return mix(gold, warm, (h-0.6)/0.2);
  return mix(warm, dark, (h-0.8)/0.2);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float ar = u_res.x/u_res.y;
  vec2 p = uv; p.x *= ar;
  vec2 m = u_mouse; m.x *= ar;
  float t = u_time * 0.4;

  vec2 q = fluidWarp(p, t, m);
  vec2 r = fluidWarp(q, t * 1.15 + 3.7, m);

  float surface = fbm(r * 2.2 + t * 0.15);
  float surface2 = fbm(r * 3.8 - t * 0.1 + 8.3);

  float eps = 0.01;
  float nx = fbm(r * 2.2 + vec2(eps,0.0) + t*0.15) - surface;
  float ny = fbm(r * 2.2 + vec2(0.0,eps) + t*0.15) - surface;
  float angle = atan(ny, nx);

  vec3 col = chrome(surface + surface2 * 0.3, angle);

  float spec = pow(max(0.0, surface2 - 0.6), 3.0) * 2.0;
  col += vec3(1.0,0.98,0.92) * spec;

  vec2 cp = u_click.xy; cp.x *= ar;
  float age = u_click.z; float str = u_click.w;
  float pd = length(p - cp);
  float splash = exp(-abs(pd - age * 0.9) * 16.0) * exp(-age * 1.4) * str;
  float core = exp(-pd * 5.0) * exp(-age * 3.0) * str;
  col += (splash * 0.8 + core * 0.4) * vec3(1.0,0.96,0.85);

  col = clamp(col, 0.0, 1.0);
  vec2 vig = uv*2.0-1.0;
  col *= 1.0 - dot(vig,vig)*0.3;
  gl_FragColor = vec4(col, 1.0);
}
`
  },

  {
    name: 'Gravity Field',
    desc: 'Move cursor to warp space · Click for burst',
    frag: `
precision highp float;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_time;
uniform vec4 u_click;
uniform float u_seed;

float hash(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+74.27);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.1+17.3;a*=0.5;}return v;}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float ar = u_res.x/u_res.y;
  vec2 p = (uv - 0.5) * vec2(ar, 1.0) * 2.0;
  vec2 m = (u_mouse - 0.5) * vec2(ar, 1.0) * 2.0;
  float t = u_time * 0.35;

  float mdist = length(p - m);
  vec2 mdir = normalize(p - m + vec2(0.001));
  float pull = 1.2 / (mdist * mdist + 0.3);
  vec2 warped = p - mdir * pull * 0.18;

  float gx = abs(fract(warped.x * 2.5 + 0.5) - 0.5);
  float gy = abs(fract(warped.y * 2.5 + 0.5) - 0.5);
  float grid = min(gx, gy);
  float gridLine = 1.0 - smoothstep(0.0, 0.04, grid);

  float gx2 = abs(fract(warped.x * 8.0 + 0.5) - 0.5);
  float gy2 = abs(fract(warped.y * 8.0 + 0.5) - 0.5);
  float grid2 = min(gx2, gy2);
  float gridLine2 = 1.0 - smoothstep(0.0, 0.03, grid2);

  float depth = fbm(warped * 0.9 + t * 0.2);

  vec2 starP = uv * 180.0;
  float star = hash(floor(starP)) > 0.992 ? pow(fract(hash(floor(starP)+0.3)*7.0),4.0)*0.8 : 0.0;

  vec3 spaceBase = mix(vec3(0.01,0.01,0.05), vec3(0.03,0.01,0.09), depth);

  vec3 gridCol = mix(vec3(0.85,0.45,0.08), vec3(1.0,0.85,0.5), gridLine);
  vec3 grid2Col = vec3(0.2,0.12,0.35);

  vec3 col = spaceBase;
  col += grid2Col * gridLine2 * 0.15;
  col += gridCol * gridLine * (0.5 + 0.3 * depth);
  col += star;

  float glow = exp(-mdist * 2.2) * 0.7;
  float core = exp(-mdist * 8.0) * 0.9;
  col += vec3(0.9,0.5,0.1) * glow * 0.5;
  col += vec3(1.0,0.85,0.5) * core;

  float ring = exp(-abs(mdist - 0.12) * 28.0) * 0.6;
  col += vec3(1.0,0.7,0.2) * ring;

  vec2 cp = (u_click.xy - 0.5) * vec2(ar,1.0) * 2.0;
  float age = u_click.z; float str = u_click.w;
  float pd = length(p - cp);
  float burst = exp(-abs(pd - age * 1.2) * 12.0) * exp(-age * 0.9) * str;
  float innerBurst = exp(-pd * 4.0) * exp(-age * 4.0) * str;
  col += vec3(0.8,0.4,0.1) * burst * 1.1;
  col += vec3(1.0,0.9,0.6) * innerBurst;

  float shift = smoothstep(0.0, 1.2, mdist) * 0.3;
  col.r += shift * col.b * 0.5;
  col.b -= shift * 0.2;

  col = clamp(col, 0.0, 1.0);
  vec2 vig = uv*2.0-1.0;
  col *= 1.0 - dot(vig,vig)*0.25;

  gl_FragColor = vec4(col, 1.0);
}
`
  }
]
