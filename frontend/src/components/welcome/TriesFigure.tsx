import { TargetScene } from "@/components/TargetScene";
import type { Arrow } from "@/lib/arrows";
import { useInView } from "@/lib/useInView";

const ONE_TEST: Arrow[] = [{ x: 96, y: 118, lean: 4 }];

/** Twelve tries that start wide and close in on the centre. */
const TWELVE_TRIES: Arrow[] = Array.from({ length: 12 }, (_, i) => {
  const radius = 165 * (1 - i / 11) ** 1.35 + 4;
  const turn = ((200 + i * 137.5) * Math.PI) / 180;
  return { x: 200 + radius * Math.cos(turn), y: 200 + radius * Math.sin(turn), lean: ((i * 5) % 13) - 6 };
});

/** One mark against many tries, drawn as two targets side by side. */
export function TriesFigure() {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className="grid grid-cols-2 gap-5 sm:gap-10">
      <figure>
        <TargetScene arrows={seen ? ONE_TEST : []} label="A target with a single arrow, well off the centre" className="w-full" />
        <figcaption className="mt-5 text-center font-display text-lg font-bold leading-tight sm:text-2xl">One test</figcaption>
      </figure>
      <figure>
        <TargetScene
          arrows={seen ? TWELVE_TRIES : []}
          label="The same target after twelve tries, the arrows closing in on the centre"
          className="w-full"
        />
        <figcaption className="mt-5 text-center font-display text-lg font-bold leading-tight sm:text-2xl">Twelve tries</figcaption>
      </figure>
    </div>
  );
}
