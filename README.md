# TalentFlow Admin

Standalone React + TypeScript admin panel for the HR Assistant / TalentFlow backend.

## Local Setup

```powershell
npm install
npm run dev
```

Open:

```text
http://localhost:5174
```

By default the Vite dev server proxies `/api/*` to:

```text
http://127.0.0.1:8000
```

To point the local dev panel at a backend running on another device without browser CORS problems, create `.env.local`:

```env
VITE_PROXY_TARGET=http://YOUR_BACKEND_IP:8000
VITE_STUDENT_TEST_BASE_URL=http://localhost:5173/test
```

Keep `VITE_API_URL` empty for local development unless the backend explicitly allows the admin origin in CORS. For production builds, set `VITE_API_URL` to the public backend URL.

## Backend Contract

This app is built around the FastAPI backend at:

```text
https://github.com/asaprockky/hrassistant
```

Important endpoints used:

- `POST /auth/login`
- `GET /admin/dashboard/summary`
- `GET /admin/dashboard/students`
- `GET /admin/users`
- `GET /admin/users/search`
- `POST /admin/users`
- `POST /admin/users/bulk`
- `GET /admin/companies`
- `GET /admin/vacancies`
- `POST /admin/vacancies`
- `PATCH /admin/vacancies/{vacancy_id}`
- `GET /admin/candidates`
- `PATCH /admin/candidates/{candidate_id}/status`
- `GET /admin/questions`
- `POST /admin/questions`
- `GET /admin/questions/{question_id}`
- `PATCH /admin/questions/{question_id}/difficulty`
- `GET /admin/questions/{question_id}/history`
- `GET /admin/practices`
- `POST /admin/practices`
- `PATCH /admin/practices/{practice_id}`
- `GET /admin/practices/{practice_id}/assignments`
- `PATCH /admin/practices/{practice_id}/assignments`
- `POST /admin/practices/{practice_id}/invitations`
- `GET /admin/test-sessions`
- `GET /admin/test-sessions/{session_id}/answers`

## Production Build

```powershell
npm run build
```

The production output is written to `dist/`.
