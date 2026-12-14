# Ancient Opportunity

Ancient Opportunity is an archaeology-focused opportunity board for jobs, field schools, conferences, professional creators, and field resources.

The project is preparing for its public **Open Beta** launch.

## What the site offers

### Archaeology jobs

- Search by job title, employer, location, description, or source.
- Filter by posting date, archaeology specialty, and employment type.
- Browse results in pages of 25 listings.
- Open complete job details without leaving the listing page.
- Copy and share permanent job links. Opening a link directly returns a server-rendered job page.
- Follow separate company-website and application links when provided.
- Display automatically matched company logos with a fallback icon.
- Give recent direct employer posts a ranking advantage.

Direct employer posts receive a 14-day ranking advantage during their first 30 days. After 30 days, they return to normal posted-date ordering.

### Field schools

- Browse active archaeology field-school programs.
- Review dates, costs, methods, locations, and program details.
- Submit a field school for review.

### Conferences

- Browse a curated collection of upcoming archaeology and anthropology conferences.
- Follow links to official conference websites.

### Social media creators

- Browse moderator-approved archaeology creators and their platforms.
- Recommend an archaeology creator for review.

### Field equipment stores

The field-equipment directory is present as a coming-soon section and will eventually collect trusted archaeology tool makers and suppliers.

### Interface

- Responsive layouts for desktop and mobile devices.
- Light and dark themes.
- Keyboard-accessible cards, dialogs, forms, and pagination controls.
- Clear loading, error, empty, validation, and submission states.

## Technology

