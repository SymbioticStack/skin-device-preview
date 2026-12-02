/* SKIN DEVICE — moving page background (own WebGL implementation of the Velaris idea:
   fragment shader, simplex-noise colour field, 4-colour palette). One preset = one word in config.js.
   Swap look:  window.SD_PAGE = { bg: "green" }  or  { bg: "multi" }   (also ?bg=multi / ?bg=green in the URL).
   GPU-light: low-res buffer (0.5x), 30 fps cap, paused when tab hidden, one static frame for reduced motion. */
(() => {
  const PRESETS = {
    green: {
      theme: "dark", bg: "#061410", colors: ["#1d6a54", "#12544f", "#0c3a34", "#0a2a26"],
      speed: 3.2, scale: 1.7, vig: 1.25, detail: 0.24, page: "#06110e",
      fallback: "radial-gradient(120% 80% at 18% 12%, #1d6a54 0%, #0c3a34 42%, #061410 100%)",
    },
    multi: {
      theme: "light", bg: "#F3E7EE", colors: ["#F6A98C", "#B692E4", "#6CC3AE", "#F6C566"],
      speed: 1.0, scale: 0.95, vig: 0.28, detail: 0.07, page: "#F1E7EC",
      fallback: "linear-gradient(130deg, #F6C9AE 0%, #D5C6EE 38%, #BFE3D6 68%, #F7DDA3 100%)",
    },
  };
  const cfg = window.SD_PAGE || {};
  const q = new URLSearchParams(location.search);
  const key = PRESETS[q.get("bg")] ? q.get("bg") : PRESETS[cfg.bg] ? cfg.bg : "green";
  const P = PRESETS[key];
  const root = document.documentElement;
  const theme = ["dark", "light"].includes(q.get("theme")) ? q.get("theme") : cfg.theme || P.theme;
  root.dataset.bg = key;
  root.dataset.theme = theme;
  root.style.setProperty("--bg-fallback", P.fallback);
  root.style.setProperty("--page-bg", P.page);
  window.SD_BG = { key, theme, preset: P };

  const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res; uniform float u_time; uniform float u_scroll; uniform vec3 u_bg; uniform vec3 u_c[4];
uniform float u_speed; uniform float u_scale; uniform float u_vig; uniform float u_detail;
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy; i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw); vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.;
  vec4 sh=-step(h,vec4(0.)); vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 nm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3))); p0*=nm.x;p1*=nm.y;p2*=nm.z;p3*=nm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
void main(){
  vec2 uv=gl_FragCoord.xy/u_res;
  float asp=clamp(u_res.x/u_res.y,.8,1.8);
  vec2 p=(uv-.5)*vec2(asp,1.)*u_scale;
  float t=u_time*u_speed*.12;
  vec2 flow=vec2(t*.55,t*.32)+vec2(0.,u_scroll);
  float n=snoise(vec3(p+flow,t));
  float n2=snoise(vec3(p*2.1+8.-flow*.7,t*.65));
  float m=clamp(.5+.6*n+u_detail*n2,0.,1.);
  vec3 c=mix(u_c[0],u_c[1],smoothstep(0.,.5,m));
  c=mix(c,u_c[2],smoothstep(.25,.75,m));
  c=mix(c,u_c[3],smoothstep(.5,1.,m));
  vec2 vc=uv-.5; float vig=clamp(1.-dot(vc,vc)*u_vig,0.,1.);
  c=mix(u_bg,c,vig);
  gl_FragColor=vec4(c,1.);
}`;
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  function init() {
    const wrap = document.querySelector(".bg");
    const cv = wrap && wrap.querySelector("canvas");
    if (!cv) return;
    const rm = matchMedia("(prefers-reduced-motion: reduce)");
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power" });
    const fail = () => { root.classList.add("no-gl"); cv.style.display = "none"; };
    if (!gl) return fail();
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return fail();
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return fail();
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n);
    const u = { res: U("u_res"), time: U("u_time"), scroll: U("u_scroll"), bg: U("u_bg"), c: U("u_c[0]"), speed: U("u_speed"), scale: U("u_scale"), vig: U("u_vig"), detail: U("u_detail") };
    gl.uniform3fv(u.bg, rgb(P.bg));
    gl.uniform3fv(u.c, new Float32Array(P.colors.flatMap(rgb)));
    gl.uniform1f(u.speed, P.speed); gl.uniform1f(u.scale, P.scale); gl.uniform1f(u.vig, P.vig); gl.uniform1f(u.detail, P.detail);

    // buffer size follows the CSS box (height = 100lvh, stable on iOS when the URL bar moves) -> no clears/flicker
    const SCALE = innerWidth < 900 ? 0.5 : 0.6;
    let cw = 0, ch = 0;
    function size() {
      const w = Math.max(64, Math.round(cv.clientWidth * SCALE)), h = Math.max(64, Math.round(cv.clientHeight * SCALE));
      if (Math.abs(w - cw) < 2 && Math.abs(h - ch) < 2) return false;
      cw = cv.width = w; ch = cv.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(u.res, w, h); return true;
    }
    const t0 = performance.now(); let raf = 0, last = 0, shown = false;
    function draw(now, still) {
      size();
      const t = still ? 18 : (now - t0) / 1000;
      gl.uniform1f(u.time, t);
      gl.uniform1f(u.scroll, still ? 0 : (scrollY / Math.max(1, innerHeight)) * 0.22);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) { shown = true; requestAnimationFrame(() => cv.classList.add("on")); }
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - last < 32) return; // ~30 fps
      last = now; draw(now, false);
      window.SD_BG.frames = (window.SD_BG.frames || 0) + 1;
    }
    function run() {
      cancelAnimationFrame(raf); raf = 0;
      if (rm.matches) { draw(0, true); root.classList.add("bg-still"); return; }
      root.classList.remove("bg-still");
      if (!document.hidden) raf = requestAnimationFrame(loop);
    }
    addEventListener("resize", () => { if (size()) draw(performance.now(), rm.matches); });
    document.addEventListener("visibilitychange", run);
    rm.addEventListener && rm.addEventListener("change", run);
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(raf); fail(); });
    window.SD_BG.gl = true;
    run();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
