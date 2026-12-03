# Internship Tracker Dashboard

Our project is a web application that helps students organize and track their internship applications in one place. Students can manage application details, track statuses, monitor deadlines and key dates, and follow their progress throughout the internship search.

## Features

* **Accounts:** email and password sign-in through Supabase Auth
* **Overview:** a summary of your applications and what to do next
* **Applications:** add, view, and edit applications, update their status, and attach key dates and links
* **Progress:** see how your applications move through each stage and how long they spend there
* **Reminders and settings:** reminder rules and profile preferences
* **AI Advisor:** search suggestions (LinkedIn, Indeed, Handshake) and tips on follow-ups, resumes, and interviews based on your tracked applications

## Tech Stack

* **Frontend:** React + JavaScript (Vite, React Router)
* **Backend:** Supabase (Auth, plus a PostgreSQL database the frontend talks to directly through `@supabase/supabase-js`; there is no separate server)
* **Database:** PostgreSQL on Supabase, with schema changes in `supabase/migrations`
* **Version Control:** GitHub for collaboration and feature development
* **Deployment:** Vercel (frontend) + Supabase (auth and database)

## Running Locally

1. Install dependencies:

   ```bash
   cd frontend
   npm install
   ```

2. Copy `frontend/.env.example` to `frontend/.env.local` and fill in the values from the Supabase dashboard (Project Settings → API Keys):

   ```
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

3. Apply the SQL files in `supabase/migrations` to your Supabase project.

4. Start the dev server:

   ```bash
   npm run dev
   ```

Other scripts: `npm run build`, `npm run preview`, and `npm run lint`.