- [React](https://react.dev/) 19
- [Vite](https://vite.dev/)
- [Supabase](https://supabase.com/) for PostgreSQL data, row-level security, RPC functions, and the submission-notification Edge Function
- [Resend](https://resend.com/) for administrator submission emails
- [Lucide React](https://lucide.dev/) for interface icons
- [Vercel](https://vercel.com/) for the production frontend

## Application flow

```text
Browser
  ├── loads ranked jobs from Supabase on the homepage
  ├── opens server-rendered sections and individual jobs through Vercel
  └── submits public forms through restricted Supabase RPC functions
                              │
                              ▼
                    PostgreSQL submission RPC
                      ├── validates the input
                      ├── creates the public listing
                      ├── stores contact details privately
                      └── creates a notification event
                                      │
                                      ▼
                           Supabase Edge Function
                                      │
                                      ▼
                           Resend administrator email
```

Vercel hosts the compiled frontend and three Node functions for job pages, directory sections and the sitemap. Supabase continues to host the database, RPC functions, private contact records, and notification function.

## Local development

### Requirements

- Node.js and npm
- Access to the Ancient Opportunity Supabase project

### Installation

```bash
git clone <repository-url>
cd AncientOppertunity
npm install
```

Create a local `.env` file:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Start the Vite development server:

```bash
npm run dev
```

Vite exposes variables prefixed with `VITE_` to browser code. Only use the Supabase publishable key in the frontend—never place a service-role key or another private secret in a `VITE_` variable. See the [Vite environment-variable documentation](https://vite.dev/guide/env-and-mode).

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm run build` | Build the static client in `dist/` and the React server renderer in `dist-server/` |
| `npm run preview` | Preview the latest build and dynamic endpoints locally |
| `npm test` | Build both targets and test the handlers with local fixtures |

Before deploying, verify the production build:

```bash
npm run build
```

## Project structure

```text
.
├── public/
│   └── Images/
│       ├── Company_Logos/       # Job-listing company logos
│       └── Social_Media/        # Creator images
├── src/
│   ├── assets/                   # Bundled interface imagery
│   ├── components/               # Feature tabs, forms, cards, and dialogs
│   ├── data/                     # Normalizers and local curated datasets
│   ├── App.jsx                   # Main application state and navigation
│   ├── styles.css                # Shared responsive and theme styling
│   └── supabaseClient.js         # Browser Supabase client
└── supabase/
    ├── functions/                # Supabase Edge Functions
    ├── migrations/               # Database migrations
    └── schemas/                  # Versioned database definitions
```

## Company logos

Store square PNG logos in:

```text
public/Images/Company_Logos
```

The frontend derives the image filename from the Supabase `company` value. It:

1. Converts the company name to lowercase.
2. Converts `&` to `and`.
3. Removes apostrophes and accents.
4. Replaces spaces and remaining punctuation with hyphens.
5. Adds the `.png` extension.

Examples:

| Supabase company value | Logo filename |
| --- | --- |
| `WSP` | `wsp.png` |
| `Weller & Associates, Inc.` | `weller-and-associates-inc.png` |
| `R. Christopher Goodwin & Associates, Inc.` | `r-christopher-goodwin-and-associates-inc.png` |
| `UW-Milwaukee Cultural Resource Management` | `uw-milwaukee-cultural-resource-management.png` |

Use 512×512 PNG images when possible. Transparent logos are displayed on a white base in both light and dark themes. If no matching file exists, the interface displays a building icon instead.

Vite checks the available filenames at startup and build time. Missing logos use the building icon without a network request. After adding or renaming a logo, restart the development server locally and rebuild for deployment. File paths and filenames are case-sensitive.

## Content and database maintenance

### Section URLs

Jobs remains the homepage at `/`. The temporary redirect from `/jobs` lets that address become a standalone board later. Individual `/jobs/{id}-{slug}` pages keep their existing URLs.

The header and footer link to `/field-schools`, `/conferences`, `/creators` and `/field-equipment`. Direct requests run through `api/sections/[section].js` on Vercel and the same renderer in Vite development and preview. React uses the rendered listings when it attaches the interactive forms and dialogs. The server reads active field schools and approved creators with the publishable key. Conference information comes from the local calendar.

Keep `src/data/sections.js` and the rewrites in `vercel.json` in sync. Field Equipment has `indexable: false` while the directory is empty. Set it to `true` when the directory launches to enable indexing and add it to the sitemap.

### Job pages and search visibility

The board links to `/jobs/{id}-{headline-and-location}`. A normal click updates browser history and opens a dialog. Opening a link directly, refreshing or opening a new tab renders the same job details on a standalone page. Keep the database ID when updating a listing and never reuse an old ID for a different job. Old slugs redirect after the server verifies public visibility.

Both Vite development and preview support `/jobs/241` and `/sitemap.xml`. On Vercel, `vercel.json` routes those requests to `api/jobs/[slug].js` and `api/sitemap.js`. Use the repository's full `npm run build` command. The second build reads the client manifest to embed hashed asset paths in the renderer. Deploy the project including its functions. Uploading the static directory alone cannot serve the dynamic routes.

The server reads the Supabase REST API with the same URL and publishable key as the board, without user cookies or service credentials. Requests check for approved listings under RLS and use `no-store`. Approval, removal and edits are reflected on the next request. Existing browser tabs and external search or sharing caches may retain earlier content until refreshed.

- Pending, withdrawn, deleted and unknown IDs return the same 404 page. A failed database request returns 503. Never redirect missing jobs to the homepage.
- The dynamic sitemap includes the homepage, indexable sections and approved active listings with a headline, employer and description. Leave `public/sitemap.xml` absent so a static asset cannot override the function.
- JobPosting markup requires additional details including an application link, original posting date and a recognized single US state. Reviewers should confirm descriptions are complete and accurate, URLs work, and the role is still open. Remote and ambiguous locations may be omitted from structured data. A direct employer submission alone does not imply eligibility for direct application markup.
- The current schema has no expiration column. Withdraw approval or remove a record when a job closes. The 30-day employer ranking window does not expire a job. If a nullable `closing_date date` column is added in the future, set the server variable `JOB_CLOSING_DATE_ENABLED=true` and redeploy once to include it in the public queries. Deadlines are inclusive through that UTC date. Leave the flag unset on the current schema.
- Canonical and sharing URLs use `https://ancientopportunity.com`, including on preview deployments. Keep previews protected from indexing.

### Jobs

Jobs are read through `get_ranked_jobs()`. If that RPC is unavailable, the frontend falls back to reading `job_listings` in descending posted-date order.

When adding a job manually in the Supabase SQL editor:

- Keep the `company` spelling consistent with its logo filename.
- Set `apply_url` when an Apply button should appear.
- Set `company_website` when a View Company Website button should appear.
- Use `is_direct_post = true` only for direct employer submissions that should receive the ranking advantage.
- Provide a valid `posted_date` so date filters and ranking work correctly.

### Conferences

Conference listings are maintained in `src/data/conferences.js` and are bundled into the frontend during deployment.

### Public submissions

Job, field-school, and creator forms call restricted database functions instead of inserting directly into public tables. Contact emails are stored in separate private contact tables. Submission events are recorded in `submission_email_events` and sent to the administrator by `supabase/functions/notify-submission`.

The Edge Function uses these Supabase secrets:

```text
RESEND_API_KEY
SUBMISSION_NOTIFICATION_TO
SUBMISSION_NOTIFICATION_FROM
SUBMISSION_WEBHOOK_SECRET
```

These are backend secrets and must not be added to Vercel as `VITE_` variables or committed to the repository.

## Deploying to Vercel

### Dashboard deployment

1. Push the current project to its Git repository.
2. In Vercel, create a new project and import the repository.
3. Confirm that Vercel detects the project as **Vite**.
4. Use `npm run build` as the build command.
5. Use `dist` as the output directory.
6. Add the following variables under **Project Settings → Environment Variables**:

   ```text
   VITE_SUPABASE_URL
   VITE_SUPABASE_PUBLISHABLE_KEY
   ```

7. Enable the variables for both Preview and Production deployments.
8. Deploy a Preview build and test it before promoting or deploying to Production.
9. Connect the purchased domain after the production deployment is healthy.

Vercel supports Vite projects directly. Environment-variable changes only affect new deployments, so redeploy after adding or changing either Supabase variable. See [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) and [Vercel environment variables](https://vercel.com/docs/environment-variables).

### Optional CLI deployment

```bash
vercel link
vercel deploy
vercel deploy --prod
```

The first deployment without `--prod` creates a Preview deployment. The production command deploys to the Production environment. See Vercel's [CLI deployment guide](https://vercel.com/docs/projects/deploy-from-cli).

## Launch checklist

- [ ] Run `npm run build` successfully.
- [ ] Confirm the Supabase URL and publishable key are configured in Vercel Preview and Production.
- [ ] Verify that jobs load and all filters work.
- [ ] Visit and refresh each section URL. Check the selected tab, canonical URL, Back and Forward, and restored job filters.
- [ ] Test pagination with more than 25 matching jobs.
- [ ] Open job details and test company and application links.
- [ ] From a filtered results page, open a job, copy its URL, refresh and return to the same results.
- [ ] Check a job URL on Vercel Preview with JavaScript disabled. Inspect its HTML, stylesheet, title, canonical and Open Graph tags.
- [ ] Verify a bare ID and stale slug redirect to the current approved URL. Unknown IDs must return HTTP 404.
- [ ] Check the live sitemap for the correct production URLs. Validate eligible pages with Google's Rich Results Test and monitor the sitemap in Search Console.
- [ ] Check company logos in light and dark modes.
- [ ] Submit a test job, field school, and creator recommendation.
- [ ] Confirm administrator notification emails arrive.
- [ ] Confirm pending job submissions remain hidden until an administrator approves them.
- [ ] Test the site on desktop and mobile screen sizes.
- [ ] Verify all conference links.
- [ ] Confirm the custom domain and HTTPS certificate.
- [ ] Review the browser console and Supabase logs for errors.

## Current roadmap

- Launch and monitor the public Open Beta release.
- Populate the field-equipment store directory.
- Continue expanding job, field-school, conference, and creator coverage.
- Consider user accounts and a saved jobs list.

## Status

Ancient Opportunity is an independent Open Beta project. Features and database structures may change as the beta is tested and refined.

