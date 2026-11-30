# Course Writer Guide

This directory is **one course** in the University of Self Study catalog. These rules apply to everyone writing it, people and agents alike.

> This file is copied from `templates/AGENTS.md` at the repo root. Edit the template there and run `make sync-agents` instead of editing this copy.

## Scope

- Only change files inside this course directory.
- Don't edit `../themes/` from here. If the theme needs a fix, change `themes/learn-compat/` in a separate change that applies to every course.
- Don't touch other courses.

## Layout

```
<course-slug>/
├── AGENTS.md       # this guide (generated, do not edit here)
├── SYLLABUS.md     # source of truth for the course plan
├── textbooks/      # reference PDFs, one folder per book
├── labs/           # provided code and data for the hands-on blocks, one folder per unit
├── notes/          # the learner's prose: predictions, results, answers
├── work/           # the learner's artifacts that grow across units (data, queries, models…)
└── course/         # Hugo site (hugo-theme-learn): one self-contained page per unit
```

`labs/` holds only what the course provides. Everything the learner writes goes in `notes/` or `work/`.

## SYLLABUS.md — the source of truth

Write the syllabus first. The course site and `labs/` follow from it, and when they disagree the syllabus wins: update it first, then the rest.

A syllabus should have:

1. A header table: format and time budget, prerequisites, primary texts (each with a short citation tag, e.g., `**[ABBR]**`), and the page convention.
2. Course description and **measurable learning outcomes** (start each with a verb: Explain, Write, Design…).
3. Toolchain: the tool, what it's for, and which units use it.
4. Schedule at a glance: unit, theme, readings, what the learner builds.
5. One section per unit with **Objectives**, **Reading** (chapter, title, page range, what to focus on), **Lecture topics**, **Hands-on** (each with the file it runs and its ✅ expected result), **Exercises** (each with its ✅ reference answer), and **Self-check** questions.
6. Assessment: component, weight, and what "done" means.
7. Optional: "Beyond the textbooks" for gaps and newer material.

Mark material that isn't from the assigned texts as *outside text*.

## textbooks/

- One folder per book with a short kebab-case name, e.g., `textbooks/<book-slug>/`.
- Each folder holds the PDF and a `TOC.md` containing:
  - title, edition, publisher, ISBN or year, authors, file link, PDF page count, and topics;
  - the **page offset** (`PDF page = book page + N`) for the main body;
  - the chapter and section outline in the form `Section — p. X`, with `· PDF Y` on chapter headings.
- Always cite readings by **printed book page**, not PDF page.
- Don't rename a PDF once other files link to it.

## labs/

- One folder per unit: `labs/day1/`, `labs/day2/`, … (or `labs/<unit-slug>/`). Put shared setup such as `labs/requirements.txt` at the top.
- Only provided material goes here: scripts, SQL, sample data, and starter files that hands-on blocks run. No assignment documents; the tasks live on the unit page.
- Every file must run as written from the course root, and its output must match what the unit page shows. Run it before you publish the page.
- Start each file with a comment saying what it demonstrates, the source it follows (e.g., *[GD pp.13–14]*), and the command to run it.
- A file may be deliberately wrong (e.g., a query with a bug) when a block asks the learner to find the problem. Say so in the file's header comment.

## course/ — the Hugo site

The course materials use [hugo-theme-learn](https://github.com/matcornic/hugo-theme-learn), loaded from the repo root through `themesDir = '../../themes'` together with the `learn-compat` override layer. Keep `theme = ['learn-compat', 'hugo-theme-learn']` in `hugo.toml`, in that order.

### Structure

- `content/_index.md` is the course home page: overview, schedule table, outcomes, how each unit works, assessment.
- Each unit is a section: `content/<unit-slug>/_index.md`. Put any sub-pages for that unit next to it.
- Order pages with `weight` and number them in the menu with `pre`:

  ```toml
  +++
  title = '<Unit Title>'
  weight = <N>
  pre = '<b><N>. </b>'
  +++
  ```

- A unit page follows the syllabus order: Objectives → Reading → How to use this page → Lecture notes (one heading per lecture topic, with hands-on blocks and exercises in between) → Self-check.

### Self-contained pages

- A unit page is enough on its own. Explain every idea, show the data and examples it needs, and cite the pages it draws from. The readings are for going deeper, not for filling gaps.
- Mix two kinds of blocks into the lecture notes, right after the idea they practice:

  | Block | Heading | Contents |
  |---|---|---|
  | **Hands-on** | `### 🧪 Hands-on N — <title>` | What the provided file does, what to predict, the command (from the course root), the expected output, and an explanation of the result |
  | **Exercise** | `### ✍️ Exercise N.M — <title>` | A task the learner does alone (write a query, predict a measurement, explain a result, sketch a model), then the answer in an `expand` block |

- Ask for a written prediction before every run. Every exercise needs an answer the learner can check against: an exact result, a reference query, or a worked example.
- When the course's own test runs differ from the book (machine-specific timings, newer tool output), show your output and say so.

### Theme shortcodes worth using

| Shortcode | Use for |
|---|---|
| `{{% notice note\|info\|tip\|warning %}}…{{% /notice %}}` | Self-checks (`info`), key takeaways (`tip`), pitfalls (`warning`) |
| `{{% expand "Answer" %}}…{{% /expand %}}` | Hidden answers to exercises and self-check questions; optional setup steps |
| `{{< tabs >}}{{% tab name="<Language>" %}}…{{% /tab %}}{{< /tabs >}}` | The same idea shown in several languages |
| `{{< mermaid >}}…{{< /mermaid >}}` | Diagrams |
| `{{% children %}}` | Listing a section's sub-pages |

### Linking

- The site only serves `course/`. Refer to files in `labs/` by their path from the course root (e.g., `labs/day1/friends.sql`), since the learner runs them locally. Link to textbooks and the syllabus with **full GitHub URLs** (`https://github.com/k2sebeom/university-of-self-study/blob/main/<course-slug>/...`), not relative `../` paths.
- Link between course pages with relative links or `{{< relref "<unit-slug>" >}}`.
- Never copy textbook PDFs into `course/static/`. They must not be published with the site.

### Build and preview

```bash
cd course
hugo server            # live preview at http://localhost:1313
hugo --gc -d /tmp/out  # check the build: there should be no ERROR lines
```

Run the build check after every change to `course/`. Don't commit `public/` or `resources/_gen/`.

## Writing style

- Write plainly and directly, in short sentences. Define a term the first time it appears and **bold** it.
- Lecture notes explain ideas in your own words. Quote the textbook only briefly, and always cite the page.
- Prefer concrete examples from the course's running domain over abstract ones.
- Use tables for comparisons, and fenced code blocks tagged with their language for code.
- Use inclusive terms: primary/replica, allowlist/denylist.
