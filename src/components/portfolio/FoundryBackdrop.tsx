'use client';
/* eslint-disable @next/next/no-img-element -- The reference plates use the supplied image proxy directly. */

import {useEffect, useRef} from 'react';
import type {createCameraCache} from './foundry-camera';
import './foundry-backdrop.css';

const directory = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261123_';
const plate = (filename: string) =>
  'https://images.higgs.ai/?default=1&output=webp&url=' + encodeURIComponent(directory + filename + '.png') + '&w=1344&q=85';
const front = plate('061107_c3030a30-c49e-4b74-be3f-c8a0750c193b');
const angled = plate('061140_af2262a5-c52c-472a-be3c-ccfbdf621c3a');
export const rocks = plate('071757_11ac0e5d-35f5-4e49-bdab-2cee6a7a2ae3');
const clip = directory + '061238_19527355-b1cd-46dc-b72e-6eb7e0efd788.mp4';
const clamp = (p: number) => Math.max(0, Math.min(1, p));

async function cleanRocks(left: HTMLImageElement, right: HTMLImageElement, signal: AbortSignal) {
  await left.decode();
  if (signal.aborted) return;
  const scratch = document.createElement('canvas');
  scratch.width = left.naturalWidth;
  scratch.height = left.naturalHeight;
  const context = scratch.getContext('2d');
  if (!context) return;
  context.drawImage(left, 0, 0);
  const pixels = context.getImageData(0, 0, scratch.width, scratch.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const max = Math.max(data[i], data[i + 2]);
    const green = (data[i + 1] - max) / 255;
    if (green <= 0) continue;
    const t = clamp((green - .10) / .28);
    data[i + 3] *= 1 - t * t * (3 - 2 * t);
    data[i + 1] = Math.min(data[i + 1], max * .96);
  }
  context.putImageData(pixels, 0, 0);
  const blob = await new Promise<Blob | null>(resolve => scratch.toBlob(resolve));
  if (!blob || signal.aborted) return;
  const url = URL.createObjectURL(blob);
  signal.addEventListener('abort', () => URL.revokeObjectURL(url), {once: true});
  left.src = right.src = url;
  document.documentElement.style.setProperty('--foundry-rock-art', 'url("' + url + '")');
  signal.addEventListener('abort', () => document.documentElement.style.removeProperty('--foundry-rock-art'), {once: true});
  await Promise.all([left.decode(), right.decode()]);
}

