import { gsap } from 'gsap';
import { isTouchOnlyDevice } from './device';
import Lenis from 'lenis';
import type * as Pixi from 'pixi.js';
import { createGradient } from './gradient';
import { projects } from './projects';

export async function createScene(
  root: HTMLElement,
  gradientCanvas: HTMLCanvasElement,
  sceneCanvas: HTMLCanvasElement,
  onIndex: (index: number) => void,
) {
  await document.fonts.ready;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = isTouchOnlyDevice();
  const gradient = await createGradient(gradientCanvas);
  const useCanvas = !touch && !reduced && !!gradient;
  root.classList.add(useCanvas ? 'is-canvas' : touch ? 'is-touch' : 'is-fallback');
  let width = innerWidth;
  let height = innerHeight;
  let pointer = { x: width / 2, y: height / 2 };
  let force = touch ? 4.2 : 2.6;
  let seed = touch ? -0.06 : 0.14;
  let targetForce = force;
  let targetSeed = seed;
  let currentIndex = 0;
  let app: Pixi.Application | undefined;
  let imageStage: Pixi.Container | undefined;
  let imageFrame: Pixi.Container | undefined;
  let bulge: Pixi.Filter | undefined;
  let imageBoxes: Pixi.Container[] = [];
  const images: Pixi.Sprite[] = [];
  let imageWidth = 0;
  let imageHeight = 0;
  let imageX = 0;
  let scaleBoost = 0;
  let bulgeStrength = 0;
  let frame = 0;
  let destroyed = false;
  const lenis = new Lenis({ smoothWheel: !reduced });
  const region = root.querySelector<HTMLElement>('.work-image-region');
  const footerInner = root.querySelector<HTMLElement>('.footer-inner');
  const heroDom = root.querySelector<HTMLElement>('.hero-inner');
  const cursor = root.querySelector<HTMLElement>('.project-cursor');
  const resize = () => {
    const widthChanged = width !== innerWidth;
    width = innerWidth;
    if (!touch || widthChanged) height = innerHeight;
    root.style.setProperty('--stage-height', `${height}px`);
    app?.renderer.resize(width, height);
    const rect = region?.getBoundingClientRect();
    imageX = rect?.x || 0;
    imageWidth = rect?.width || 0;
    imageHeight = (imageWidth * 1188) / 1900;
    if (bulge) bulge.uniforms.radius = (width * 2) / 3;
  };
  resize();
  if (useCanvas) {
    const PIXI = await import('pixi.js');
    PIXI.utils.skipHello();
    const urls = projects.map(project => project.image);
    const loaded = await Promise.all(
      urls.map(async url => {
        const image = new window.Image();
        image.src = url;
        await image.decode();
        return PIXI.Texture.from(image);
      }),
    );
    app = new PIXI.Application({
      view: sceneCanvas,
      width,
      height,
      resolution: Math.min(devicePixelRatio, 2),
      autoDensity: true,
      antialias: true,
      backgroundAlpha: 0,
      autoStart: false,
    });
    const filterVertex = `attribute vec2 aVertexPosition;attribute vec2 aTextureCoord;uniform mat3 projectionMatrix;varying vec2 vTextureCoord;void main(){gl_Position=vec4((projectionMatrix*vec3(aVertexPosition,1.)).xy,0.,1.);vTextureCoord=aTextureCoord;}`;
    imageStage = new PIXI.Container();
    app.stage.addChild(imageStage);
    const projectBulge = new PIXI.Filter(
      filterVertex,
      `precision mediump float;uniform float radius;uniform float strength;uniform vec2 center;uniform sampler2D uSampler;varying vec2 vTextureCoord;uniform vec4 filterArea;uniform vec4 filterClamp;uniform vec2 dimensions;void main(){vec2 coord=vTextureCoord*filterArea.xy;coord-=center*dimensions;float distance=length(coord);if(distance<radius){float percent=distance/radius;if(strength>0.){coord*=mix(1.,smoothstep(0.,radius/distance,percent),strength*.75);}else{coord*=mix(1.,pow(percent,1.+strength*.75)*radius/distance,1.-percent);}}coord+=center*dimensions;coord/=filterArea.xy;vec2 clampedCoord=clamp(coord,filterClamp.xy,filterClamp.zw);vec4 color=texture2D(uSampler,clampedCoord);if(coord!=clampedCoord){color*=max(0.,1.-length(coord-clampedCoord));}gl_FragColor=color;}`,
      { radius: (width * 2) / 3, strength: 0, center: [0.5, 0.5], dimensions: [0, 0] },
    );
    projectBulge.apply = (manager, input, output, clearMode) => {
      projectBulge.uniforms.dimensions[0] = input.filterFrame!.width;
      projectBulge.uniforms.dimensions[1] = input.filterFrame!.height;
      manager.applyFilter(projectBulge, input, output, clearMode);
    };
    bulge = projectBulge;
    imageStage.filters = [bulge];
    imageFrame = new PIXI.Container();
    imageStage.addChild(imageFrame);
    const frameMask = new PIXI.Graphics();
    imageFrame.addChild(frameMask);
    imageFrame.mask = frameMask;
    const masks: Pixi.Graphics[] = [];
    imageBoxes = projects.map((_, index) => {
      const box = new PIXI.Container();
      imageFrame!.addChild(box);
      const clip = new PIXI.Graphics();
      box.addChild(clip);
      box.mask = clip;
      masks.push(clip);
      const image = new PIXI.Sprite(loaded[index]);
      image.anchor.set(0.5);
      box.addChild(image);
      images.push(image);
      return box;
    });
    const resizeImages = () => {
      resize();
      frameMask.clear().beginFill(0xffffff).drawRect(0, 0, imageWidth, imageHeight).endFill();
      images.forEach(image => {
        image.width = imageWidth;
        image.height = imageHeight;
        image.x = imageWidth / 2;
      });
      masks.forEach(clip => clip.clear().beginFill(0xffffff).drawRect(0, 0, imageWidth, imageHeight).endFill());
    };
    resizeImages();
    window.addEventListener('resize', resizeImages);
    const originalDestroy = () => window.removeEventListener('resize', resizeImages);
    root.addEventListener('scene:destroy', originalDestroy, { once: true });
  }
  const pointerMove = (event: PointerEvent) => {
    pointer = { x: event.clientX, y: event.clientY };
    if (!touch && !reduced) {
      targetForce = (5 * event.clientX) / width;
      targetSeed = (2 * event.clientY) / height - 1;
    }
  };
  const pointerEnter = () => {
    gsap.to(
      { value: scaleBoost },
      {
        value: 0.1,
        duration: 0.6,
        ease: 'power3.out',
        onUpdate: function () {
          scaleBoost = this.targets()[0].value;
        },
      },
    );
    cursor?.classList.add('is-active');
  };
  const pointerLeave = () => {
    gsap.to(
      { value: scaleBoost },
      {
        value: 0,
        duration: 0.6,
        ease: 'power3.out',
        onUpdate: function () {
          scaleBoost = this.targets()[0].value;
        },
      },
    );
    cursor?.classList.remove('is-active');
  };
  let transitionPaused = false;
  const onTransition = (event: Event) => {
    transitionPaused = Boolean((event as CustomEvent<{ active: boolean }>).detail?.active);
  };
  window.addEventListener('pointermove', pointerMove);
  window.addEventListener('resize', resize);
  window.addEventListener('monopo:transition', onTransition);
  region?.addEventListener('pointerenter', pointerEnter);
  region?.addEventListener('pointerleave', pointerLeave);
  const render = (time: number) => {
    if (destroyed) return;
    if (document.hidden || transitionPaused) {
      frame = requestAnimationFrame(render);
      return;
    }
    lenis.raf(time);
    const scroll = lenis.animatedScroll;
    const index = Math.max(0, Math.min(4, Math.floor((scroll + height / 2) / height)));
    if (index !== currentIndex) {
      currentIndex = index;
      gradient?.setPalette(index, reduced ? time - 800 : time);
      onIndex(Math.max(index - 1, 0));
    }
    force += (targetForce - force) * 0.1;
    seed += (targetSeed - seed) * 0.1;
    gradient?.render(width, height, force, seed, time);
    const heroRobot = root.querySelector<HTMLElement>('.hero-robot-stage');
    if (heroDom) {
      const heroFade = Math.max(0, 1 - (scroll * 1.65) / height);
      heroDom.style.opacity = String(heroFade);
    }
    if (heroRobot && !reduced) {
      const heroProgress = Math.max(0, Math.min(1, scroll / height));
      const scaleVal = 1 - heroProgress * 0.14;
      const liftY = -heroProgress * 30;
      heroRobot.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${scaleVal.toFixed(4)})`;
    }
    const rulerEl = root.querySelector<HTMLElement>('.ruler');
    const rulerMarker = root.querySelector<HTMLElement>('.ruler-marker');
    if (rulerEl && rulerMarker && !reduced) {
      const progress = Math.max(0, Math.min(projects.length - 1, (scroll - height) / height));
      const y = Math.round((progress / (projects.length - 1)) * rulerEl.offsetHeight * 100) / 100;
      rulerMarker.dataset.scrub = 'true';
      rulerMarker.style.transform = `translateY(${y}px) translateZ(0)`;
    }
    if (imageFrame && imageStage) {
      const progress = Math.max(0, Math.min(3, (scroll - height) / height));
      imageFrame.x = imageX;
      imageFrame.y = (height - imageHeight) / 2 + Math.max(height - scroll, Math.min(0, 4 * height - scroll));
      imageBoxes.forEach((box, idx) => {
        box.y = (idx - progress) * imageHeight;
        const image = images[idx];
        image.y = imageHeight / 2 + 0.1 * (Math.max(0, Math.min(3 * height, scroll - height)) - height * idx);
        const base = imageWidth / 1900;
        image.scale.set(base + scaleBoost / 2);
      });
      bulgeStrength += (Math.min(0.3, Math.abs(lenis.targetScroll - scroll) / 2000) - bulgeStrength) * 0.1;
      if (bulge) bulge.uniforms.strength = bulgeStrength;
      imageStage.visible = scroll > 0 && scroll < 5 * height;
    }
    if (footerInner && !touch && !reduced) {
      const footerTop = 5 * height;
      const footerHeight = footerInner.offsetHeight;
      footerInner.style.transform = `translate3d(0,${Math.min(0, 0.5 * (scroll - footerTop + innerHeight - footerHeight))}px,0)`;
    }
    if (cursor) cursor.style.transform = `translate(${pointer.x}px,${pointer.y}px)`;
    app?.renderer.render(app.stage);
    frame = requestAnimationFrame(render);
  };
  frame = requestAnimationFrame(render);
  return {
    scrollTo(target: number, duration: number) {
      lenis.scrollTo(target, { duration: reduced ? 0 : duration });
    },
    stop() {
      lenis.stop();
    },
    start() {
      lenis.start();
    },
    height: () => height,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      root.dispatchEvent(new Event('scene:destroy'));
      lenis.destroy();
      window.removeEventListener('pointermove', pointerMove);
      window.removeEventListener('resize', resize);
      window.removeEventListener('monopo:transition', onTransition);
      region?.removeEventListener('pointerenter', pointerEnter);
      region?.removeEventListener('pointerleave', pointerLeave);
      app?.destroy(false, { children: true, texture: true, baseTexture: true });
      gradient?.destroy();
    },
  };
}
