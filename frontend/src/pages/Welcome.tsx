import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check, Leaf, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { SubjectMark } from "@/components/SubjectCover";
import { Target } from "@/components/Target";
import { TargetScene } from "@/components/TargetScene";
import { Button } from "@/components/ui/button";
import { ArcherScene } from "@/components/welcome/ArcherScene";
import { BulbLab } from "@/components/welcome/BulbLab";
import { FirstShot } from "@/components/welcome/FirstShot";
import { RobotGuide } from "@/components/welcome/RobotGuide";
import { RoleTabs } from "@/components/welcome/RoleTabs";
import { TriesFigure } from "@/components/welcome/TriesFigure";
import { BRAND_NAME } from "@/lib/brand";
import { subjectTheme, subjectVar } from "@/lib/subjectTheme";
import { useInView } from "@/lib/useInView";
import { cn } from "@/lib/utils";

const WRAP = "mx-auto w-full max-w-7xl px-5 sm:px-8";
const TEXT_LINK =
  "inline-flex min-h-11 items-center rounded pt-1 font-semibold underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-(--color-ring)";
const H2 = "text-4xl font-extrabold leading-[1.15] sm:text-5xl lg:text-6xl";

/** The books on the shelf, with the classes that have questions today. */
const SHELF = [
  { name: "Science", where: ["CBSE 6, 10", "NIOS 10"], tall: true },
  { name: "Mathematics", where: ["CBSE 6, 10", "NIOS 10, 12"] },
  { name: "Hindi", where: ["CBSE 6, 10"], tall: true },
  { name: "Physics", where: ["NIOS 12"] },
  { name: "English", where: ["CBSE 6, 10"], tall: true },
  { name: "Chemistry", where: ["NIOS 12"] },
  { name: "Social Science", where: ["CBSE 6, 10", "NIOS 10"], tall: true },
  { name: "Biology", where: ["NIOS 12"] },
  { name: "Sanskrit", where: ["CBSE 6, 10", "NIOS 10, 12"], tall: true },
];

/** What visitors see at the front door, before they sign in. */
export function WelcomePage() {
  return (
    <div className="overflow-x-clip bg-white">
      <Hero />
      <main>
        <Why />
        <TryIt />
        <section id="who" className="bg-(--color-muted) py-20 lg:py-28">
          <div className={WRAP}>
            <h2 className={cn(H2, "mb-9 max-w-[20ch]")}>Everyone around a child, looking at the same target</h2>
            <RoleTabs />
          </div>
        </section>
        <Shelf />
      </main>
      <Closing />
    </div>
  );
}

function Hero() {
  const [cheer, setCheer] = useState(false);
  useEffect(() => {
    if (!cheer) return;
    const timer = setTimeout(() => setCheer(false), 2400);
    return () => clearTimeout(timer);
  }, [cheer]);

  return (
    <>
      <header className={cn(WRAP, "flex items-center justify-between gap-4 py-5")}>
        <span className="flex items-center gap-3">
          <BrandLogo size={40} />
          <span className="font-display text-xl font-bold">{BRAND_NAME}</span>
        </span>
        <nav aria-label="Welcome" className="flex items-center gap-7">
          <span className="hidden sm:block">
            <a href="#why" className={TEXT_LINK}>
              Why we are building this
            </a>
          </span>
          <Link to="/login" className={TEXT_LINK}>
            Sign in
          </Link>
        </nav>
      </header>

      {/* The words lead. The archer is a framed picture beside them, as wide as
          the text column and ending on the same right edge as the header. */}
      <div
        className={cn(
          WRAP,
          "grid gap-y-10 pb-16 pt-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-14 lg:gap-y-8 lg:pb-20 lg:pt-6",
        )}
      >
        <div>
          <h1 className="text-[2.9rem] font-extrabold leading-[1.08] sm:text-6xl lg:text-[3.1rem] xl:text-[4rem]">
            Nobody is born with this aim.
          </h1>
          <p className="mt-5 max-w-[32rem] text-xl leading-relaxed">
            It comes from practice. {BRAND_NAME} gives school students a place to practise a chapter until it feels
            easy.
          </p>
          <Button asChild variant="aim" size="xl" className="mt-6">
            <Link to="/signup-individual">Start practising</Link>
          </Button>
        </div>
        <ArcherScene className="sm:max-lg:w-[26rem] lg:col-start-2 lg:row-span-2 lg:row-start-1" onCentre={() => setCheer(true)} />
        <RobotGuide cheer={cheer} />
      </div>
    </>
  );
}

