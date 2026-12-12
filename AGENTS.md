# Project conventions

- Put shared UI primitives in `src/lib/components`.
- Organize each feature under `src/lib/<feature>/components`, `src/lib/<feature>/utils`, and `src/lib/<feature>/types`. Keep feature-specific logic and domain types in their respective folders.
- Use Tailwind classes in components for one-off styling. Keep global resets and element defaults in `@layer base` in `src/style.css`.
- Put recurring style patterns that need a shared class in `@layer utilities` in `src/style.css`. Keep theme tokens in `@theme` and avoid unlayered style rules.
- Use semantic color roles in components, utilities, and canvas renderers. Reference primitive palette tokens only when mapping semantic roles. Keep raw UI colors in the primitive palette.
- Define the primitive palette in `src/lib/design-system/primitives.css`. Define light and dark semantic mappings and their Tailwind aliases in `src/lib/design-system/semantics.css`.
