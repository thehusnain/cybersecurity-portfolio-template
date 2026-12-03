// The supplied camera take is a single, constant-rate AVC track in decode order.
function readCameraTrack(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  const uint = (offset: number) => view.getUint32(offset);
  type Box = { start: number; end: number; type: string };
  function boxes(from: number, end: number) {
    const children: Box[] = [];
    for (let offset = from; offset + 8 <= end;) {
      const size = uint(offset);
      if (size < 8 || offset + size > end) throw new Error('Invalid camera box');
      children.push({start: offset + 8, end: offset + size, type: String.fromCharCode(...new Uint8Array(buffer, offset + 4, 4))});
      offset += size;
    }
    return children;
  }
  function child(parent: Box, name: string, skip = 0) {
    const box = boxes(parent.start + skip, parent.end).find(b => b.type === name);
    if (!box) throw new Error('Missing camera table ' + name);
    return box;
  }
  const root = {start: 0, end: buffer.byteLength, type: ''};
  const media = child(child(child(root, 'moov'), 'trak'), 'mdia');
  const table = child(child(media, 'minf'), 'stbl');
  const sampleEntry = child(child(table, 'stsd'), 'avc1', 8);
  const config = child(sampleEntry, 'avcC', 78);
  const description = new Uint8Array(buffer, config.start, config.end - config.start);
  const codec = 'avc1.' + Array.from(description.slice(1, 4), b => b.toString(16).padStart(2, '0')).join('');
  const chunks = child(table, 'stsc').start;
  const sizes = child(table, 'stsz').start;
  const sync = child(table, 'stss').start;
  const keys = new Set(Array.from({length: uint(sync + 4)}, (_, i) => uint(sync + 8 + i * 4)));
  const wide = boxes(table.start, table.end).some(b => b.type === 'co64');
  const offsets = child(table, wide ? 'co64' : 'stco').start;
  const samples: EncodedVideoChunk[] = [];
  let run = 0;
  for (let chunk = 1; chunk <= uint(offsets + 4); chunk++) {
    if (run + 1 < uint(chunks + 4) && chunk === uint(chunks + 8 + (run + 1) * 12)) run++;
    const position = offsets + 8 + (chunk - 1) * (wide ? 8 : 4);
    let offset = wide ? Number(view.getBigUint64(position)) : uint(position);
    for (let i = 0; i < uint(chunks + 12 + run * 12); i++) {
      const index = samples.length;
      const size = uint(sizes + 4) || uint(sizes + 12 + index * 4);
      samples.push(new EncodedVideoChunk({
        type: keys.has(index + 1) ? 'key' : 'delta',
        timestamp: Math.round(index * 1_000_000 / 24),
        data: new Uint8Array(buffer, offset, size)
      }));
      offset += size;
    }
  }
  return {codec, description, samples};
}

