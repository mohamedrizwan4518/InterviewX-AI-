FROM python:3.12-slim

WORKDIR /sandbox

RUN apt-get update && apt-get install -y --no-install-recommends \
    g++ \
    nodejs \
    default-jdk-headless \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir fastapi uvicorn pydantic

COPY runner.py .

EXPOSE 8090

CMD ["sh", "-c", "uvicorn runner:app --host 0.0.0.0 --port ${PORT:-8090}"]
