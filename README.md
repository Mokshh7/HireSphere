# HireSphere

HireSphere is a full stack job board that connects candidates with employers. Candidates can discover and save jobs, manage their profiles and resumes, and track applications. Recruiters can manage their company, publish jobs, and review applications. Administrators can manage companies and job listings.

## Features

- Public job browsing and job detail pages
- Account registration and sign in with role based access for candidates, recruiters, and administrators
- Candidate profiles, saved jobs, resume upload, and application tracking
- Recruiter company and job management, plus application review and status updates
- Admin dashboards for company and job management
- JWT based API authentication and MongoDB persistence

## Tech stack

- **Frontend:** React, Vite, React Router, Redux Toolkit, Axios
- **Backend:** Node.js, Express, Mongoose, MongoDB, JWT
- **Resume uploads:** Multer; PDF files up to 5 MB

## Requirements

- Node.js and npm
- A MongoDB database (local or hosted)

## Setup

Open two terminals from the project root.

### 1. Configure and start the backend

Create `Backend/.env` with your database connection string and a strong JWT secret:

```env
MONGO_URI=mongodb://127.0.0.1:27017/hiresphere
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=1d
PORT=5600
```

Install dependencies and start the API:

```bash
cd Backend
npm install
node server.js
```

The API connects to MongoDB before listening. Its default address is `http://localhost:5600`; `GET /` is a health check.

### 2. Configure and start the frontend

The client uses `http://localhost:5600/api` by default. To use a different API URL, create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5600/api
```

Then install dependencies and run Vite:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite in your browser.

## API routes

The backend mounts these route groups under `/api`:

| Prefix          | Purpose                                               |
| --------------- | ----------------------------------------------------- |
| `/auth`         | Registration, login, and session profile              |
| `/companies`    | Recruiter company registration and company management |
| `/jobs`         | Browse and manage job listings                        |
| `/candidates`   | Candidate profile and resume management               |
| `/applications` | Apply for jobs and manage application workflows       |

## Useful frontend commands

Run these from `frontend/`:

```bash
npm run dev      # Start the development server
npm run build    # Create a production build in dist/
npm run preview  # Preview the production build locally
npm run lint     # Run ESLint
```

## Project layout

```text
Backend/
  config/        Database connection
  controllers/   API request handlers
  middleware/    Authentication and file upload middleware
  models/        Mongoose models
  routes/        Express route definitions
  uploads/       Uploaded resumes
  server.js      API entry point
frontend/
  src/
    components/  Shared interface components
    features/    Redux state slices
    pages/       Public and role specific pages
    services/    API client
```

## Notes

- Keep `Backend/.env` out of version control and use a unique secret for deployments.
- Resume uploads are stored by the backend in `Backend/uploads/resumes/`.
- The frontend expects the API URL to include the `/api` suffix.

## Live Demo

Frontend: https://hiresphere-chi.vercel.app
Backend: https://hiresphere-api-ywy1.onrender.com
