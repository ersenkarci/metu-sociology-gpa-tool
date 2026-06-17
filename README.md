# METU Sociology GPA Tool

A mobile-friendly Flask web application converted from the original desktop GPA calculator.

## Features

- Eight predefined semesters and course lists
- Letter grades from AA to FF, plus W
- Add and remove courses
- Automatic GPA, counted-credit, and total-point calculation
- Local browser saving, so entered grades remain on the same device
- Responsive iPhone/Android interface
- Installable PWA support for “Add to Home Screen”
- Pistachio-green visual theme
- Mobile safe-area support

## Run locally on Windows

1. Install Python 3.11 or newer.
2. Double-click `run_local.bat`.
3. Your browser should open `http://127.0.0.1:5000`.

You can also run:

```bash
python -m pip install -r requirements.txt
python app.py
```

## Run locally on macOS/Linux

```bash
chmod +x run_local.sh
./run_local.sh
```

## Deploy

The project includes `render.yaml`, `Procfile`, and `requirements.txt`.

A typical deployment flow is:

1. Upload this project to a GitHub repository.
2. Create a new web service on a Python-compatible hosting provider.
3. Use:
   - Build command: `pip install -r requirements.txt`
   - Start command: `gunicorn app:app`
4. Open the generated HTTPS link on the iPhone.
5. In Safari, choose **Share → Add to Home Screen**.

PWA installation and offline caching require HTTPS when the app is hosted online.

## Important files

- `app.py`: Flask server and GPA calculation API
- `templates/index.html`: page structure
- `static/css/style.css`: responsive interface
- `static/js/app.js`: user interactions, local saving, and API requests
- `static/manifest.webmanifest`: installable app metadata
- `static/service-worker.js`: offline asset cache
