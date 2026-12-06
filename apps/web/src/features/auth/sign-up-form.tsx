"use client";

import type { UniversityOption } from "@learnity/core";
import { cn, Input, Select } from "@learnity/ui";
import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import { signUpAction } from "@/actions/auth";
import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import { initialFormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

const t = fr.auth;
const goals = ["discover", "career_change", "studies", "freelance"] as const;

type SignUpFormProps = {
  /** Référentiel lu en base par la page (S6 déjà exclu par core/academic). */
  universities: UniversityOption[];
};

/** AUTH-01 + REN-01 : formulaire d'inscription de la maquette « Inscription et connexion ». */
export function SignUpForm({ universities }: SignUpFormProps) {
  const [state, formAction] = useActionState(signUpAction, initialFormState);
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};

  const [isStudent, setIsStudent] = useState(values.isStudent !== "non");
  const [universityId, setUniversityId] = useState(
    values.universityId || universities[0]?.id || "",
  );
  const university = universities.find((u) => u.id === universityId);
  const [programId, setProgramId] = useState(values.programId || university?.programs[0]?.id || "");
  const program = university?.programs.find((p) => p.id === programId);
  const levels = [...new Set(program?.semesters.map((s) => s.level) ?? [])].sort();
  const [level, setLevel] = useState(values.level || "");
  // Semestres filtrés par le niveau : L1 = S1–S2, L2 = S3–S4, L3 = S5 (niveaux lus en base).
  const semesters = program?.semesters.filter((s) => String(s.level) === level) ?? [];
  const [semesterId, setSemesterId] = useState(values.semesterId || "");
  const semesterValue = semesters.some((s) => s.id === semesterId)
    ? semesterId
    : (semesters[0]?.id ?? "");

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <FormMessage state={state} />

      <Field id="name" label={t.fields.name} error={errors.name}>
        <Input
          name="name"
          autoComplete="name"
          placeholder={t.fields.namePlaceholder}
          defaultValue={values.name}
          required
        />
      </Field>
      <Field id="email" label={t.fields.email} error={errors.email}>
        <Input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={t.fields.emailPlaceholder}
          defaultValue={values.email}
          required
        />
      </Field>
      <Field id="password" label={t.fields.password} error={errors.password}>
        <Input
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder={t.fields.passwordPlaceholder}
          minLength={8}
          required
        />
      </Field>
      <Field id="goal" label={t.fields.goal} error={errors.goal}>
        <Select name="goal" defaultValue={values.goal ?? ""} required>
          <option value="" disabled>
            {t.fields.goalPlaceholder}
          </option>
          {goals.map((goal) => (
            <option key={goal} value={goal}>
              {t.goals[goal]}
            </option>
          ))}
        </Select>
      </Field>

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 p-0 text-small font-semibold text-ink">{t.signUp.isStudent}</legend>
        <input type="hidden" name="isStudent" value={isStudent ? "oui" : "non"} />
        <div className="flex gap-1.5 rounded-md bg-surface-sunken p-1.5">
          {[
            { value: true, label: t.signUp.yes },
            { value: false, label: t.signUp.no },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={isStudent === option.value}
              onClick={() => setIsStudent(option.value)}
              className={cn(
                "min-h-11 flex-1 cursor-pointer rounded-sm text-label text-ink transition-colors duration-150",
                isStudent === option.value
                  ? "bg-surface shadow-card"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      {isStudent ? (
        <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface-sunken p-4">
          <Field id="universityId" label={t.fields.university} error={errors.universityId}>
            <Select
              name="universityId"
              value={universityId}
              onChange={(event) => {
                setUniversityId(event.target.value);
                setProgramId(
                  universities.find((u) => u.id === event.target.value)?.programs[0]?.id ?? "",
                );
                setLevel("");
              }}
            >
              {universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {`${u.shortName} — ${u.name}`}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="programId" label={t.fields.program} error={errors.programId}>
            <Select
              name="programId"
              value={programId}
              onChange={(event) => {
                setProgramId(event.target.value);
                setLevel("");
              }}
            >
              {university?.programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="level" label={t.fields.level} error={errors.level}>
              <Select name="level" value={level} onChange={(event) => setLevel(event.target.value)}>
                <option value="" disabled>
                  —
                </option>
                {levels.map((value) => (
                  <option key={value} value={value}>
                    {t.fields.levelOption(value)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="semesterId" label={t.fields.semester} error={errors.semesterId}>
              <Select
                name="semesterId"
                value={semesterValue}
                onChange={(event) => setSemesterId(event.target.value)}
                disabled={!level}
              >
                {semesters.length === 0 ? (
                  <option value="">{t.fields.semesterPlaceholder}</option>
                ) : null}
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {`S${s.number}`}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <p className="m-0 text-small text-ink-muted">{t.signUp.studentHint}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <label className="flex cursor-pointer items-start gap-3 text-small text-ink">
          <input
            type="checkbox"
            name="acceptTerms"
            aria-invalid={errors.acceptTerms ? true : undefined}
            aria-describedby={errors.acceptTerms ? "acceptTerms-erreur" : undefined}
            className="mt-0.5 size-5 shrink-0 accent-ink"
          />
          <span>
            {t.signUp.termsBefore}
            <Link href={routes.terms} className="text-declic-text">
              {t.signUp.terms}
            </Link>
            {t.signUp.termsMiddle}
            <Link href={routes.privacy} className="text-declic-text">
              {t.signUp.privacy}
            </Link>
            {t.signUp.termsAfter}
          </span>
        </label>
        {errors.acceptTerms ? (
          <p id="acceptTerms-erreur" className="m-0 flex items-start gap-1.5 text-small text-error">
            <CircleAlert aria-hidden="true" strokeWidth={2} className="mt-0.5 size-4 shrink-0" />
            {errors.acceptTerms}
          </p>
        ) : null}
      </div>

      <SubmitButton pendingLabel={t.signUp.pending}>{t.signUp.submit}</SubmitButton>
    </form>
  );
}
