# The mockup's commands. Run them from this directory.
#   make check              syntax, personal data, English, and every page of tools/moments.txt opens clean
#   make hooks              install the pre-push hook (the same scans over what is about to be pushed)
#   make moments OUT=<dir>  shoot every moment of tools/moments.txt into <dir>
#   make serve              serve this folder (a pen's page loads modules, so it is not opened from disk)
#   make compare PEN=<pen> SHOTS=<dir>  each picture of the pen beside the moment that draws it, in
#                           target/compare/<pen>.html (add PNG=1 to also shoot the pairs); not committed
#                           (TAG=v2: its own folder and file names; PALETTE=pen: the moments in the colours of
#                           the pictures; SOURCE="<pen> <commit>, <date>" and KEPT="<what is left>" head the page)
.PHONY: check hooks moments serve compare

check:
	node tools/check.mjs

hooks:
	sh tools/hooks.sh

moments:
	sh tools/moments.sh "$(OUT)" $(PATTERN)

serve:
	@echo "serving $(CURDIR): http://127.0.0.1:8080/index.html (a pen: /stage.html?pen=linearpen&moment=issue)"
	@PORT=8080 node tools/serve.mjs

compare:
	@test -n "$(PEN)" -a -n "$(SHOTS)" || { echo "usage: make compare PEN=<pen> SHOTS=<the pen's pictures folder>"; exit 2; }
	node tools/compare.mjs "$(PEN)" "$(SHOTS)" $(if $(PNG),--png --no-serve,)