function Why() {
  return (
    <section id="why" className="scroll-mt-0 bg-(--color-field) text-white">
      <div className={cn(WRAP, "grid items-center gap-x-16 gap-y-12 py-20 lg:grid-cols-[1fr_1.15fr] lg:py-28")}>
        <div>
          <h2 className={H2}>One test is one arrow.</h2>
          <div className="mt-7 max-w-[34rem] space-y-5 text-pretty text-xl leading-relaxed text-white/90">
            <p>
              A child meets a hard chapter, writes one test and gets one mark. Then the class moves on. Nobody ever
              learned archery that way.
            </p>
            <p>
              We are building {BRAND_NAME} for all the arrows after that one: as many tries as it takes, a reason after
              every miss, and no shame in missing.
            </p>
          </div>
        </div>
        <TriesFigure />
      </div>
      <div className="border-t border-white/20">
        <div className={cn(WRAP, "grid items-center gap-x-16 gap-y-5 py-12 lg:grid-cols-[1fr_1.15fr] lg:py-16")}>
          <p lang="sa" className="font-display text-[clamp(4rem,17vw,8rem)] font-extrabold leading-[1.25] lg:text-[min(9vw,8rem)]">
            धनञ्जय
          </p>
          <p className="max-w-[36rem] text-pretty text-xl leading-relaxed text-white/90">
            {BRAND_NAME} is another name for Arjuna, the archer who saw only the bird he was aiming at. The story we
            like best is a quieter one. He went on practising after dark, when nobody was watching.
          </p>
        </div>
      </div>
    </section>
  );
}

function Panel({ title, text, className, children }: { title: string; text: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn("flex flex-col gap-8 rounded-[2rem] p-6 sm:p-9", className)}>
      <div>
        <h3 className="text-3xl font-extrabold leading-tight sm:text-4xl">{title}</h3>
        <p className="mt-3 max-w-[32rem] text-lg leading-relaxed opacity-90">{text}</p>
      </div>
      <div className="my-auto">{children}</div>
    </section>
  );
}

function TryIt() {
  return (
    <section id="try" className={cn(WRAP, "scroll-mt-4 py-20 lg:py-28")}>
      <h2 className={cn(H2, "max-w-[17ch]")}>Do not take our word for it. Take a shot.</h2>
      <div className="mt-10 grid gap-5 lg:grid-cols-12">
        <section className="grid items-center gap-x-12 gap-y-8 rounded-[2rem] bg-(--color-field) p-6 text-white sm:p-9 lg:col-span-12 lg:grid-cols-[1fr_1.05fr] lg:p-14">
          <div>
            <h3 className="text-3xl font-extrabold leading-tight sm:text-5xl sm:leading-[1.15]">Every answer lands somewhere</h3>
            <p className="mt-4 max-w-[30rem] text-xl leading-relaxed text-white/90">
              Get it right and the arrow goes to the centre. Miss, and you see where it went and shoot again. These five
              questions work just like a real quiz here.
            </p>
          </div>
          <FirstShot />
        </section>

        <Panel
          title="Pull the wire. Watch the bulb."
          text="Ideas are easier to believe when you can move them. Many chapters come with experiments like this one."
          className="bg-(--color-subject-science) text-white lg:col-span-7"
        >
          <BulbLab />
        </Panel>

        <Panel
          title="Mistakes come back, kindly"
          text="A question you miss returns until you get it right twice in a row."
          className="bg-(--color-secondary) lg:col-span-5"
        >
          <Comeback />
        </Panel>

        <Panel
          title="Watch the rings fill"
          text="Each subject is a target. The rings fill as goals are mastered, and the centre lights up at the end."
          className="bg-(--color-subject-social-soft) lg:col-span-5"
        >
          <Rings />
        </Panel>

        <Panel
          title="Stuck? Ask it to explain again."
          text="The AI tutor puts things in simpler words and stays inside the chapter. It is switched on learner by learner."
          className="bg-(--color-subject-english) text-white lg:col-span-7"
        >
          <div className="space-y-4 text-lg leading-snug sm:text-xl sm:leading-normal">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-white/20 px-5 py-3">
              Explain globes and maps in simpler words, with an example.
            </p>
            <p className="w-fit max-w-[92%] rounded-2xl rounded-bl-md bg-white px-5 py-3.5 text-(--color-foreground)">
              Think of a globe like a ball and a map like a piece of paper. The ball shows the whole Earth, but it is
              hard to see small things. The paper can show small details.
            </p>
          </div>
        </Panel>
      </div>
    </section>
  );
}

