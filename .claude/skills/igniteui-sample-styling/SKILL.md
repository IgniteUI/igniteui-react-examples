---
name: igniteui-sample-styling
description: "Rules for writing and reviewing the CSS of a sample that the Ignite UI documentation embeds, so that the sample works in every theme the docs theme picker offers (Material, Fluent, Bootstrap and Indigo, in light and dark). Use when writing, changing or reviewing a sample's src/index.css, when a sample color looks wrong in one theme, or when a design review flags a sample's colors. Not for building an application theme or a custom palette."
---

# Ignite UI sample styling

The docs theme picker switches every embedded sample between Material, Fluent, Bootstrap and
Indigo, in light and dark. A color that a sample sets as a fixed value either fights the theme or
needs one more exception for one theme. These rules keep a sample's colors inside the theme's
palette, and its stylesheet out of the theme's way.

In this repo the sample stylesheet is `samples/<group>/<component>/<name>/src/index.css`. The samples
browser loads the sample's theme as a `<link data-ig-theme>`, and `src/utils/sample-theme.ts`
re-points that link when the docs picker posts a selection into the sample's iframe.

## Rules

The rules are shared by the Angular, Web Components, React and Blazor samples repos, worded the
same in each. Only the [platform section](#platform-react) differs.

### 1. A sample colors only what its design colors

A sample's CSS holds layout, and the colors that its design shows. The theme already colors every
component, so a sample sets a color, background or border color only where the design shows one
that the theme does not give. It does not choose a color of its own, and it does not repeat a color
that the theme already applies.

Wrong: the badge already gets its text color from the theme, and `#fff` is a fixed value.

```css
igc-badge::part(base) {
    color: #fff;
}
```

Right: no color rule, so the badge keeps the theme's text color, and the sample sets only its
layout.

```css
igc-badge {
    --ig-size: var(--ig-size-small);
}
```

### 2. Colors and text styles come from the theme

Colors come from the theme. The caption style of the sample labels, the "Aktiv Grotesk" font with
its gray color, is deliberate and stays as it is. Other text styles that the design asks for use
the theme's typography classes, such as `ig-typography__subtitle-2` or `ig-typography__body-2`,
inside an element with the `ig-typography` class.

Wrong: a hand-made text style with its own size, weight and color.

```tsx
<div className="sample">
    <span className="group-title">Destinations by region</span>
</div>
```

```css
.group-title {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--ig-gray-800);
}
```

Right: the theme's typography class, and the sample label caption kept as it is.

```tsx
<div className="sample ig-typography">
    <span className="ig-typography__subtitle-2">Destinations by region</span>
    <span className="state-label">Success</span>
</div>
```

```css
/* the sample label caption, deliberate in every sample */
.state-label {
    font: 400 13px / 20px "Aktiv Grotesk", sans-serif;
    letter-spacing: 0.3px;
    color: var(--ig-gray-600);
}
```

### 3. No color rules for one theme

A sample has no color rules for one theme. When a color looks wrong in one theme, the fix is a
palette shade that works in every theme, or no color when the design does not ask for one. It does
not add a rule for that theme.

Wrong: a custom color, then an exception for the theme it looked wrong in.

```css
igc-icon-button[variant="flat"] {
    --ig-flat-icon-button-foreground: var(--ig-gray-700);
}

@container style(--ig-theme: indigo) {
    igc-icon-button[variant="flat"] {
        --ig-flat-icon-button-foreground: var(--ig-gray-500);
    }
}
```

Right: the rule for one theme removed. The design draws the icon in a secondary gray, and one gray
shade reads in every theme, because gray inverts in a dark theme. When the design shows no such
color, the first rule goes too.

```css
igc-icon-button[variant="flat"] {
    --ig-flat-icon-button-foreground: var(--ig-gray-700);
    --ig-flat-icon-button-hover-foreground: var(--ig-gray-700);
    --ig-flat-icon-button-focus-foreground: var(--ig-gray-700);
    --ig-flat-icon-button-focus-hover-foreground: var(--ig-gray-700);
    --ig-flat-icon-button-active-foreground: var(--ig-gray-700);
}
```

The color goes through the icon button's own variables, with its hover, focus and active states
(rule 5). `color` on `igc-icon-button` does not reach the icon: the button sets the icon's color
itself.

### 4. Layout may change by theme only when the theme changes what the sample can show

A sample may change its layout by theme when the theme itself changes what the sample can show. An
example is the box type of the input components, such as Input, Select and Combo, which only
Material draws differently from the border type. The sample root gets `container-name: sample`, and
the rule uses `@container sample not style(--ig-theme: material)`. Such a rule changes layout only.

Wrong: no container name, a rule that matches one theme, and a color inside it.

```css
@container style(--ig-theme: fluent) {
    .box-type {
        display: none;
        border-color: var(--ig-gray-400);
    }
}
```

Right: from `samples/inputs/combo/validation/src/index.css`.

```css
.sample {
    display: flex;
    container-name: sample;
}

/* the box type looks like the border type outside the Material theme, so the other themes show
   the border type alone, without the type labels */
@container sample not style(--ig-theme: material) {
    .states {
        grid-template-columns: repeat(3, minmax(0, 17.4375rem));
    }

    .type-label,
    .box-type {
        display: none;
    }
}
```

### 5. Every color is a palette variable

A color that a sample sets is a variable of the theme palette, `var(--ig-<family>-<shade>)`, from
the primary, secondary, gray, surface, info, success, warn or error family. Text and icons on top
of a palette color take that shade's `-contrast` variable. A color is never a hex, `rgb()` or named
value, and never one computed from the palette, such as with `color-mix()`. When the design shows a
color that the palette does not have, use the nearest palette shade and report it.

Use the first of these that gives the design's color:

1. The component's own option, such as `variant="success"` on a badge. It needs no CSS.
2. The component's CSS variable, set to a palette variable, together with its hover, focus and
   active variables.
3. `color` or `background` on the sample's own elements and icons.

Gray shades invert in a dark theme, so one gray shade reads in both modes. The other families keep
the same shades in both, so a shade that reads on a light surface may not read on a dark one. In
that case pair two shades of one family with `light-dark()`, the darker one first. The rule is the
same in every theme and on all four platforms.

Wrong: a fixed color, and a color computed from the palette.

```css
.status-dot.available {
    background: #2e7d32;
}

.status-dot.overloaded {
    background: color-mix(in srgb, var(--ig-error-500) 70%, white);
}
```

Right: a `light-dark()` pair of one family for each dot, the darker shade first, so the dot reads
on a light and on a dark surface.

```css
.status-dot.available {
    background: light-dark(var(--ig-success-700), var(--ig-success-300));
}

.status-dot.overloaded {
    background: light-dark(var(--ig-error-700), var(--ig-error-300));
}
```

Right: the component's own option, with no CSS, and the `-contrast` variable for text on a
palette color.

```tsx
<IgrBadge variant="success">8</IgrBadge>
```

```css
.tag {
    background: var(--ig-primary-500);
    color: var(--ig-primary-500-contrast);
}
```

Right: the component's CSS variable set to a palette variable, from
`samples/inputs/combo/validation/src/index.css`. The success and warn combos are invalid
combos that take a palette color in place of the error color.

```css
.state-combo.success {
    --ig-input-group-error-secondary-color: var(--ig-success-500);
}

.state-combo.warn {
    --ig-input-group-error-secondary-color: var(--ig-warn-500);
}
```

### 6. A sample does not import or force a theme

A sample does not import or force a theme, because the docs picker sets it. The four platforms stay
in step through `--ig-size`, not through a theme.

Wrong: a second theme imported from the stylesheet, or the theme forced from code.

```css
@import "igniteui-webcomponents/themes/light/indigo.css";
```

```ts
configureTheme('indigo');
```

Right: the size set through `--ig-size`, and the theme left to the picker.

```css
igc-combo {
    --ig-size: var(--ig-size-medium);
}
```

## Platform: React

Style components through `::part()` and their CSS variables. An `Igr` component renders the matching
`igc-` element, such as `IgrCombo` rendering `igc-combo`, and its markup is in that element's shadow
DOM, so select the `igc-` element and reach its markup through its parts. A descendant selector does
not reach it. Look the variables up with `get_component_design_tokens`, and the parts in the
`cssParts` of the `igc-` element in `node_modules/igniteui-webcomponents/custom-elements.json` or in
its API reference, rather than guessing them, and set only layout through the parts.

Wrong: a descendant selector that cannot reach into the shadow DOM.

```css
igc-color-picker .color-picker {
    width: 100%;
}
```

Right: the component's part, from `samples/inputs/color-picker/overview/src/index.css`.

```css
igc-color-picker::part(color-picker) {
    width: 100%;
    grid-template-columns: auto;
}
```

The theme imports in `src/index.tsx`, such as
`import 'igniteui-webcomponents/themes/light/bootstrap.css';`, and in a grid sample
`import 'igniteui-react-grids/grids/themes/light/bootstrap.css';` alone or next to it, are not a
forced theme. The samples browser turns each of them into a `<link data-ig-theme>` that the docs
picker re-points, and the sample needs them to run on its own. Keep the theme imports the sample
has, in the shape [AGENTS.md](../../../AGENTS.md) describes. Do not import a theme anywhere else,
and do not call `configureTheme`.

The samples browser puts the `ig-typography` class on `<body>`, but a sample also runs on its own,
so put the class on the sample root when the sample uses a typography class.

`light-dark()` follows `color-scheme`, which the theme files do not set. `src/utils/sample-theme.ts`
sets it on `<html>` when the docs picker posts a mode, so a `light-dark()` pair follows that mode. A
sample opened on its own, outside a docs frame, has no `color-scheme` and shows the light shade,
which matches the light theme it imports.

## Theming MCP server

Use the Ignite UI theming MCP server from the `igniteui-theming` package. It serves Angular, Web
Components, React and Blazor. The repo configures it for VS Code in `.vscode/mcp.json` and for
Claude Code in `.mcp.json`, both starting it with `npx -y igniteui-theming igniteui-theming-mcp`.
If its tools are not available, ask the user to enable the server and reload the editor.

- Look up the CSS variables of a component with `get_component_design_tokens` instead of guessing
  their names.
- Look up a palette color with `get_color`, for example `{ color: "success", variant: "500" }`,
  instead of writing its name by hand. Call it without `opacity`: with it, the tool returns a
  computed color, such as `hsl(from var(--ig-success-500) h s l / 0.5)`, which rule 5 does not
  allow.
- Follow the color guidance the server serves. Read these resources with `read_resource`:
  `theming://guidance/colors/rules`, `theming://guidance/colors/usage`,
  `theming://guidance/colors/states` and `theming://guidance/colors/themes`.

Do not use the theme generation tools, such as `create_theme`, `create_palette` or
`create_component_theme`, for a sample. A sample does not carry a theme of its own (rule 6).

## Review checklist

Compare the sample under every theme before you finish, and when you review a sample's CSS.

1. Start the samples browser with `npm run dev` and open `http://localhost:4200`.
2. The sample takes a theme only from the frame that embeds it, the way the docs embed it. From the
   browser console, embed the sample in a frame the size of the docs sample, about 810px wide:

   ```js
   const frame = document.createElement('iframe');
   frame.src = '/inputs/combo/validation';
   frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 9999; width: 810px; height: 600px; border: 0; background: Canvas';
   document.body.append(frame);
   ```

3. Once the frame has loaded, switch the theme the way the docs picker does:

   ```js
   frame.contentWindow.postMessage({ type: 'igd-sample-theme', theme: 'fluent', mode: 'dark' }, '*');
   ```

   `theme` is `material`, `fluent`, `bootstrap` or `indigo`, and `mode` is `light` or `dark`.
4. Go through all eight combinations:

   | Theme | Light | Dark |
   | --- | --- | --- |
   | Material | [ ] | [ ] |
   | Fluent | [ ] | [ ] |
   | Bootstrap | [ ] | [ ] |
   | Indigo | [ ] | [ ] |

5. In each one, check that:
   - all text is readable, and no element keeps a light-theme color in dark or the other way
     round;
   - nothing is clipped or overflows the 810px frame;
   - a theme rule, if any, changes layout only and uses `@container sample` (rule 4);
   - in dark, each `light-dark()` pair shows its lighter shade.
6. Search the stylesheet for `color`, `background`, `border` and `@container`, and check each hit
   against rules 1 to 5. Every color value is a palette variable, or a `light-dark()` pair of two
   shades of one family. Replace a literal or computed color with the nearest palette shade, and
   report it. Do not remove a palette color just because it is a color: remove it only when the
   design does not show it or the theme already gives it.
