# Usage: make new-course SLUG=my-course TITLE="My Course" PREFIX=myc
SLUG   ?=
TITLE  ?= $(SLUG)
PREFIX ?=
PORT   ?= 8000

.PHONY: help new-course sync-engine serve

help:
	@echo 'make new-course SLUG=<course-slug> TITLE="<Course Title>" PREFIX=<storage-prefix>   scaffold a new course from templates/'
	@echo 'make sync-engine SLUG=<course-slug>                                                 copy the shared engine (templates/course/assets/course.{js,css}) into a course'
	@echo 'make serve [PORT=8000]                                                              preview the catalog locally (no cache); components: /templates/components.html'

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

sync-engine:
	@test -n "$(SLUG)" -a -d "$(SLUG)/course/assets" || { echo 'error: SLUG must name a course with course/assets/, e.g. make sync-engine SLUG=my-course' >&2; exit 1; }
	@cp templates/course/assets/course.js templates/course/assets/course.css $(SLUG)/course/assets/
	@echo "Copied the shared engine into $(SLUG)/course/assets/. Open every module of $(SLUG) to check nothing broke."

serve:
	@python3 scripts/serve.py $(PORT)
