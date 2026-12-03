# Usage: make new-course SLUG=my-course TITLE="My Course" PREFIX=myc
SLUG   ?=
TITLE  ?= $(SLUG)
PREFIX ?=
PORT   ?= 8000

.PHONY: help new-course serve

help:
	@echo 'make new-course SLUG=<course-slug> TITLE="<Course Title>" PREFIX=<storage-prefix>   scaffold a new course from templates/'
	@echo 'make serve [PORT=8000]                                                              preview the catalog locally (no cache)'

new-course:
	@test -n "$(SLUG)" || { echo 'error: SLUG is required, e.g. make new-course SLUG=my-course TITLE="My Course" PREFIX=myc' >&2; exit 1; }
	@test -n "$(PREFIX)" || { echo 'error: PREFIX (localStorage key prefix, unique per course) is required' >&2; exit 1; }
	@test ! -e "$(SLUG)" || { echo "error: $(SLUG) already exists" >&2; exit 1; }
	@! grep -rqs 'data-course="$(PREFIX)"' */course/index.html || { echo "error: PREFIX $(PREFIX) is already used by another course" >&2; exit 1; }
	@mkdir -p $(SLUG)/textbooks
	@cp -R templates/course $(SLUG)/course
	@cp templates/AGENTS.md templates/SYLLABUS.md $(SLUG)/
	@grep -rl '__COURSE_' $(SLUG) | while read f; do \
		sed -i.bak -e 's|__COURSE_TITLE__|$(TITLE)|g' -e 's|__COURSE_PREFIX__|$(PREFIX)|g' "$$f" && rm "$$f.bak"; done
	@echo "Created $(SLUG)/. Next: add reference materials to $(SLUG)/textbooks/, write $(SLUG)/SYLLABUS.md,"
	@echo "and register the course in COURSES in index.html (status: 'draft'). See AGENTS.md."

serve:
	@python3 scripts/serve.py $(PORT)
