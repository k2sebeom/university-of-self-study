# Usage: make new-course SLUG=my-course TITLE="CS101 — My Course"
SLUG  ?=
TITLE ?= $(SLUG)

COURSES := $(patsubst %/SYLLABUS.md,%,$(wildcard */SYLLABUS.md))

.PHONY: help new-course sync-agents

help:
	@echo 'make new-course SLUG=<course-slug> TITLE="<Course Title>"   scaffold a new course'
	@echo 'make sync-agents                                          copy templates/AGENTS.md into every course'

new-course:
	@test -n "$(SLUG)" || { echo 'error: SLUG is required, e.g. make new-course SLUG=my-course TITLE="CS101 — My Course"' >&2; exit 1; }
	@test ! -e "$(SLUG)" || { echo "error: $(SLUG) already exists" >&2; exit 1; }
	@mkdir -p $(SLUG)/textbooks $(SLUG)/labs $(SLUG)/course/content
	@touch $(SLUG)/textbooks/.gitkeep $(SLUG)/labs/.gitkeep
	@cp templates/AGENTS.md $(SLUG)/AGENTS.md
	@printf '# %s\n\n## Course description\n\n## Learning outcomes\n\n## Schedule\n' "$(TITLE)" > $(SLUG)/SYLLABUS.md
	@printf '%s\n' \
		"baseURL = 'https://example.org/'" \
		"locale = 'en-us'" \
		"title = '$(TITLE)'" \
		"" \
		"# Shared themes at the repo root: hugo-theme-learn (submodule) + learn-compat (modern-Hugo fixes)" \
		"theme = ['learn-compat', 'hugo-theme-learn']" \
		"themesDir = '../../themes'" \
		"" \
		"[outputs]" \
		"  home = ['HTML', 'RSS', 'JSON']   # JSON powers the theme's search" \
		"" \
		"[markup.goldmark.renderer]" \
		"  unsafe = true" > $(SLUG)/course/hugo.toml
	@printf "+++\ntitle = '%s'\n+++\n\n# %s\n" "$(TITLE)" "$(TITLE)" > $(SLUG)/course/content/_index.md
	@echo "Created $(SLUG)/. Preview with: cd $(SLUG)/course && hugo server"

sync-agents:
	@for c in $(COURSES); do cp templates/AGENTS.md $$c/AGENTS.md && echo "synced $$c/AGENTS.md"; done
