/** The look shared by selects and inputs. A stronger border on hover, except while invalid (that border stays red) or disabled. */
export const FIELD_CONTROL =
  "min-h-8 rounded-control border border-control bg-surface px-2 text-body text-ink enabled:not-aria-invalid:hover:border-ink";

/** The label around a checkbox and its text: the whole row is the target and shows hover. Add the minimum height where it is used. */
export const CHECKBOX_LABEL =
  "-mx-1 flex cursor-pointer items-center gap-2 rounded-control px-1 text-body text-ink transition-colors hover:bg-hover has-[:disabled]:cursor-not-allowed has-[:disabled]:text-muted has-[:disabled]:hover:bg-transparent";
