.PHONY: build-x264 capture clean

build-x264:
	bash scripts/build_x264.sh

capture: build-x264
	python3 -m pip install -q -r requirements.txt
	python3 scripts/run_capture.py

docker-capture:
	docker build -t compressor-visualize-capture .
	docker run --rm -v "$(PWD)/output:/capture/output" compressor-visualize-capture

clean:
	rm -rf .cache/x264-build output/run
