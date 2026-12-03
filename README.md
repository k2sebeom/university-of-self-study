# University of Self-Study

A catalog of courses I design and take on my own. Each course is a set of interactive, browser-only modules (lessons, hands-on demos, instant-feedback checks, and a final quiz graded per learning objective). No build step: everything is plain HTML, CSS and JavaScript, and works from `file://` too.

**Live site:** https://k2sebeom.github.io/university-of-self-study/

## Courses

| Course | Topics | Status |
|---|---|---|
| [Advanced Ontology in Practice](advanced-ontology-in-practice/course/index.html) | LPG & Cypher, RDF & SPARQL, RDFS inference, OWL, SHACL | 5 / 5 modules |

## How a course is made

1. Collect reference materials in `<course>/textbooks/` (git-ignored, never published).
2. Derive `<course>/SYLLABUS.md` from them: modules, learning objectives, keywords.
3. Build one interactive module per syllabus module under `<course>/course/`, from the shared design system (`templates/course/assets/course.{js,css}`; see `templates/components.html` via `make serve`). Each course stands alone: a learner who finishes it meets every learning objective without reading the source material.

The full authoring guide is [`AGENTS.md`](AGENTS.md); each course adds its own rules in `<course>/AGENTS.md`.

## Layout

```
index.html          course catalog (the GitHub Pages home page)
AGENTS.md           authoring guide shared by all courses
templates/          scaffold for a new course (shared engine: templates/course/assets/)
                    components.html: catalogue of the shared design system (blocks, widgets, question types)
scripts/serve.py    local preview server
<course-slug>/
├── AGENTS.md       course-specific rules
├── SYLLABUS.md     modules, learning objectives, keywords
├── textbooks/      reference materials (git-ignored)
└── course/         the interactive course: index.html, assets/, module-N/
```

## Usage

```bash
make serve                                                     # preview at http://127.0.0.1:8000/
make new-course SLUG=my-course TITLE="My Course" PREFIX=myc   # scaffold a new course from templates/
make sync-engine SLUG=my-course                               # copy the shared engine into a course
```

## Publishing

GitHub Pages serves the repository root as is: **Settings → Pages → Deploy from a branch → `main` / `(root)`**. `.nojekyll` turns off Jekyll processing. Use relative links only, since the site lives under `/university-of-self-study/`.
