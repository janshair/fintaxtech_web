// Asks the worker for dogs and noise; without workers, does it here instead.
import type { Workshop } from './scene';

export function openWorkshop(): Workshop & { close(): void } {
  let worker: Worker | undefined,
    next = 0;
  const jobs = new Map<number, { done: (v: never) => void; fail: (e: Error) => void }>();
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      jobs.get(data.id)?.done(data.made as never);
      jobs.delete(data.id);
    };
    worker.onerror = () => {
      jobs.forEach((j) => j.fail(new Error('dog worker failed')));
      jobs.clear();
      worker = undefined;
    };
  } catch {
    worker = undefined;
  }
  const ask = <T>(what: object) =>
    new Promise<T>((done, fail) => {
      if (!worker) return fail(new Error('no worker'));
      jobs.set(++next, { done: done as (v: never) => void, fail });
      worker.postMessage({ id: next, ...what });
    });
  return {
    dog: (size, cell) =>
      ask<Awaited<ReturnType<Workshop['dog']>>>({ make: 'dog', size, cell }).catch(async () =>
        (await import('./dog')).buildDog(size, cell),
      ),
    noise: () =>
      ask<Awaited<ReturnType<Workshop['noise']>>>({ make: 'noise' }).catch(async () => {
        const { clumpVolume, strandVolume } = await import('./volumes');
        return { strands: strandVolume(), clumps: clumpVolume() };
      }),
    close: () => worker?.terminate(),
  };
}
