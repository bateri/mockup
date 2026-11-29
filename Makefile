# The mockup's commands. Run them from this directory.
#   make check              syntax, personal data, English, and every page of tools/moments.txt opens clean
#   make hooks              install the pre-push hook (the same scans over what is about to be pushed)
#   make moments OUT=<dir>  shoot every moment of tools/moments.txt into <dir>
.PHONY: check hooks moments

check:
	node tools/check.mjs

hooks:
	sh tools/hooks.sh

moments:
	sh tools/moments.sh "$(OUT)" $(PATTERN)
