// Tier "webgl": one OGL shader surface for a single signature moment (hero field). Use only for technical subjects.
// Markup: <canvas data-gl-hero aria-hidden="true"></canvas> inside the hero; colours are read from the CSS tokens
// (--color-ground, --color-accent, --color-accent-2) so the field follows the world's palette.
// Falls back to a static CSS gradient-free fill (ground colour) when WebGL is unavailable or motion is reduced.
// Classic script (works from file:// too); OGL loads via import().
(async () => {
const { Renderer, Program, Mesh, Triangle } = await import('https://esm.sh/ogl@1');

const canvas = document.querySelector('canvas[data-gl-hero]');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const rgb = hex => { const h = hex.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };

if (canvas) {
  let renderer;
  // cap the pixel count: the field is soft, so a lower resolution is invisible and keeps mid-range phones at 60fps
  const big = innerWidth * innerHeight > 1.6e6; const dpr = Math.min(devicePixelRatio, 1.5) * (big ? 0.6 : 1);
  try { renderer = new Renderer({ canvas, dpr, alpha: false, antialias: false }); } catch { renderer = null; }
  let gl = renderer && renderer.gl;
  // a software rasteriser (SwiftShader, llvmpipe) cannot run this at speed: use the static fallback unless forced for testing
  if (gl && !/vdj-gl=force/.test(location.search)) {
    const ext = gl.getExtension('WEBGL_debug_renderer_info'); const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software/i.test(name)) gl = null;
  }
  if (!gl) { canvas.style.background = css('--color-ground'); canvas.dataset.glState = 'fallback'; }
  else {
    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: `attribute vec2 position;attribute vec2 uv;varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,0.,1.);}`,
      fragment: `precision highp float;varying vec2 vUv;uniform float uTime;uniform float uScroll;uniform vec2 uMouse;uniform vec2 uRes;uniform vec3 uA;uniform vec3 uB;uniform vec3 uC;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.;a*=.5;}return v;}
        void main(){vec2 uv=vUv;vec2 p=(uv-.5)*vec2(uRes.x/uRes.y,1.)*2.2;
          vec2 m=(uMouse-.5)*vec2(uRes.x/uRes.y,1.)*2.2;
          float t=uTime*.06;float d=length(p-m);
          vec2 q=vec2(fbm(p+t),fbm(p+vec2(5.2,1.3)-t));
          float f=fbm(p+2.2*q+uScroll*.8)+ .35*exp(-d*1.6);
          vec3 col=mix(uA,uB,smoothstep(.25,.75,f));col=mix(col,uC,smoothstep(.62,.95,f)*.85);
          gl_FragColor=vec4(col,1.);}`,
      uniforms: { uTime: { value: 0 }, uScroll: { value: 0 }, uMouse: { value: [0.5, 0.5] }, uRes: { value: [1, 1] }, uA: { value: rgb(css('--color-ground')) }, uB: { value: rgb(css('--color-surface-2')) }, uC: { value: rgb(css('--color-accent')) } },
    });
    const mesh = new Mesh(gl, { geometry, program });
    const resize = () => { const r = canvas.parentElement.getBoundingClientRect(); renderer.setSize(r.width, r.height); program.uniforms.uRes.value = [r.width, r.height]; };
    addEventListener('resize', resize); resize();
    const target = [0.5, 0.5]; addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); target[0] = (e.clientX - r.left) / r.width; target[1] = 1 - (e.clientY - r.top) / r.height; });
    let visible = true; new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    // adaptive guard: if the first frames are slow (weak GPU, software GL), stop animating and keep the last frame
    let frames = 0, slow = 0, last = 0, stopped = false;
    const draw = t => {
      if (stopped) return;
      if (last) { frames++; if (t - last > 120) slow++; if (frames <= 12 && slow >= 3) { stopped = true; canvas.dataset.glState = 'throttled'; return; } }
      last = t;
      if (visible && !document.hidden) {
        const u = program.uniforms; u.uTime.value = reduce ? 0 : t * 0.001; u.uScroll.value = (window.scrollY || 0) / Math.max(innerHeight, 1) * 0.3;
        const m = u.uMouse.value; m[0] += (target[0] - m[0]) * 0.06; m[1] += (target[1] - m[1]) * 0.06;
        renderer.render({ scene: mesh });
      }
      if (!reduce) requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw); if (reduce) renderer.render({ scene: mesh });
    canvas.dataset.glState = 'ok';
  }
}
})().catch(err => { const c = document.querySelector('canvas[data-gl-hero]'); if (c) { c.style.background = getComputedStyle(document.documentElement).getPropertyValue('--color-ground'); c.dataset.glState = 'fallback'; } console.warn('[vdj] webgl not loaded; static fallback', err); });
