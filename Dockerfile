# Truthy API Dockerfile
# A fact-checking API for social media content

FROM python:3.10-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    FLASK_APP=truthy.main:app \
    FLASK_ENV=production \
    PORT=5000

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    python3-dev \
    && rm -rf /var/lib/apt/lists/*

RUN useradd -m -u 1000 truthy
WORKDIR /app

COPY --chown=truthy truthy/requirements.txt requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

COPY --chown=truthy truthy/ /app/truthy/

USER truthy

# Expose the port the app runs on
EXPOSE 5000

# Start the Flask application
CMD ["python", "-m", "flask", "run", "--host=0.0.0.0"]
