import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CodeBlock,
  colorTokens,
  CourseCover,
  ExerciseBox,
  Input,
  Label,
  Logo,
  PricingCard,
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  UnchkBadge,
} from "@learnity/ui";
import { CircleAlert } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { env } from "@/lib/env";

import { demo } from "./demo-content";

export const metadata: Metadata = {
  title: demo.meta.title,
  robots: { index: false, follow: false },
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6 border-t border-line pt-12">
      <h2 id={id} className="text-h2">
        {title}
      </h2>
      {children}
    </section>
  );
}

// Page de développement : visible en local et sur les previews, introuvable en production.
export default function DesignSystemPage() {
  if (env.VERCEL_ENV === "production") notFound();

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-12 md:px-6 md:py-24">
      <header className="flex flex-col items-start gap-4">
        <Logo />
        <h1 className="text-h1">{demo.title}</h1>
        <p className="max-w-[68ch] text-body-l text-ink-muted">{demo.intro}</p>
      </header>

      <Section id="couleurs" title={demo.sections.colors}>
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {colorTokens.map((token) => (
            <li
              key={token.name}
              className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3"
            >
              <span
                aria-hidden="true"
                className="h-16 rounded-md border border-line"
                style={{ background: `var(--${token.name})` }}
              />
              <span className="font-mono text-mono">{token.name}</span>
              <span className="font-mono text-small text-ink-muted">{token.light}</span>
              <span className="text-small text-ink-muted">{token.usage}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="typographie" title={demo.sections.type}>
        <div className="flex flex-col gap-6">
          {demo.typeSamples.map((sample) => (
            <div key={sample.token} className="flex flex-col gap-1">
              <span className="font-mono text-small text-ink-muted">{sample.token}</span>
              <p
                className={
                  {
                    "display-xl": "font-display text-[2.75rem] leading-[1.05] md:text-display-xl",
                    "display-l": "font-display text-display-l",
                    h1: "font-display text-h1",
                    h2: "font-display text-h2",
                    h3: "font-display text-h3",
                    "body-l": "text-body-l",
                    body: "text-body",
                    small: "text-small",
                    mono: "font-mono text-mono",
                  }[sample.token]
                }
              >
                {sample.text}
              </p>
            </div>
          ))}
          <p className="font-display text-h2">
            {demo.markedTitle.before}
            <span className="mark-surligneur">{demo.markedTitle.mark}</span>
            {demo.markedTitle.after}
          </p>
        </div>
      </Section>

      <Section id="formes" title={demo.sections.shapes}>
        <div className="flex flex-wrap gap-4">
          {demo.radius.map((radius) => (
            <div
              key={radius}
              className={`flex size-24 items-end border-[1.5px] border-line-strong bg-surface p-2 font-mono text-small ${
                {
                  sm: "rounded-sm",
                  md: "rounded-md",
                  lg: "rounded-lg",
                  xl: "rounded-xl",
                  pill: "rounded-pill",
                }[radius]
              }`}
            >
              {radius}
            </div>
          ))}
          <div className="flex size-24 items-end rounded-lg bg-surface p-2 font-mono text-small shadow-card">
            card
          </div>
          <div className="flex size-24 items-end rounded-md border-[1.5px] border-ink bg-declic p-2 font-mono text-small shadow-press">
            press
          </div>
        </div>
      </Section>

      <Section id="boutons" title={demo.sections.buttons}>
        <div className="flex flex-wrap items-center gap-3">
          <Button>{demo.buttons.primary}</Button>
          <Button variant="declic">{demo.buttons.declic}</Button>
          <Button variant="secondary">{demo.buttons.secondary}</Button>
          <Button variant="ghost">{demo.buttons.ghost}</Button>
          <Button disabled>{demo.buttons.disabled}</Button>
          <a href="#boutons" className={buttonVariants({ variant: "secondary" })}>
            {demo.buttons.link}
          </a>
          <Button size="sm">{demo.buttons.small}</Button>
          <Button size="lg">{demo.buttons.large}</Button>
        </div>
      </Section>

      <Section id="formulaire" title={demo.sections.form}>
        <form className="flex max-w-md flex-col gap-5" action="#">
          <div className="flex flex-col gap-2">
            <Label htmlFor="demo-name">{demo.form.nameLabel}</Label>
            <Input
              id="demo-name"
              name="name"
              autoComplete="name"
              placeholder={demo.form.namePlaceholder}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="demo-email">{demo.form.emailLabel}</Label>
            <Input
              id="demo-email"
              name="email"
              type="email"
              autoComplete="email"
              aria-invalid="true"
              aria-describedby="demo-email-error"
            />
            <p id="demo-email-error" className="m-0 flex items-start gap-1.5 text-small text-error">
              <CircleAlert aria-hidden="true" strokeWidth={2} className="mt-0.5 size-4 shrink-0" />
              {demo.form.emailError}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="demo-level">{demo.form.levelLabel}</Label>
            <Select id="demo-level" name="level" defaultValue="L3">
              {demo.form.levels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </Select>
          </div>
          <Button type="button" size="lg" block>
            {demo.form.submit}
          </Button>
        </form>
      </Section>

      <Section id="retours" title={demo.sections.feedback}>
        <div className="flex flex-wrap gap-2">
          <Badge variant="declic">{demo.badges.declic}</Badge>
          <Badge variant="ink">{demo.badges.ink}</Badge>
          <Badge variant="outline">{demo.badges.outline}</Badge>
          <Badge variant="success">{demo.badges.success}</Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {(["info", "success", "warning", "error"] as const).map((variant) => (
            <Alert key={variant} variant={variant} role="note">
              <AlertTitle>{demo.alerts[variant].title}</AlertTitle>
              <AlertDescription>{demo.alerts[variant].text}</AlertDescription>
            </Alert>
          ))}
        </div>
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>{demo.alerts.info.title}</CardTitle>
            <CardDescription>{demo.alerts.info.text}</CardDescription>
          </CardHeader>
          <CardContent>{demo.alerts.success.text}</CardContent>
        </Card>
      </Section>

      <Section id="onglets" title={demo.sections.tabs}>
        <Tabs defaultValue={demo.tabs[0].id}>
          <TabsList aria-label={demo.sections.tabs}>
            {demo.tabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {demo.tabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id}>
              {tab.text}
            </TabsContent>
          ))}
        </Tabs>
      </Section>

      <Section id="apprentissage" title={demo.sections.learning}>
        <div className="flex max-w-[720px] flex-col gap-4">
          <CodeBlock code={demo.code.source} language={demo.code.language} />
          <ExerciseBox
            statement={<p className="m-0">{demo.exercise.statement}</p>}
            hint={<p className="m-0">{demo.exercise.hint}</p>}
            solution={<CodeBlock code={demo.exercise.solutionCode} language={demo.code.language} />}
          />
        </div>
      </Section>

      <Section id="cours" title={demo.sections.courses}>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-6 p-0">
          {demo.courses.map((course) => (
            <li
              key={course.title}
              className="overflow-hidden rounded-lg border border-line bg-surface"
            >
              <CourseCover
                tone={course.tone}
                glyph={course.glyph}
                glyphFont={course.glyphFont}
                label={course.label}
              />
              <p className="m-0 px-5.5 pt-4.5 pb-5.5 font-display text-h3">{course.title}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="offres" title={demo.sections.pricing}>
        <p className="m-0 text-small text-ink-muted">{demo.pricingNote}</p>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] items-stretch gap-6 pt-4">
          {demo.pricing.map((plan) => {
            const featured = "ribbon" in plan;
            return (
              <PricingCard
                key={plan.name}
                name={plan.name}
                price={plan.price}
                period={"period" in plan ? plan.period : undefined}
                description={plan.description}
                features={[...plan.features]}
                featured={featured}
                ribbon={featured ? plan.ribbon : undefined}
                action={
                  <Button
                    variant={featured ? "declic" : plan.price === 0 ? "secondary" : "primary"}
                    size="lg"
                    block
                  >
                    {plan.action}
                  </Button>
                }
              />
            );
          })}
        </div>
      </Section>

      <Section id="marque" title={demo.sections.brand}>
        <div className="flex flex-wrap items-center gap-6">
          <Logo />
          <Logo type="symbol" />
          <div className="flex items-center gap-6 rounded-lg bg-ink p-6">
            <Logo variant="negative" />
            <Logo variant="negative" type="symbol" />
          </div>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            {demo.brand.navLabel}
            <UnchkBadge />
          </span>
        </div>
      </Section>
    </main>
  );
}
