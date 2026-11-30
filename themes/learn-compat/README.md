# learn-compat

A thin override layer for [`hugo-theme-learn`](https://github.com/matcornic/hugo-theme-learn),
which is archived and no longer works on modern Hugo (≥ 0.124) as-is.

Courses use it as a theme component, so the submodule stays untouched:

```toml
theme = ['learn-compat', 'hugo-theme-learn']
themesDir = '../../themes'
```

## What it changes

| File | Fix |
|---|---|
| `layouts/partials/search.html`, `menu.html`, `logo.html` | `.Site.IsMultiLingual` → `hugo.IsMultilingual` (removed from Hugo) |
| `layouts/partials/menu.html`, `logo.html` | Home link uses `relLangURL`, so sites work under a sub-path (e.g., GitHub Pages) |
| `layouts/partials/header.html`, `layouts/404.html` | `.Site.Data` → `hugo.Data` (deprecated) |

