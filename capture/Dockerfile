FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
ENV X264_COMMIT=b35605ace3ddf7c1a5d67a2eb553f034aef41d55

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    git \
    nasm \
    python3 \
    python3-pip \
    python3-venv \
    ffmpeg \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /capture
COPY requirements.txt .
RUN python3 -m pip install --no-cache-dir -r requirements.txt

COPY . .

RUN bash scripts/build_x264.sh

ENTRYPOINT ["python3", "scripts/run_capture.py"]
