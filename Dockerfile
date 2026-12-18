FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir Pillow
COPY . /app
EXPOSE 8000 8080
CMD ["python3", "server.py"]