/** One question over a week: missed, then right, then right again. */
function Comeback() {
  const days = [
    { day: "Monday", note: "Not yet", ok: false },
    { day: "Wednesday", note: "Right, once more to go", ok: true },
    { day: "Saturday", note: "Right again. Off the list!", ok: true },
  ];
  return (
    <ol className="space-y-4">
      {days.map((d, i) => (
        <li
          key={d.day}
          className="flex items-center gap-4 rounded-2xl bg-white px-5 py-5"
          style={{ marginLeft: `${i * 6}%`, marginRight: `${(2 - i) * 6}%` }}
        >
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              d.ok ? "bg-(--color-success) text-white" : "border-2 border-(--color-input) text-(--color-muted-foreground)",
            )}
          >
            {d.ok ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden /> : <X className="h-5 w-5" strokeWidth={3} aria-hidden />}
          </span>
          <span className="leading-snug">
            <span className="block font-display text-lg font-bold">{d.day}</span>
            <span className="text-(--color-muted-foreground)">{d.note}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Rings() {
  const [ref, seen] = useInView<HTMLUListElement>();
  const subjects = [
    { name: "Science", mastered: 0.85 },
    { name: "Hindi", mastered: 0.6 },
    { name: "Mathematics", mastered: 0.45 },
    { name: "Sanskrit", mastered: 0.2 },
  ];
  return (
    <ul ref={ref} className="grid grid-cols-2 gap-x-6 gap-y-6">
      {subjects.map((s) => (
        <li key={s.name} className="text-center font-semibold">
          <Target
            key={String(seen)}
            mastered={seen ? s.mastered : 0}
            tried={seen ? Math.min(1, s.mastered + 0.12) : 0}
            color={subjectVar(subjectTheme(s.name))}
            size={132}
            className="mx-auto mb-2 h-auto w-[min(132px,80%)]"
          />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

function Shelf() {
  return (
    <section className={cn(WRAP, "py-20 lg:py-28")}>
      <h2 className={cn(H2, "max-w-[18ch]")}>Nine subjects on the shelf, and growing</h2>
      <p className="mt-5 max-w-[44rem] text-xl leading-relaxed text-(--color-muted-foreground)">
        More than 48,000 questions and 640 simulations so far, for CBSE Classes 6 and 10 and NIOS Classes 10 and 12.
      </p>
      <ul className="mt-12 grid grid-cols-3 items-end gap-x-3 gap-y-8 sm:gap-x-4 lg:grid-cols-9">
        {SHELF.map((b) => (
          <li key={b.name} className="flex flex-col">
            <span
              className={cn(
                "relative flex items-center justify-center overflow-hidden rounded-r-lg rounded-l-sm pl-2 text-white before:absolute before:inset-y-0 before:left-0 before:w-2.5 before:bg-black/20",
                b.tall ? "aspect-[3/4.3]" : "aspect-[3/3.8]",
              )}
              style={{ background: subjectVar(subjectTheme(b.name)) }}
            >
              {b.name === "Biology" ? (
                <Leaf aria-hidden strokeWidth={1.75} className="h-11 w-11 sm:h-14 sm:w-14" />
              ) : (
                <SubjectMark name={b.name} className="text-[3.25rem] sm:text-7xl lg:text-[4rem]" />
              )}
            </span>
            <span aria-hidden className="-mx-1.5 h-2 bg-(--color-foreground) sm:-mx-2" />
            <span className="mt-3 min-h-20 leading-snug">
              <span className="block font-bold">{b.name}</span>
              {b.where.map((w) => (
                <span key={w} className="block text-sm text-(--color-muted-foreground)">
                  {w}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Closing() {
  return (
    <footer className="relative isolate overflow-hidden bg-(--color-field) text-white">
      <TargetScene
        arrows={[]}
        className="absolute -bottom-[45%] -right-[30%] -z-10 w-[90%] max-w-[46rem] opacity-40 sm:-right-[8%] sm:w-[60%] sm:opacity-100 lg:-bottom-[62%]"
      />
      <div className={cn(WRAP, "py-24 lg:py-32")}>
        <p className="max-w-[12ch] font-display text-5xl font-extrabold leading-[1.1] sm:text-6xl lg:text-7xl">
          Your target is empty. For now.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3">
          <Button asChild size="xl" className="bg-white text-(--color-foreground) hover:bg-white/85">
            <Link to="/signup-individual">Start practising</Link>
          </Button>
          <Link to="/login" className={TEXT_LINK}>
            Sign in
          </Link>
        </div>
      </div>
      <div className={cn(WRAP, "pb-3")}>
        <Link
          to="/inside"
          className="-ml-2 inline-flex min-h-11 items-center rounded px-2 text-sm text-white/85 sm:text-white/65 underline-offset-4 hover:text-white hover:underline focus-visible:text-white focus-visible:outline-3 focus-visible:outline-(--color-ring)"
        >
          Boards, classes and subjects
        </Link>
      </div>
    </footer>
  );
}
