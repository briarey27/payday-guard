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
- spacing follows a four-pixel rhythm;
- radii, control sizes, shadows, focus styles, and motion use named tokens.

Feature CSS is limited to layout and geometry. It must reference tokens instead
of declaring colors, font sizes, font weights, spacing, or radii directly.

## Primitives

- `Typography` owns every visible text style and preserves the semantic element
  through its `as` prop.
- `Button` owns button variants, sizes, icon-only state, full-width state, and
  loading state. `IconButton` is the accessible icon-only specialization.
- `TextInput`, `Select`, `Checkbox`, `RadioGroup`, `Radio`, and `FileInput` own
  native form controls, labels, hints, errors, and accessibility attributes.
  Text-entry controls use 20 px text and stay constrained to their parent width
  even when their value is long.
- `Surface`, `Card`, `Screen`, and `StatusCard` own recurring containers and
  screen structure; `Badge`, `Notice`, and `TransientNotice` own status and
  feedback presentation.
- `Stack`, `Inline`, `Divider`, and `ScrollArea` own recurring layout behavior.
- `Tabs` owns header tab navigation; `BottomSheetModal` owns portal, focus,
  inert, drag, and dismissal behavior.
- `Icon` is the only application icon renderer. SVG source files live in
  `src/assets/icons`; installable PWA icons live in `public/assets/icons`.

## Feature rules

1. Do not render native buttons or form controls outside `src/shared/ui`.
2. Do not add inline SVG to React components.
3. Render visible text with `Typography`, including headings and button labels.
4. Prefer a shared primitive state or variant before adding a feature class.
5. Keep feature CSS structural and remove selectors when their markup is
   removed.
6. Keep calculations and store actions outside UI primitives.
