/**
 * The red * after a required field's label. Hidden from screen readers: the input itself
 * carries aria-required (or `required`), so they hear "required" once, not twice.
 */
export function RequiredMark() {
  return (
    <span aria-hidden="true" className="ml-0.5 font-semibold text-danger">
      *
    </span>
  );
}

/** The key shown once at the top of a form: "* Required". */
export function RequiredNote() {
  return (
    <p className="text-sm text-muted">
      Fields marked <RequiredMark /> are required.
    </p>
  );
}
