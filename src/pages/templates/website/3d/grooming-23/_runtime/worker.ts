// Shapes the dog and its coat noise off the main thread, so the page stays
// quick to the touch while the 3D gets ready.
import { buildDog, type Size } from './dog';
import { clumpVolume, strandVolume } from './volumes';

type Ask = { id: number } & ({ make: 'dog'; size: Size; cell: number } | { make: 'noise' });
const reply = postMessage as (message: unknown, transfer: Transferable[]) => void;
onmessage = ({ data }: MessageEvent<Ask>) => {
  if (data.make === 'noise') {
    const made = { strands: strandVolume(), clumps: clumpVolume() };
    reply({ id: data.id, made }, [made.strands.buffer, made.clumps.buffer]);
  } else {
    const made = buildDog(data.size, data.cell);
    const arrays = [
      made.position,
      made.normal,
      made.flow,
      made.info,
      made.bent,
      made.bone,
      made.index,
      made.shadow,
    ];
    reply(
      { id: data.id, made },
      [...arrays, ...made.grids.map((g) => g.data)].map((a) => a.buffer as ArrayBuffer),
    );
  }
};
