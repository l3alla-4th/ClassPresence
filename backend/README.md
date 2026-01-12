# Facial Recognition API (Placeholder)

The production service should host the biometric workflow (training, inference, storage). For now we expose:

- `GET /health`
- `POST /register_face`
- `POST /verify_face`

Configure `PYTHON_BACKEND_PORT` in `.env`, then run:

```bash
npm run dev:backend
```

Replace the `Recognizer` class with your preferred stack (`mediapipe`, `face_recognition`, Azure Cognitive Services, etc.) and wire persistence to Supabase Storage.
