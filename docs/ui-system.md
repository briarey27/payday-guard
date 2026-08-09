# UI System

The application uses one shared presentation layer in `src/shared/ui`.
Feature modules compose these primitives; they do not create local versions of
buttons, fields, text styles, cards, badges, notices, or icons.

## Tokens

`src/styles/tokens.css` is the source of truth for visual values:

- Manrope is bundled locally from `src/assets/fonts`;
- typography has five fixed pixel-based sizes (12, 14, 16, 20, and 48 px) and
  three weights;
- colors are semantic and support light and dark themes;
- Nuqora's exact electric-blue (`#18AEFF`) and aqua (`#07FFEA`) brand colors
  are exposed as foundation tokens; the established ink color (`#17221E`)
  remains the light-theme text and primary-action foundation, while
  coral/orange complements are reserved for warm semantic states such as
  outflows, warnings, and danger;
- spacing follows a four-pixel rhythm;
- radii, control sizes, overlay shadows, focus styles, and motion use named
  tokens.

Feature CSS is limited to layout and geometry. It must reference tokens instead
of declaring colors, font sizes, font weights, spacing, or radii directly.

## Primitives

- `Typography` owns every visible text style and preserves the semantic element
  through its `as` prop.
- `Button` owns button variants, sizes, icon-only state, full-width state, and
  loading state. `IconButton` is the accessible icon-only specialization.
  Actions placed inside a content block use the compact `sm` size; primary
  screen actions and modal form actions can retain a larger task-appropriate
  size.
- `TextInput`, `Select`, `Checkbox`, `RadioGroup`, `Radio`, `Slider`, and
  `FileInput` own native form controls, labels, hints, errors, and accessibility
  attributes.
  Text-entry controls use 20 px text and stay constrained to their parent width
  even when their value is long. Invalid controls expose `aria-invalid` and a
  shared danger outline; a form-level transient alert owns the visible error
  message so features do not duplicate it inline.
- `Surface`, `Card`, `Screen`, and `StatusCard` own recurring containers and
  screen structure. Content surfaces are flat and default to the compact `sm`
  padding, which maps to `--space-3`; they do not use `box-shadow`.
  `Badge`, `Notice`, and `TransientNotice` own status and feedback presentation.
  Danger badges use an opaque danger background with high-contrast light text.
- `Stack`, `Inline`, `Divider`, and `ScrollArea` own recurring layout behavior.
- `Tabs` owns header tab navigation and can separate its logical selection from
  a continuously positioned visual indicator for swipe-driven workspaces.
  `BottomSheetModal` owns portal, focus,
  inert, drag, dismissal, and enter/exit behavior. A lazy-loaded sheet keeps its
  Suspense boundary outside the modal so the entrance starts only after the
  complete content is ready; a short loading fallback must not determine the
  visible sheet height. Modal and guidance overlays may use shadow for layer
  separation; ordinary content blocks and fixed navigation stay flat.
- `Icon` is the only application icon renderer and owns semantic icon tones.
  `IconButton` can pair those tones with a transparent button variant while
  preserving an accessible touch target. SVG source files live in
  `src/assets/icons`; installable PWA icons live in `public/assets/icons`.
- Brand artwork is kept separate from interface icons: the source mark lives in
  `src/assets/brand`, while favicon and installable variants live in
  `public/assets/icons`. Brand marks remain transparent when composed on an
  application, browser, or operating-system surface.

## Feature rules

1. Do not render native buttons or form controls outside `src/shared/ui`.
2. Do not add inline SVG to React components.
3. Render visible text with `Typography`, including headings and button labels.
4. Prefer a shared primitive state or variant before adding a feature class.
5. Keep feature CSS structural and remove selectors when their markup is
   removed.
6. Keep calculations and store actions outside UI primitives.
7. Settings sections use flat `soft` surfaces. Compact option pairs may use a
   two-column feature layout, while labels, hints, controls, and accessibility
   remain owned by shared form primitives.
