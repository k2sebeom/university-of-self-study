# University of Self Study

A catalog of courses I design and take on my own. Each top-level directory is one course.

## Courses

| Course | Topics | Status |
|---|---|---|
| [CS321 — Advanced Ontology in Practice](advanced-ontology-in-practice/) | RDF, SPARQL, RDFS/OWL, labeled property graphs, Cypher | In progress |

## Course layout

```
<course-slug>/
├── AGENTS.md       # Course writer guide (copied from templates/AGENTS.md)
├── SYLLABUS.md     # Course overview, schedule, readings, assessment
├── textbooks/      # Reference PDFs (+ a TOC.md per book with page mappings)
├── labs/           # Provided code and data for the hands-on blocks, one folder per unit
├── notes/          # My predictions, results and answers
├── work/           # My artifacts that grow across units
└── course/         # Hugo site: one self-contained lecture page per unit
```

All courses share the themes in [`themes/`](themes/):

- [`hugo-theme-learn`](https://github.com/matcornic/hugo-theme-learn) — git submodule
- [`learn-compat`](themes/learn-compat/) — small override layer that makes the archived Learn theme build on current Hugo

## Getting started

```bash
git clone --recurse-submodules https://github.com/k2sebeom/university-of-self-study.git
# already cloned?
git submodule update --init
```

Preview a course (requires [Hugo extended](https://gohugo.io/installation/)):

```bash
cd <course-slug>/course
hugo server
```

Start a new course:

```bash
make new-course SLUG=my-new-course TITLE="CS101 — My New Course"
```

The course writer guide lives in [`templates/AGENTS.md`](templates/AGENTS.md). Edit it there, then copy it into every course:

```bash
make sync-agents
```
