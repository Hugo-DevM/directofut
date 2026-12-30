import { GoalsProvider } from "@/components/landing/goals-provider";
import { SiteHeader } from "@/components/landing/site-header";
import { Hero } from "@/components/landing/hero";
import { HeroFieldBackdrop } from "@/components/landing/hero-field-backdrop";
import { MatchCanvasLoader as MatchCanvas } from "@/components/landing/match-canvas/loader";
import { Formats } from "@/components/landing/formats";
import { Matches } from "@/components/landing/matches/matches";
import { Players } from "@/components/landing/players/players";
import { GoalBoard } from "@/components/landing/goal-board";
import { Roles } from "@/components/landing/roles";
import { Road } from "@/components/landing/road";
import { Pricing } from "@/components/landing/pricing";
import { SiteFooter } from "@/components/landing/site-footer";

export default function Home() {
  return (
    <GoalsProvider>
      <div className="overflow-hidden bg-white text-lg leading-[1.45] text-zinc-950">
        <header
          id="inicio"
          className="relative isolate flex min-h-dvh flex-col gap-10 px-4 pt-6 pb-10 sm:px-8 md:px-16 lg:gap-0"
        >
          <HeroFieldBackdrop />
          <SiteHeader />
          <Hero />
        </header>
        <MatchCanvas />
        <Formats />
        <Matches />
        <Players />
        <GoalBoard />
        <Roles />
        <Road />
        <Pricing />
        <SiteFooter />
      </div>
    </GoalsProvider>
  );
}
