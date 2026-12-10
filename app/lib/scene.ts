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
  initialHeroLines: [string, string, string] = ['We are a brand', 'of collective', 'creativity'],
  initialLocale = 'en',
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
  const smoothPointer = { ...pointer };
  let force = touch ? 4.66 : 5;
  let seed = touch ? -.06 : .18;
  let targetForce = force;
  let targetSeed = seed;
  let currentIndex = 0;
  let currentLocale = initialLocale;
  let app: Pixi.Application | undefined;
  let hero: Pixi.Container | undefined;
  let imageStage: Pixi.Container | undefined;
  let imageFrame: Pixi.Container | undefined;
  let english: Pixi.Container | undefined;
  let lens: Pixi.Sprite | undefined;
  let mask: Pixi.Sprite | undefined;
  let displacement: Pixi.Sprite | undefined;
  let circle: Pixi.Graphics | undefined;
  let inverseCircle: Pixi.Graphics | undefined;
  let bulge: Pixi.Filter | undefined;
  let imageBoxes: Pixi.Container[] = [];
  const images: Pixi.Sprite[] = [];
  let textLines: Pixi.Text[][] = [];
  let origins: number[][] = [];
  let updateHeroText: ((lines: [string, string, string], locale: string) => void) | undefined;
  let imageWidth = 0;
  let imageHeight = 0;
  let imageX = 0;
  let scaleBoost = 0;
  let bulgeStrength = 0;
  let frame = 0;
  let destroyed = false;
  const lenis = new Lenis({ smoothWheel: !reduced });
  const timelines: gsap.core.Timeline[] = [];
  const font = getComputedStyle(document.body).fontFamily.split(',')[0].trim();
  const japaneseFont = getComputedStyle(document.documentElement).getPropertyValue('--font-japanese').split(',')[0].trim();
  const arabicFont = getComputedStyle(document.documentElement).getPropertyValue('--font-arabic').split(',')[0].trim() || font;
  await Promise.all([
    document.fonts.load(`400 80px ${font}`),
    document.fonts.load(`400 80px ${japaneseFont}`),
    document.fonts.load(`400 80px ${arabicFont}`).catch(() => undefined),
  ]);
  const fontForLocale = (loc: string) => (loc === 'ja' ? japaneseFont : loc === 'ar' ? arabicFont : font);
  const scaleForLocale = (loc: string) => (loc === 'ja' ? .05 : loc === 'ar' ? .052 : loc === 'fr' ? .051 : .059895833333);
  const lensLinesForLocale = (loc: string): [string, string, string] =>
    loc === 'ja' ? ['We are a brand', 'of collective', 'creativity'] : ['私たちは', '創造性を結集した', 'ブランド'];
  const lensFontForLocale = (loc: string) => (loc === 'ja' ? font : japaneseFont);
  const lensScaleForLocale = (loc: string) => (loc === 'ja' ? .055 : .05);
  const region = root.querySelector<HTMLElement>('.work-image-region');
  const footerInner = root.querySelector<HTMLElement>('.footer-inner');
  const heroDom = root.querySelector<HTMLElement>('.hero-inner');
  const cursor = root.querySelector<HTMLElement>('.project-cursor');
  const resize = () => {
    const widthChanged = width !== innerWidth;
    width = innerWidth;
    if (!touch || widthChanged) height = innerHeight;
    root.style.setProperty('--stage-height', `${height}px`);
    app?.renderer.resize(width,height);
    const rect = region?.getBoundingClientRect();
    imageX = rect?.x || 0;
    imageWidth = rect?.width || 0;
    imageHeight = imageWidth * 1188 / 1900;
    if (bulge) bulge.uniforms.radius = width * 2 / 3;
  };
  resize();
  if (useCanvas) {
    const PIXI = await import('pixi.js');
    PIXI.utils.skipHello();
    const urls = ['/images/lense.png','/images/mask.png','/images/displace.png',...projects.map(project => project.image)];
    const loaded = await Promise.all(urls.map(async url => { const image = new window.Image(); image.src=url; await image.decode(); return PIXI.Texture.from(image); }));
    app = new PIXI.Application({view:sceneCanvas,width,height,resolution:Math.min(devicePixelRatio,2),autoDensity:true,antialias:true,backgroundAlpha:0,autoStart:false});
    hero = new PIXI.Container();
    app.stage.addChild(hero);
    lens = new PIXI.Sprite(loaded[0]); lens.anchor.set(.5); hero.addChild(lens);
    english = new PIXI.Container(); hero.addChild(english);
    const japaneseSuper = new PIXI.Container(); hero.addChild(japaneseSuper);
    const japanese = new PIXI.Container(); japaneseSuper.addChild(japanese);
    const effectsSuper = new PIXI.Container(); hero.addChild(effectsSuper);
    const effects = new PIXI.Container(); effectsSuper.addChild(effects);
    for (const container of [japaneseSuper,effectsSuper]) {
      const bounds = new PIXI.Graphics().beginFill(0xff0000).drawRect(0,0,width,height).endFill(); bounds.alpha=0;container.addChildAt(bounds,0);
    }
    mask = new PIXI.Sprite(loaded[1]); mask.anchor.set(.5); hero.addChild(mask);effectsSuper.mask=mask;
    circle = new PIXI.Graphics().beginFill(0xffffff).drawCircle(0,0,125).endFill();hero.addChild(circle);japaneseSuper.mask=circle;
    inverseCircle = new PIXI.Graphics();hero.addChild(inverseCircle);english.mask=inverseCircle;
    displacement = new PIXI.Sprite(loaded[2]);displacement.anchor.set(.5);hero.addChild(displacement);
    const distortion = new PIXI.filters.DisplacementFilter(displacement);distortion.scale.set(20);
    const filterVertex = `attribute vec2 aVertexPosition;attribute vec2 aTextureCoord;uniform mat3 projectionMatrix;varying vec2 vTextureCoord;void main(){gl_Position=vec4((projectionMatrix*vec3(aVertexPosition,1.)).xy,0.,1.);vTextureCoord=aTextureCoord;}`;
    const rgb = new PIXI.Filter(filterVertex, `precision mediump float;varying vec2 vTextureCoord;uniform sampler2D uSampler;uniform vec4 filterArea;void main(){gl_FragColor.r=texture2D(uSampler,vTextureCoord+vec2(-2.,2.)/filterArea.xy).r;gl_FragColor.g=texture2D(uSampler,vTextureCoord+vec2(1.,1.)/filterArea.xy).g;gl_FragColor.b=texture2D(uSampler,vTextureCoord+vec2(2.,-2.)/filterArea.xy).b;gl_FragColor.a=texture2D(uSampler,vTextureCoord).a;}`);
    japaneseSuper.filters=[distortion];effectsSuper.filters=[distortion,rgb];
    const initialLens = lensLinesForLocale(currentLocale);
    const contents=[initialHeroLines,initialLens,initialLens];
    textLines=contents.map((lines,index)=>lines.map(line=>new PIXI.Text(line,{fontFamily:index===0?fontForLocale(currentLocale):lensFontForLocale(currentLocale),fontSize:width*(index===0?scaleForLocale(currentLocale):lensScaleForLocale(currentLocale)),fill:0xffffff,padding:50,trim:true})));
    [english,japanese,effects].forEach((container,index)=>textLines[index].forEach(text=>container.addChild(text)));
    const positionText = () => {
      textLines.forEach((lines,index)=>lines.forEach((line,i)=>{
        line.style.fontFamily=index===0?fontForLocale(currentLocale):lensFontForLocale(currentLocale);
        line.style.fontSize=width*(index===0?scaleForLocale(currentLocale):lensScaleForLocale(currentLocale));
        const offsets = currentLocale === 'ar' && index === 0 ? [width * .12, width * .04, width * .08] : [0, width * .1651, width * .10416];
        line.x=offsets[i];
        line.y=i*textLines[0][0].height*1.4;
      }));
      [english!,japanese,effects].forEach(container=>{container.x=width/2-container.width/2;container.y=height/2-container.height/2;});
      origins=textLines.map(lines=>lines.map(line=>line.x));
      inverseCircle!.clear().beginFill(0xffffff).drawRect(-width,-height,width*3,height*3).beginHole().drawCircle(width/2,height/2,125).endHole().endFill();
    };
    updateHeroText = (lines: [string, string, string], locale: string) => {
      currentLocale = locale;
      const lensLines = lensLinesForLocale(locale);
      const nextContents = [lines, lensLines, lensLines];
      textLines.forEach((group, groupIdx) => {
        group.forEach((textNode, i) => {
          textNode.text = nextContents[groupIdx][i] ?? '';
        });
      });
      positionText();
    };
    positionText();
    const entrance=gsap.timeline({delay:.4});
    textLines.forEach(lines=>lines.forEach((line,index)=>{const x=line.x;entrance.fromTo(line,{x:x+(index===1?1:-1)*width*.1,alpha:0},{x,alpha:1,duration:1.2,ease:'power3.out'},0);}));
    timelines.push(entrance);
    imageStage = new PIXI.Container();app.stage.addChild(imageStage);
    const projectBulge = new PIXI.Filter(filterVertex, `precision mediump float;uniform float radius;uniform float strength;uniform vec2 center;uniform sampler2D uSampler;varying vec2 vTextureCoord;uniform vec4 filterArea;uniform vec4 filterClamp;uniform vec2 dimensions;void main(){vec2 coord=vTextureCoord*filterArea.xy;coord-=center*dimensions;float distance=length(coord);if(distance<radius){float percent=distance/radius;if(strength>0.){coord*=mix(1.,smoothstep(0.,radius/distance,percent),strength*.75);}else{coord*=mix(1.,pow(percent,1.+strength*.75)*radius/distance,1.-percent);}}coord+=center*dimensions;coord/=filterArea.xy;vec2 clampedCoord=clamp(coord,filterClamp.xy,filterClamp.zw);vec4 color=texture2D(uSampler,clampedCoord);if(coord!=clampedCoord){color*=max(0.,1.-length(coord-clampedCoord));}gl_FragColor=color;}`, {radius:width*2/3,strength:0,center:[.5,.5],dimensions:[0,0]});
    projectBulge.apply = (manager,input,output,clearMode) => {
      projectBulge.uniforms.dimensions[0]=input.filterFrame!.width;
      projectBulge.uniforms.dimensions[1]=input.filterFrame!.height;
      manager.applyFilter(projectBulge,input,output,clearMode);
    };
    bulge=projectBulge;
    imageStage.filters=[bulge];
    imageFrame = new PIXI.Container();imageStage.addChild(imageFrame);
    const frameMask=new PIXI.Graphics();imageFrame.addChild(frameMask);imageFrame.mask=frameMask;
    const masks: Pixi.Graphics[]=[];
    imageBoxes=projects.map((_,index)=>{const box=new PIXI.Container();imageFrame!.addChild(box);const clip=new PIXI.Graphics();box.addChild(clip);box.mask=clip;masks.push(clip);const image=new PIXI.Sprite(loaded[index+3]);image.anchor.set(.5);box.addChild(image);images.push(image);return box;});
    const resizeImages=()=>{resize();positionText();frameMask.clear().beginFill(0xffffff).drawRect(0,0,imageWidth,imageHeight).endFill();images.forEach(image=>{image.width=imageWidth;image.height=imageHeight;image.x=imageWidth/2;});masks.forEach(clip=>clip.clear().beginFill(0xffffff).drawRect(0,0,imageWidth,imageHeight).endFill());};
    resizeImages();
    window.addEventListener('resize',resizeImages);
    const originalDestroy=()=>window.removeEventListener('resize',resizeImages);
    root.addEventListener('scene:destroy',originalDestroy,{once:true});
  }
  const pointerMove = (event: PointerEvent) => {
    pointer={x:event.clientX,y:event.clientY};
    if (!touch && !reduced) {targetForce=5*event.clientX/width;targetSeed=2*event.clientY/height-1;}
  };
  const pointerEnter = () => {gsap.to({value:scaleBoost},{value:.1,duration:.6,ease:'power3.out',onUpdate:function(){scaleBoost=this.targets()[0].value;}});cursor?.classList.add('is-active');};
  const pointerLeave = () => {gsap.to({value:scaleBoost},{value:0,duration:.6,ease:'power3.out',onUpdate:function(){scaleBoost=this.targets()[0].value;}});cursor?.classList.remove('is-active');};
  let transitionPaused = false;
  const onTransition = (event: Event) => {
    transitionPaused = Boolean((event as CustomEvent<{ active: boolean }>).detail?.active);
  };
  window.addEventListener('pointermove',pointerMove);
  window.addEventListener('resize',resize);
  window.addEventListener('monopo:transition',onTransition);
  region?.addEventListener('pointerenter',pointerEnter);
  region?.addEventListener('pointerleave',pointerLeave);
  const render = (time: number) => {
    if (destroyed) return;
    if (document.hidden || transitionPaused) {frame=requestAnimationFrame(render);return;}
    lenis.raf(time);
    const scroll=lenis.animatedScroll;
    const index=Math.max(0,Math.min(4,Math.floor((scroll+height/2)/height)));
    if (index!==currentIndex) {currentIndex=index;gradient?.setPalette(index,reduced?time-800:time);onIndex(Math.max(index-1,0));}
    force+=(targetForce-force)*.1;seed+=(targetSeed-seed)*.1;
    gradient?.render(width,height,force,seed,time);
    if (heroDom) heroDom.style.opacity=String(Math.max(0,1-scroll*3/height));
    if (hero) {
      hero.alpha=Math.max(0,1-scroll*1.5/height);
      if(pointer.y<height){smoothPointer.x+=(pointer.x-smoothPointer.x)*.1;smoothPointer.y+=(pointer.y-smoothPointer.y)*.1;}
      for(const item of [lens,mask,displacement,circle]) item?.position.set(smoothPointer.x,smoothPointer.y);
      inverseCircle?.position.set(smoothPointer.x-width/2,smoothPointer.y-height/2);
      if(!entranceActive()) textLines.forEach((lines,index)=>lines.forEach((line,i)=>{line.x=origins[index][i]+scroll*(i===1?.05:-.05);}));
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
      const progress=Math.max(0,Math.min(3,(scroll-height)/height));
      imageFrame.x=imageX;imageFrame.y=(height-imageHeight)/2+Math.max(height-scroll,Math.min(0,4*height-scroll));
      imageBoxes.forEach((box,index)=>{box.y=(index-progress)*imageHeight;const image=images[index];image.y=imageHeight/2+.1*(Math.max(0,Math.min(3*height,scroll-height))-height*index);const base=imageWidth/1900;image.scale.set(base+scaleBoost/2);});
      bulgeStrength+=(Math.min(.3,Math.abs(lenis.targetScroll-scroll)/2000)-bulgeStrength)*.1;
      if(bulge) bulge.uniforms.strength=bulgeStrength;
      imageStage.visible=scroll>0&&scroll<5*height;
    }
    if(footerInner&&!touch&&!reduced){const footerTop=5*height;const footerHeight=footerInner.offsetHeight;footerInner.style.transform=`translate3d(0,${Math.min(0,.5*(scroll-footerTop+innerHeight-footerHeight))}px,0)`;}
    if(cursor) cursor.style.transform=`translate(${pointer.x}px,${pointer.y}px)`;
    app?.renderer.render(app.stage);
    frame=requestAnimationFrame(render);
  };
  const entranceActive=()=>timelines.some(timeline=>timeline.isActive());
  frame=requestAnimationFrame(render);
  return {
    scrollTo(target: number, duration: number) { lenis.scrollTo(target,{duration:reduced?0:duration}); },
    height: () => height,
    setHeroLines(lines: [string, string, string], locale: string) { updateHeroText?.(lines, locale); },
    destroy() {
      destroyed=true;cancelAnimationFrame(frame);root.dispatchEvent(new Event('scene:destroy'));lenis.destroy();timelines.forEach(timeline=>timeline.kill());window.removeEventListener('pointermove',pointerMove);window.removeEventListener('resize',resize);window.removeEventListener('monopo:transition',onTransition);region?.removeEventListener('pointerenter',pointerEnter);region?.removeEventListener('pointerleave',pointerLeave);app?.destroy(false,{children:true,texture:true,baseTexture:true});gradient?.destroy();
    },
  };
}
