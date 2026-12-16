.PHONY: build test demo analisar serve grafico assets check clean
build:
	./bin/ara789 --version
test:
	node --test tests/*.test.ts
demo:
	./bin/ara789 demo
analisar:
	./bin/ara789 analisar exemplo/compat.json || test $$? -eq 2
serve:
	./bin/ara789 serve
grafico:
	./bin/ara789 grafico > assets/grafico.svg
assets:
	python3 tools/make_assets.py
check: test
	./bin/ara789 grafico > /tmp/grafico-789.svg
	diff assets/grafico.svg /tmp/grafico-789.svg
	./bin/ara789 demo > /dev/null
clean:
	rm -rf node_modules dist
