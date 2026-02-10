# Cansolve Data Agent - Production-grade, China-optimized Backend
# Strict Versioning: Lock to Debian 12 Bookworm to prevent apt dependency conflicts
FROM python:3.10-slim-bookworm

# APT Sources: Explicit Tsinghua mirror for Bookworm ONLY (no testing/sid)
RUN rm -f /etc/apt/sources.list.d/debian.sources 2>/dev/null; \
    echo "deb https://mirrors.tuna.tsinghua.edu.cn/debian/ bookworm main" > /etc/apt/sources.list && \
    echo "deb https://mirrors.tuna.tsinghua.edu.cn/debian/ bookworm-updates main" >> /etc/apt/sources.list && \
    echo "deb https://mirrors.tuna.tsinghua.edu.cn/debian-security bookworm-security main" >> /etc/apt/sources.list

# System dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    gcc \
    curl \
    fonts-noto-cjk \
    && rm -rf /var/lib/apt/lists/*

# Pip: Tsinghua mirror for Data Science Pack
RUN pip config set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
