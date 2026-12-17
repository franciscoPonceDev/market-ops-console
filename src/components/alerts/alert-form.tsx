"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import {
  useFieldArray,
  useForm,
  type FieldError,
  type UseFormRegisterReturn,
} from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FIELD_CONTROL } from "@/components/ui/field-control";
import { RULE_METRIC_LABELS } from "@/lib/alerts";
import {
  alertSettingsSchema,
  MAX_RULES,
  type AlertRule,
} from "@/lib/schemas/alerts";
import type { Dataset } from "@/lib/schemas/dataset";

const CONTROL = `${FIELD_CONTROL} aria-invalid:border-off-track-mark`;

const NEW_RULE: AlertRule = {
  metric: "attainment",
  operator: "below",
  threshold: NaN,
  scope: "all",
  severity: "warning",
};

// The range and duplicate checks read several fields, so changing one of these rechecks the whole list.
const RECHECK = { deps: "rules" } as const;

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: FieldError;
  children: (props: {
    id: string;
    className: string;
    "aria-invalid": boolean | undefined;
    "aria-describedby": string | undefined;
  }) => React.ReactNode;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="flex max-w-full flex-col gap-1">
      <label htmlFor={id} className="text-small text-muted">
        {label}
      </label>
      {children({
        id,
        className: CONTROL,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? errorId : undefined,
      })}
      {error ? (
        <p id={errorId} className="text-small text-off-track-text">
          {error.message}
        </p>
      ) : null}
    </div>
  );
}

function Select({
  field,
  options,
  ...props
}: React.ComponentProps<"select"> & {
  field: UseFormRegisterReturn;
  options: [value: string, label: string][];
}) {
  return (
    <select {...props} {...field}>
      {options.map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}

/** Edits the whole list of rules. It keeps its own draft, so a failed save loses nothing. */
export function AlertForm({
  dataset,
  saved,
  saving,
  onSave,
}: {
  dataset: Dataset;
  saved: AlertRule[];
  saving: boolean;
  onSave: (rules: AlertRule[], fail: boolean) => void;
}) {
  const {
    control,
    register,
    handleSubmit,
    setFocus,
    reset,
    formState: { errors, isSubmitSuccessful },
  } = useForm<{ rules: AlertRule[] }>({
    resolver: zodResolver(alertSettingsSchema(dataset)),
    // Read once: a rollback must not overwrite what was typed.
    defaultValues: { rules: saved },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "rules" });
  const [fail, setFail] = useState(false);
  const addRef = useRef<HTMLButtonElement>(null);
  const removedAt = useRef<number | null>(null);

  useEffect(() => {
    const index = removedAt.current;
    if (index === null) return;
    removedAt.current = null;
    if (index < fields.length) setFocus(`rules.${index}.metric`);
    else addRef.current?.focus();
  }, [fields, setFocus]);

  // A saved form starts afresh, so a new row isn't marked wrong before it is filled in.
  useEffect(() => {
    if (isSubmitSuccessful) reset(undefined, { keepValues: true });
  }, [isSubmitSuccessful, reset]);

  const problems = (errors.rules ?? []) as Partial<
    Record<keyof AlertRule, FieldError>
  >[];
  const count = Object.values(problems).reduce(
    (sum, problem) => sum + Object.keys(problem ?? {}).length,
    0,
  );

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ rules }) => {
        if (!saving) onSave(rules, fail);
      })}
      className="flex w-full flex-col items-start gap-3"
    >
      {count > 0 ? (
        <p role="alert" className="text-body text-off-track-text">
          {count} {count === 1 ? "problem stops" : "problems stop"} the rules
          being saved.
        </p>
      ) : null}
      {fields.map((item, index) => {
        const id = `rule-${item.id}`;
        const error = problems[index];
        return (
          <fieldset
            key={item.id}
            className="flex w-full flex-wrap items-start gap-2 border-b border-line pb-3"
          >
            <legend className="mb-1 text-body font-medium text-ink">
              Rule {index + 1}
            </legend>
            <Field id={`${id}-metric`} label="Measure" error={error?.metric}>
              {(props) => (
                <Select
                  {...props}
                  field={register(`rules.${index}.metric`, RECHECK)}
                  options={[
                    ["attainment", RULE_METRIC_LABELS.attainment],
                    ["growth", RULE_METRIC_LABELS.growth],
                  ]}
                />
              )}
            </Field>
            <Field
              id={`${id}-operator`}
              label="Condition"
              error={error?.operator}
            >
              {(props) => (
                <Select
                  {...props}
                  field={register(`rules.${index}.operator`, RECHECK)}
                  options={[
                    ["below", "Below"],
                    ["above", "Above"],
                  ]}
                />
              )}
            </Field>
            <Field
              id={`${id}-threshold`}
              label="Threshold (%)"
              error={error?.threshold}
            >
              {(props) => (
                <input
                  {...props}
                  {...register(`rules.${index}.threshold`, {
                    valueAsNumber: true,
                  })}
                  type="number"
                  step="0.1"
                  className={`${props.className} w-28`}
                />
              )}
            </Field>
            <Field id={`${id}-scope`} label="Where" error={error?.scope}>
              {(props) => (
                <select
                  {...props}
                  {...register(`rules.${index}.scope`, RECHECK)}
                >
                  <option value="all">All markets</option>
                  <optgroup label="Regions">
                    {dataset.regions.map((region) => (
                      <option key={region.id} value={`region:${region.id}`}>
                        {region.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Markets">
                    {dataset.markets.map((market) => (
                      <option key={market.id} value={`market:${market.id}`}>
                        {market.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              )}
            </Field>
            <Field
              id={`${id}-severity`}
              label="Severity"
              error={error?.severity}
            >
              {(props) => (
                <Select
                  {...props}
                  field={register(`rules.${index}.severity`, RECHECK)}
                  options={[
                    ["warning", "Warning"],
                    ["critical", "Critical"],
                  ]}
                />
              )}
            </Field>
            <Button
              variant="ghost"
              className="self-end"
              aria-label={`Remove rule ${index + 1}`}
              onClick={() => {
                removedAt.current = index;
                remove(index);
              }}
            >
              Remove
            </Button>
          </fieldset>
        );
      })}
      <Button
        ref={addRef}
        disabled={fields.length >= MAX_RULES}
        onClick={() =>
          append(NEW_RULE, { focusName: `rules.${fields.length}.metric` })
        }
      >
        Add rule
      </Button>
      <label className="-mx-1 flex min-h-6 cursor-pointer items-center gap-2 rounded-control px-1 text-body text-ink transition-colors hover:bg-hover">
        <input
          type="checkbox"
          checked={fail}
          onChange={(event) => setFail(event.target.checked)}
          className="size-4 accent-accent"
        />
        Make this save fail (demo)
      </label>
      {/* Not `disabled`, which would drop keyboard focus on every save. */}
      <Button
        type="submit"
        variant="primary"
        aria-disabled={saving ? true : undefined}
      >
        Save rules
      </Button>
    </form>
  );
}
