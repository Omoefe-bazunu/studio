"use client";

import * as React from "react";

// Files can't go in localStorage. The *Src URLs aren't typed by the user,
// and picking a file blanks them, so they aren't saved either..
const EXCLUDED = ["imageFile", "authorImageFile", "imageSrc", "authorImageSrc"];

const normalize = (value) =>
  JSON.stringify(value === "<p></p>" ? "" : (value ?? ""));

export function useFormDraft(form, defaultValues, key, isOpen) {
  const [hasDraft, setHasDraft] = React.useState(false);
  const [resetKey, setResetKey] = React.useState(0);

  const clearDraft = React.useCallback(() => {
    try {
      localStorage.removeItem(key);
    } catch {}
    setHasDraft(false);
  }, [key]);

  React.useEffect(() => {
    if (!isOpen) return;

    form.reset(defaultValues);
    setHasDraft(false);

    // Restore
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft.date) draft.date = new Date(draft.date);
        form.reset(
          { ...defaultValues, ...draft },
          { keepDefaultValues: true },
        );
        setHasDraft(true);
      }
    } catch {}

    // Save on every change
    const subscription = form.watch((values) => {
      const entries = Object.entries(values).filter(
        ([name]) => !EXCLUDED.includes(name),
      );
      const changed = entries.some(
        ([name, value]) =>
          normalize(value) !== normalize(defaultValues[name]),
      );
      try {
        if (changed) {
          localStorage.setItem(
            key,
            JSON.stringify(Object.fromEntries(entries)),
          );
        } else {
          localStorage.removeItem(key);
        }
      } catch {}
    });

    return () => subscription.unsubscribe();
  }, [form, defaultValues, key, isOpen]);

  const clearForm = () => {
    form.reset(defaultValues);
    clearDraft();
    setResetKey((k) => k + 1); // remounts the form so file inputs empty too
  };

  const dismiss = () => setHasDraft(false);

  return { hasDraft, resetKey, clearDraft, clearForm, dismiss };
}
