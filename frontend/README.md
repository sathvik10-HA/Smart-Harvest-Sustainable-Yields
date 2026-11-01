# Smart Harvest

Smart Harvest now uses a JavaScript frontend instead of Flutter.

## Project layout

- `frontend/` - browser-based HTML, CSS, and JavaScript frontend
- `backend/` - existing FastAPI backend
- `firestore.rules` and `storage.rules` - Firebase rules

## Run the backend

From the `backend` folder:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Run the frontend

From the `frontend` folder:

```bash
python -m http.server 5173
```

Then open:

```text
http://localhost:5173
```

The frontend settings screen lets you configure the backend URL and Firebase ID token.
