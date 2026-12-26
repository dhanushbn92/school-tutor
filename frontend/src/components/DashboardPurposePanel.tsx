import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { TargetScene } from "@/components/TargetScene";

/**
 * The "why this platform exists" panel for the dashboard.
 *
 * Every role sees a version of the same idea — practice, again and
 * again, is the engine — phrased in the language that matters to
 * them. The headline is bold, the philosophy line is quiet under
 * it, and a single primary CTA points each role at the action that
 * keeps their practice loop running:
 *
 *   learner / individual_learner   → Start a quiz
 *   teacher                         → New quiz from bank
 *   school_admin                    → School report
 *   platform_admin                  → Generate content
 *
 * Visually distinct from the operational widgets below (gradient
 * accent strip down the left, display font, larger type) so it
 * reads as a permanent reminder of why the dashboard exists, not
 * just another stat card.
 *
 * Sits ABOVE the existing stat cards on the dashboard. The
 * splash-screen welcome animation is a one-moment ritual; this
 * panel is the durable place where the platform's purpose lives.
 */
type RoleKey =
  | "learner"
  | "teacher"
  | "school_admin"
  | "platform_admin";

interface RoleContent {
  /** Bold one-line claim that captures the practice ethos for this role. */
  headline: string;
  /** Single sentence explaining what the role does on the platform. */
  lead: string;
  /** Primary CTA label. */
  ctaLabel: string;
  /** Primary CTA target route. */
  ctaHref: string;
}

const ROLE_CONTENT: Record<RoleKey, RoleContent> = {
  learner: {
    headline: "Practice. Again. And again.",
    lead:
      "Each quiz is another arrow drawn toward mastery. Take one, see where you slipped, take another — your mastery map updates with every attempt.",
    ctaLabel: "Start a quiz",
    ctaHref: "/quick-quiz",
  },
  teacher: {
    headline: "Guide every shot.",
    lead:
      "Build quizzes from the approved bank, watch mastery climb in your gradebook, and step in exactly where your students are still getting it wrong.",
    ctaLabel: "New quiz from bank",
    ctaHref: "/assessments/new",
  },
  school_admin: {
    headline: "Build a culture of practice.",
    lead:
      "See weak topics across every class, every teacher, every section. Spot drift early and intervene before the term-end exam makes it expensive.",
    ctaLabel: "School report",
    ctaHref: "/school-report",
  },
  platform_admin: {
    headline: "Curate the practice ground.",
    lead:
      "Every approved question and every published worksheet becomes another arrow in every learner's quiver. Keep the catalog strong; keep the practice flowing.",
    ctaLabel: "Generate content",
    ctaHref: "/generate",
  },
};

export function DashboardPurposePanel({ role }: { role: RoleKey }) {
  const content = ROLE_CONTENT[role];
  return (
    <section className="relative isolate mb-8 overflow-hidden rounded-3xl bg-(--color-field) p-6 text-white sm:p-8">
      <TargetScene
        arrows={[]}
        className="absolute -right-16 top-1/2 -z-10 w-72 -translate-y-1/2 opacity-30 md:opacity-100"
      />
      <h2 className="font-display text-2xl font-extrabold leading-tight md:max-w-[62%] md:text-3xl">{content.headline}</h2>
      <p className="mt-2 max-w-xl leading-relaxed text-white/85 md:max-w-[62%]">{content.lead}</p>
      <Button asChild size="lg" variant="aim" className="mt-5">
        <Link to={content.ctaHref}>{content.ctaLabel}</Link>
      </Button>
    </section>
  );
}