export function FoundryBackdrop() {
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current!;
    const frontPlate = root.querySelector<HTMLImageElement>('.foundry-front')!;
    const anglePlate = root.querySelector<HTMLImageElement>('.foundry-angle')!;
    const [left, right] = root.querySelectorAll<HTMLImageElement>('.foundry-rock');
    const canvas = root.querySelector('canvas')!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const hero = document.getElementById('home')!;
    const controller = new AbortController();
    let heroDistance = 1, pageDistance = 1, raf = 0, introRaf = 0, loadTimer = 0;
    let cache: ReturnType<typeof createCameraCache> | undefined;
    const worldCanvas = root.querySelector<HTMLCanvasElement>('.archive-world')!;
    let world: ReturnType<typeof import('./archive-world').createArchiveWorld>;
    const chapters = ['home','certifications','ctfs','projects','internships','contact'].map(id=>document.getElementById(id)!);
    let stops: number[] = [];
    let generation = 0;
    function paint() {
      raf = 0;
      const leavingHome = clamp(window.scrollY / heroDistance);
      const laterChapters = clamp((window.scrollY - heroDistance) / Math.max(1,pageDistance - heroDistance));
      // Spend the first part of the take handing the portrait over to the books.
      // The remaining frames carry the same camera through the rest of the portfolio.
      const progress = .68 * (1 - (1 - leavingHome) ** 2) + .32 * laterChapters;
      const p = motion.matches ? Number(leavingHome >= .85) : progress;
      hero.style.setProperty('--camera-travel', String(motion.matches ? 0 : leavingHome));
      root.style.setProperty('--reading-shade', (leavingHome * 32) + '%');
      let segment = 0;
      while (segment < chapters.length-1 && scrollY >= stops[segment+1]) segment++;
      const fraction = clamp((scrollY-stops[segment])/Math.max(1,stops[segment+1]-stops[segment]));
      const chapter = segment + fraction;
      world?.draw(motion.matches ? segment : chapter);
      const camera = p > 0 && p < 1 && cache?.draw(p);
      canvas.style.opacity = camera ? '1' : '0';
      anglePlate.style.opacity = String(p);
    }
    function schedule() {
      if (!raf && !controller.signal.aborted) raf = requestAnimationFrame(paint);
    }
    function measure() {
      heroDistance = Math.max(1,hero.offsetHeight);
      pageDistance = Math.max(heroDistance,document.documentElement.scrollHeight - innerHeight);
      stops = chapters.map(el => {
        const track = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
        return track.getBoundingClientRect().top + scrollY;
      });
      stops.push(Math.max(stops[stops.length-1]+1,pageDistance));
      world?.resize();
      schedule();
    }
    function configure() {
      const token = ++generation;
      clearTimeout(loadTimer);
      cache?.dispose();
      cache = undefined;
      schedule();
      if (motion.matches) return;
      loadTimer = window.setTimeout(async () => {
        const {createCameraCache} = await import('./foundry-camera');
        if (token !== generation) return;
        cache = createCameraCache(clip, canvas, schedule);
        await cache.load().catch(() => { /* Crossfade the plates when media decoding is unavailable. */ });
      }, 1200);
    }
    let started = false;
    function intro() {
      if (controller.signal.aborted || started) return;
      started = true;
      introRaf = requestAnimationFrame(() => {
        introRaf = requestAnimationFrame(() => {root.classList.add('foundry-ready');window.dispatchEvent(new Event('portfolio:foundry-ready'));});
      });
    }
    const failsafe = window.setTimeout(intro, 2500);
    void Promise.allSettled([document.fonts.ready, frontPlate.decode(), cleanRocks(left, right, controller.signal)]).then(intro);
    for (const image of [frontPlate, anglePlate, left, right]) {
      const hideBroken = () => { image.style.visibility = 'hidden'; };
      image.addEventListener('error', hideBroken, {signal: controller.signal});
      if (image.complete && !image.naturalWidth) hideBroken();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(hero);
    observer.observe(document.body);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', schedule, {passive: true});
    motion.addEventListener('change', configure);
    measure();
    configure();
    void import('./archive-world').then(({createArchiveWorld})=>{
      if (controller.signal.aborted) return;
      world = createArchiveWorld(worldCanvas);
      if (world) { root.classList.add('world-ready'); schedule(); }
    }).catch(()=>{ /* The courtyard plates also serve as the WebGL fallback. */ });
    document.addEventListener('visibilitychange',schedule,{signal:controller.signal});
    return () => {
      world?.dispose();
      generation++;
      controller.abort();
      clearTimeout(failsafe);
      clearTimeout(loadTimer);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(introRaf);
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', schedule);
      motion.removeEventListener('change', configure);
      cache?.dispose();
    };
  }, []);
  return <div className="foundry-backdrop" ref={rootRef} aria-hidden="true">
    <img className="foundry-plate foundry-front" src={front} alt="" fetchPriority="high" decoding="async"/>
    <img className="foundry-plate foundry-angle" src={angled} alt="" decoding="async"/>
    <canvas className="foundry-plate foundry-camera" width="1280" height="720"/>
    <div hidden>
      <img className="foundry-rock foundry-left" src={rocks} alt="" crossOrigin="anonymous"/>
      <img className="foundry-rock foundry-right" src={rocks} alt="" crossOrigin="anonymous"/>
    </div>
    <div className="foundry-shade"/><canvas className="archive-world"/>
  </div>;
}