export function createCameraCache(url: string, canvas: HTMLCanvasElement, repaint: () => void) {
  const context = canvas.getContext('2d');
  const scratch = document.createElement('canvas');
  scratch.width = 1280;
  scratch.height = 720;
  const encoder = scratch.getContext('2d', {alpha: false});
  const abort = new AbortController();
  const frames: (Blob | undefined)[] = new Array(121);
  const bitmaps = new Map<number, ImageBitmap>();
  const pending = new Set<number>();
  let ready = 0, target = 0, direction = 1, drawn = -1;
  let decoder: VideoDecoder | undefined;
  let video: HTMLVideoElement | undefined;
  let source: string | undefined;

  function capture(image: CanvasImageSource, index: number) {
    if (!encoder || index < 0 || index >= frames.length || frames[index]) return Promise.resolve();
    encoder.drawImage(image, 0, 0, scratch.width, scratch.height);
    return new Promise<void>(resolve => scratch.toBlob(blob => {
      if (blob && !abort.signal.aborted && !frames[index]) {
        frames[index] = blob;
        ready++;
        if (ready === 21 || Math.abs(index - target) <= 6) repaint();
      }
      resolve();
    }, 'image/jpeg', .86));
  }

  async function decode(buffer: ArrayBuffer) {
    const {codec, description, samples} = readCameraTrack(buffer);
    if (samples.length !== frames.length) throw new Error('Unexpected camera length');
    const jobs = new Set<Promise<void>>();
    let failure: DOMException | undefined;
    decoder = new VideoDecoder({
      output(frame) {
        const job = capture(frame, Math.round(frame.timestamp * 24 / 1_000_000));
        frame.close();
        jobs.add(job);
        void job.finally(() => jobs.delete(job));
      },
      error(error) { failure = error; }
    });
    decoder.configure({codec, description});
    for (const sample of samples) {
      while (!abort.signal.aborted && !failure && (decoder.decodeQueueSize >= 6 || jobs.size >= 4)) {
        await new Promise(resolve => setTimeout(resolve, 8));
      }
      if (abort.signal.aborted) return;
      if (failure) throw failure;
      decoder.decode(sample);
    }
    await decoder.flush();
    await Promise.all(jobs);
    if (ready !== frames.length) throw new Error('Incomplete camera cache');
  }

  async function capturePlayback(buffer: ArrayBuffer) {
    video = document.createElement('video');
    if (!video.requestVideoFrameCallback) return;
    source = URL.createObjectURL(new Blob([buffer], {type: 'video/mp4'}));
    video.muted = true;
    video.playsInline = true;
    video.src = source;
    const player = video;
    const next: VideoFrameRequestCallback = (_, info) => {
      if (abort.signal.aborted || player.ended) return;
      void capture(player, Math.round(info.mediaTime * 24));
      player.requestVideoFrameCallback(next);
    };
    player.requestVideoFrameCallback(next);
    await player.play();
  }

  async function load() {
    if (!context || !encoder || typeof createImageBitmap !== 'function') return;
    const response = await fetch(url, {mode: 'cors', signal: abort.signal});
    if (!response.ok) return;
    const buffer = await response.arrayBuffer();
    if (abort.signal.aborted) return;
    try {
      await decode(buffer);
    } catch {
      if (!abort.signal.aborted) await capturePlayback(buffer);
    } finally {
      if (decoder && decoder.state !== 'closed') decoder.close();
    }
  }

  function draw(progress: number) {
    const next = Math.round(progress * (frames.length - 1));
    if (next !== target) direction = Math.sign(next - target);
    target = next;
    if (ready <= 20 || !context) return false;
    for (let i = 0; i <= 6 && pending.size < 4; i++) {
      const index = target + i * direction;
      const blob = frames[index];
      if (!blob || bitmaps.has(index) || pending.has(index)) continue;
      pending.add(index);
      void createImageBitmap(blob).then(bitmap => {
        if (abort.signal.aborted) bitmap.close();
        else bitmaps.set(index, bitmap);
      }).catch(() => { frames[index] = undefined; }).finally(() => {
        pending.delete(index);
        if (!abort.signal.aborted) repaint();
      });
    }
    if (bitmaps.size > 24) {
      for (const [index, bitmap] of bitmaps) {
        if (Math.abs(index - target) <= 10) continue;
        bitmap.close();
        bitmaps.delete(index);
      }
    }
    for (let index = target; index >= 0 && index < frames.length; index -= direction) {
      const bitmap = bitmaps.get(index);
      if (!bitmap) continue;
      if (drawn !== index) context.drawImage(bitmap, 0, 0);
      drawn = index;
      return true;
    }
    return false;
  }

  return {
    load, draw,
    dispose() {
      abort.abort();
      if (decoder && decoder.state !== 'closed') decoder.close();
      if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
      if (source) URL.revokeObjectURL(source);
      bitmaps.forEach(bitmap => bitmap.close());
      bitmaps.clear();
      frames.fill(undefined);
    }
  };
}
