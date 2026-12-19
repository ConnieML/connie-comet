# Connie.one Project Context

## 🚨 Known Gotchas — Read Before Editing

- **`amplify.yml` env var defaults are a landmine for `NEXT_PUBLIC_*` vars.** The `${VAR:-default}` pattern silently bakes the literal string `"default"` into the client bundle at build time when a var is unset in the Amplify console. This broke the Connie webchat widget from Dec 2025 → Apr 2026 without anyone noticing. Full diagnostic + fix protocol: [`docs/runbooks/nextjs-amplify-env-var-poisoning.md`](./docs/runbooks/nextjs-amplify-env-var-poisoning.md).
- **"Deployed" ≠ "works".** Every user-facing change needs one click-through in production before marking done. The Webchat 3.x section below was marked "COMPLETE — DEPLOYED TO PRODUCTION" for four months while the widget was showing "We're Currently Away" to every visitor. Don't repeat this.

## ThreadConnect workspace (since 2026-12-09) — read first

- **Canonical host: `www.threadconnect.net`.** `connie.one`, `www.connie.one` and bare `threadconnect.net` 307-forward to it via `src/middleware.ts` when `CANONICAL_HOST` is set. `/api/*` is never forwarded. **Rollback:** unset `CANONICAL_HOST` on the Amplify `main` branch and redeploy.
- **Next only reads `src/middleware.ts`.** There is no root `middleware.ts` (a dead duplicate was removed).
- **Data room lock:** one shared HTTP Basic login (`DATAROOM_USER` / `DATAROOM_PASS`) on `/dataroom/**` and `/dataroom-portal/**`, checked in middleware and again in both layouts. Public by design: `/dataroom/user-acceptance-testing/**` and `/dataroom/legal`. Fails closed if the vars are unset or the password is under 12 characters. Values: `~/.claude/credentials/THREADCONNECT-DATAROOM-ACCESS.md`.
- **This repo is public, so private files are sealed.** Source folder (outside the repo): `~/projects/connie/BizOps/Finance/ThreadConnect-Dataroom/files`. Add or change a file there, then `DATAROOM_CONTENT_KEY=<key> node scripts/dataroom-seal.mjs <that folder>`, commit `src/dataroom-sealed/bundle.ts`, push `main`. Served decrypted, behind the lock, at `/dataroom/files/<path>`. The 2027 calculator master lives in `BizOps/Finance/UAT Pricing/2027/05-calculator/index.html`; copy it into the source folder before resealing.
- **Sealing publishes every file in the folder you point it at.** As of 2026-12-16 the source folder holds three pricing files that are NOT live (`pricing-2027/pricing-draft-2027 blah.png` and the two "Pricing at a Glance" files); the pricing send is on hold. Until the CEO rules on them, seal from a staging copy that holds only what should be live, not from the source folder itself.
- **Brand kit:** `/dataroom/files/brand-kit/` is a copy of `~/projects/connie/BizOps/Assets/Brand/` (page, `BRAND.md`, `AGENTS.md`, `README.md`, `MANIFEST.tsv`, `logos/`; not `tools/`). The master is that folder. After a kit change, copy it into the source folder's `brand-kit/` and reseal. `.md` and `.tsv` are served as plain text.
- **Community Access:** `/dataroom/files/community-access/` (card on the Business page) is built from `connie-vault/community-access/stakeholders/`: `index.html` is the page, `files.tsv` lists every file it serves, and `publish.sh` copies them into the source folder and reseals from a staging copy of what is live (so the pricing drafts above stay out). Edit there, run it, then commit `bundle.ts` and push `main`. Steps: that folder's `README.md`.
- **Env vars are baked in at build time** (amplify.yml writes them to `.env.production`). Changing one needs a redeploy. For local testing, export them before `pnpm build`, not only before `pnpm start`.
- **Amplify env lives in two places.** App level: the older keys (DATABASE_URI, GOOGLE_PRIVATE_KEY, RESEND_API_KEY, S3_*…). **Branch `main`:** DATAROOM_*, CANONICAL_HOST, NEXT_PUBLIC_SERVER_URL, NEXT_PUBLIC_WEBCHAT_AVAILABILITY_URL (overrides the app-level connie.one value), and real PAYLOAD_SECRET / PREVIEW_SECRET / CRON_SECRET (until 2026-12-09 these were the literal `default`). Change branch vars with `aws amplify update-branch` and a complete map; never touch the app-level map casually (GOOGLE_PRIVATE_KEY escaping, see below).
- **Email still sends from `@connie.one`** (the only domain verified in Resend). Display names say ThreadConnect.

## Project Overview
- Next.js/Payload CMS project for connie.one
- Connie is a startup CPAAS for nonprofits (digital transformation, ops efficiency, scale impact)
- Main CPAAS at https://connie.team (Twilio Flex backend)
- Tenant portal at https://portal.connie.team (uses Okta + My Apps)
- Currently evaluating authentication for connie.one dataroom
- Project structure includes main site, dataroom feature, and CMS admin

## Current Status
- **Authentication**: ✅ COMPLETED - Okta integration successfully implemented
- **Footer**: ✅ COMPLETED - 3-column layout with CMS management
- **Latest Update**: Waitlist page with animated grid backgrounds (Aug 16, 2024)

## Key Technical Components
- Next.js frontend with Payload CMS
- Dataroom feature for document access
- Theme system with light/dark modes
- File structure includes collections (Users, Posts, Pages, Media)

## IMPORTANT: Development Guidelines
**🚨 MANDATORY: Review PayloadCMS Documentation Before Any Material Code Changes**
- **PayloadCMS Docs**: https://payloadcms.com/docs/getting-started/what-is-payload
- ALL agents must review relevant PayloadCMS documentation before making material edits
- Understand collections, fields, hooks, and API patterns before implementing
- Follow PayloadCMS best practices for schema design and data modeling
- Consult specific sections: Collections, Fields, Admin UI, REST API, GraphQL API
- Risk tolerance is very low - improper CMS changes can break production

**🚨 MANDATORY: Git Commit Guidelines**
- NEVER include Claude/AI advertising in commit messages
- Keep commit messages professional and focused on the technical changes
- User is paying for this service and will give credit when appropriate
- Focus on clear, descriptive commit messages without promotional content

## Current Discussion
- Evaluating Okta vs other authentication providers
- Business case for Okta needs to be documented and analyzed
- Previous session was interrupted during explanation of Okta rationale

## Okta Business Case & Technical Context
- **Existing Infrastructure**: Already using Okta for main platform (portal.connie.team)
- **SAML 2.0 Integration**: Established workflow with Twilio Flex via SAML SSO
- **Multi-tenant Architecture**: Each CBO tenant accesses via Okta My Apps → their Flex instance
- **Security Requirements**: Dataroom contains sensitive stakeholder content requiring robust auth
- **Consistency**: Connie.one would align with existing identity management infrastructure
- **Cost Advantage**: Connie is a nonprofit with full Okta subsidization - no additional cost
- **Previous Integration Challenges**: Failed attempt at Okta SAML2.0 + PayloadCMS integration (resulted in full restart)
- **Risk Tolerance**: Very low - cannot afford to break existing connie.one work
- **CI/CD Setup**: Working pipeline to AWS Amplify (must protect)
- **Existing Okta OIDC**: Previous setup exists from failed integration attempt
- **Simple Role Requirements**: 
  - Admin role: "Connie Admins" Okta group (~4 users) - full CMS + dataroom access
  - Dataroom role: Stakeholders (dataroom access only)
- **Preferred Login Flow**: portal.connie.team → My Apps → Connie.one → /admin or /dataroom
- **Integration Goal**: Connie.one as available app in Okta My Apps dashboard
- **Technical Approach**: Previous agent suggested NextAuth + Okta (safer than direct SAML)
- **Existing Technical Details**: 
  - Entity ID: urn:flex:JQ5c7c65eb72a5114214e803ba4f36f525
  - ACS URL: https://login.flex.us1.twilio.com/login/callback?connection=JQ5c7c65eb72a5114214e803ba4f36f525
  - JIT provisioning enabled for automatic user creation
  - Flex roles: agent, supervisor, administrator
  - Enhanced OAuth 2.0 framework via Okta

## Current Okta Setup (from screenshots)
- **My Apps Dashboard**: Shows existing Connie apps in "Work" section
  - ASA.CONNIE.TEAM, hhovy.connie.team, Nevada Senior Services, southside.connie.team, ConnieOne-Admin
  - Development section: Enhanced SSO Dev, ConnieRTC(+Flex)-DevSandBox, Okta Workflows
- **Admin Dashboard**: 43 users, 16 groups, 21 SSO apps (12 OIDC, 8 SAML, 0 Others)
- **Goal**: Add "Connie.one" app to My Apps that redirects to connie.one/admin

## FINAL Implementation Plan - Clerk + Payload + Okta Integration

### Why Clerk is the Right Solution
✅ **Official Okta SAML SSO support** - Clerk has built-in enterprise Okta integration  
✅ **Proven Payload integration** - Community-documented approach that works  
✅ **Maintains SSO dream** - portal.connie.team → My Apps → Connie.one via Clerk  
✅ **Production-ready** - No custom authentication code to maintain  
✅ **Future-proof** - Follows documented patterns from both Clerk and Payload  

### Step 1: Clerk Setup & Okta SAML Integration
1. **Create Clerk application** for connie.one
2. **Configure Okta SAML connection** in Clerk dashboard:
   - Add Okta Workforce as SAML connection
   - Configure domain matching for your organization
   - Map "Connie Admins" group to Clerk roles
3. **Test Clerk + Okta flow** independently

### Step 2: Environment Variables
```env
# Clerk Configuration
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Existing Payload Configuration (keep)
DATABASE_URI=mongodb+srv://...
PAYLOAD_SECRET=...
```

### Step 3: Install & Configure Clerk
1. **Install Clerk**: `pnpm add @clerk/nextjs`
2. **Add ClerkProvider** to layout
3. **Create sign-in/sign-up pages**
4. **Protect admin routes** with Clerk middleware

### Step 4: Clerk-Payload Integration
1. **Create Clerk token verification utility** for Payload API
2. **Modify Payload auth** to accept Clerk tokens
3. **Sync Clerk users** with Payload users collection
4. **Map Clerk roles** to Payload permissions

### Step 5: Updated Login Flow
**NEW FLOW:** portal.connie.team → My Apps → Connie.one → **Clerk (handles Okta SAML)** → Payload Admin

### Step 6: Benefits of Clerk Approach
✅ **Zero custom authentication code**  
✅ **Official Okta enterprise SSO**  
✅ **Documented Payload integration pattern**  
✅ **Handles all OAuth complexity**  
✅ **Secure token-based API authentication**  
✅ **Scalable for multiple auth providers**

### Step 7: Production Deployment
1. **Update Okta SAML settings** to production domain
2. **Configure Clerk production environment**
3. **Deploy to AWS Amplify** with new env vars

## AWS Amplify Production Deployment Configuration

### GitHub Repository
- **Repo**: https://github.com/ConnieML/connie-comet
- **Production Branch**: main
- **Deployment History**: Previous deployments have been challenging - full day of troubleshooting common

### amplify.yml Configuration
```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        # Handle missing env vars gracefully
        - echo "PAYLOAD_SECRET=${PAYLOAD_SECRET:-default}" >> .env.production
        - echo "DATABASE_URI=${DATABASE_URI:-default}" >> .env.production
        - echo "NEXT_PUBLIC_SERVER_URL=${NEXT_PUBLIC_SERVER_URL:-default}" >> .env.production
        - echo "CRON_SECRET=${CRON_SECRET:-default}" >> .env.production
        - echo "PREVIEW_SECRET=${PREVIEW_SECRET:-default}" >> .env.production
        # S3 Configuration
        - echo "S3_BUCKET_UPLOADS=${S3_BUCKET_UPLOADS:-default}" >> .env.production
        - echo "S3_ACCESS_KEY_ID=${S3_ACCESS_KEY_ID:-default}" >> .env.production
        - echo "S3_SECRET_ACCESS_KEY=${S3_SECRET_ACCESS_KEY:-default}" >> .env.production
        - echo "S3_REGION=${S3_REGION:-default}" >> .env.production
        # OKTA Configuration - NEW!
        - echo "OKTA_CLIENT_ID=${OKTA_CLIENT_ID:-default}" >> .env.production
        - echo "OKTA_CLIENT_SECRET=${OKTA_CLIENT_SECRET:-default}" >> .env.production
        - echo "OKTA_ISSUER=${OKTA_ISSUER:-default}" >> .env.production
        - echo "JWT_SECRET=${JWT_SECRET:-default}" >> .env.production
        # Create media directory and setup
        - mkdir -p public/media
        - nvm use 20
        - npm install -g pnpm@latest
        - pnpm install
        - pnpm payload generate:importmap
    build:
      commands:
        - pnpm build
  artifacts:
    baseDirectory: .next
    files:
      - '**/*'
```

### Environment Variables (All branches)
```env
# Core Application
PAYLOAD_SECRET=***REDACTED***
DATABASE_URI=***REDACTED***
NEXT_PUBLIC_SERVER_URL=https://connie.one
CRON_SECRET=***REDACTED***
PREVIEW_SECRET=***REDACTED***

# OKTA Authentication
OKTA_CLIENT_ID=***REDACTED***
OKTA_CLIENT_SECRET=***REDACTED***
OKTA_ISSUER=https://trial-2094636.okta.com
JWT_SECRET=***REDACTED***

# S3 Media Storage
S3_BUCKET_UPLOADS=admin-connie-one-uploads
S3_ACCESS_KEY_ID=AKIAQ***REDACTED***
S3_SECRET_ACCESS_KEY=***REDACTED***
S3_REGION=us-east-1

# Google Sheets API (UAT Discovery Form)
GOOGLE_CLIENT_EMAIL=connie-uat-forms@stone-host-396814.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY=***REDACTED*** # SEE CRITICAL NOTE ABOVE - must be single line with \n literals!

# Resend Email Service (UAT Form Notifications)
RESEND_API_KEY=***REDACTED***
```

### Deployment Best Practices
- **Risk Tolerance**: Very low - cannot afford to break existing connie.one work
- **CI/CD Setup**: Working pipeline to AWS Amplify (must protect)
- **Previous Challenges**: Deployments have historically taken full days to troubleshoot
- **Node Version**: 20 (specified in amplify.yml)
- **Package Manager**: pnpm (latest version installed during build)
- **Build Process**: Includes Payload importmap generation before build

### CRITICAL: Memory Configuration Requirements
**⚠️ AWS Amplify builds WILL FAIL without proper Node.js heap size configuration**

- **Problem**: Next.js build process exceeds default Node.js heap size (~2GB)
- **Symptom**: Build fails with "FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory"
- **Solution**: Must configure NODE_OPTIONS with increased heap size in package.json build script

**Required Configuration:**
```json
{
  "scripts": {
    "build": "cross-env NODE_OPTIONS=\"--no-deprecation --max_old_space_size=6144\" next build"
  }
}
```

**Why this works:**
- AWS Amplify Standard build compute: 8GiB Memory
- Allocates 6GB (6144MB) to Node.js heap, leaving 2GB for other processes
- Must be in package.json because `cross-env` overrides any NODE_OPTIONS set in amplify.yml
- Combines with `--no-deprecation` flag to suppress deprecation warnings

**Common Mistakes to Avoid:**
1. ❌ Setting NODE_OPTIONS in amplify.yml build phase - will be overridden by cross-env
2. ❌ Using only `--max_old_space_size` without `--no-deprecation` - breaks existing setup
3. ❌ Not using quotes around multiple NODE_OPTIONS flags - will fail to parse

### CRITICAL: Private Key Environment Variable Format (Google Sheets API)
**⚠️ GOOGLE_PRIVATE_KEY must contain literal `\n` characters, NOT actual newlines**

- **Problem**: Google service account private keys contain newlines. AWS Amplify can corrupt the format when environment variables are updated via CLI/API.
- **Symptom**: API calls fail with `error:1E08010C:DECODER routines::unsupported` (OpenSSL decoding error)
- **Root Cause**: The key gets stored with actual newline characters instead of the literal two-character sequence `\n`

**The Code Expects This:**
```javascript
// In src/app/api/uat-intake/route.ts
private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
```
This regex looks for literal `\n` (backslash + letter n) and converts to actual newlines.

**Correct Format in Amplify:**
The key must be a single line with `\n` literals:
```
-----BEGIN PRIVATE KEY-----\nMIIEvQ...\nXxlx4VM...\n-----END PRIVATE KEY-----\n
```

**How to Set Correctly:**
Use a JSON file with double-escaped `\\n` (which becomes `\n` when parsed):
```json
{
  "GOOGLE_PRIVATE_KEY": "-----BEGIN PRIVATE KEY-----\\nMIIEvQ...\\n-----END PRIVATE KEY-----\\n"
}
```
Then: `aws amplify update-app --app-id XXX --environment-variables file:///path/to/env.json`

**DO NOT:**
1. ❌ Query existing env vars with AWS CLI, pipe through jq, and re-upload (corrupts escaping)
2. ❌ Copy/paste multi-line keys directly into Amplify console (creates actual newlines)
3. ❌ Use shell variable interpolation with the key (shell interprets `\n`)

**Incident History:**
- **2026-02-05**: UAT Discovery form broken. Root cause: GOOGLE_PRIVATE_KEY had actual newlines instead of `\n` literals after an env var update. Fixed by re-setting with properly escaped JSON file. Build #124.

**Verification:**
```bash
# Should show key on ONE line with \n sequences visible:
aws amplify get-app --app-id d2ptu5s7tsjcbn --query 'app.environmentVariables.GOOGLE_PRIVATE_KEY' --output json

# If you see actual line breaks when using --output text, the format is WRONG
```

### Deployment Checklist
1. ✅ Ensure all environment variables are set in Amplify console
2. ✅ Verify amplify.yml is correct and includes all required preBuild commands
3. ✅ **CRITICAL**: Verify package.json build script includes `--max_old_space_size=6144`
4. ✅ **CRITICAL**: Verify GOOGLE_PRIVATE_KEY format (single line with `\n` literals, not actual newlines)
5. ✅ Test locally with `pnpm build` before deploying
6. ✅ Monitor build logs carefully for any missing dependencies
7. ✅ Check build logs for "cross-env NODE_OPTIONS" to confirm heap size is set
8. ✅ After deployment, verify CMS admin access and functionality
9. ✅ Test UAT Discovery form submission to verify Google Sheets integration

## Next Steps
1. ✅ Complete authentication provider evaluation (Okta selected)
2. ✅ Document business case for Okta (documented)
3. ✅ Research NextAuth + Okta OIDC integration approach
4. ✅ Plan safe implementation strategy
5. ✅ Implement chosen solution (Okta authentication)
6. ✅ Implement footer enhancement with 3-column layout
7. **READY**: Deploy footer updates to AWS Amplify

## Waitlist Page Implementation (Aug 16, 2024)

### Challenge
User wanted a waitlist page with animated dot matrix background. Initial attempts to manually position dots failed repeatedly - dots only appeared in one row, positioning was broken, visibility issues.

### Solution
Instead of manual HTML/CSS, we used professional third-party components:

1. **Magic UI Animated Grid Pattern** (`/src/blocks/WaitlistLanding`)
   - Installed via: `npx shadcn@latest add "https://magicui.design/r/animated-grid-pattern"`
   - Creates animated squares that fade in/out randomly
   - Perfect metaphor for "community connections lighting up"
   - Component at: `/src/components/magicui/animated-grid-pattern.tsx`

2. **Aceternity-style Static Grid** (`/src/blocks/WaitlistStatic`)
   - Clean grid lines with radial gradient fade
   - More professional/established feel
   - Muted slate color palette with blue-purple gradient text
   - Slimmed down form with "Stay Informed" CTA (less commitment than "Join Waitlist")

### Key Features Added
- **Layout Control**: Pages can now be "Standard" (with header/footer) or "Landing" (without)
  - Field added to Pages collection: `layoutType`
  - Root layout conditionally renders based on this field
- **Two Waitlist Blocks**: User can A/B test animated vs static grid
- **Full-width blocks**: Hero, RawHTML, and Waitlist blocks render without margins

### Files Created/Modified
- `/src/blocks/WaitlistLanding/` - Animated grid component
- `/src/blocks/WaitlistStatic/` - Static grid component  
- `/src/collections/Pages/index.ts` - Added new blocks and layout control
- `/src/blocks/RenderBlocks.tsx` - Added new components to renderer
- `/src/app/(frontend)/layout.tsx` - Conditional header/footer rendering

### Deployment Considerations
- New dependency: `motion` (for Magic UI component)
- Both blocks are production-ready
- No additional environment variables needed
- Content must be added via PayloadCMS admin after deployment

## Webchat 3.x Implementation (Dec 23, 2025 — repaired 2026-04-17)

### Status: REPAIRED 2026-04-17 after 4-month silent outage

**History:** Shipped as "complete" in Build #72 (Dec 23, 2025) but the production widget showed "We're Currently Away" to every visitor from that build forward. Root cause: `NEXT_PUBLIC_WEBCHAT_*` env vars were never set in Amplify console, and `amplify.yml`'s `${VAR:-default}` fallback pattern baked the literal string `"default"` into the client bundle. The availability check fetched `"default"` as a URL → 404 HTML → JSON parse threw → `isAvailable` caught the error and set to `false` forever. Diagnosed by the Connie CTO agent 2026-04-17; fixed same day.

See `docs/runbooks/nextjs-amplify-env-var-poisoning.md` for the diagnostic + fix protocol.

### Overview
Twilio Webchat 3.x integrated on all pages with custom pre-engagement form and Flex task routing.

### Key Components
- **WebchatWidget**: `src/components/WebchatWidget/index.tsx`
- **Availability endpoint**: `src/app/api/chat/availability/route.ts` (always-available mode — returns `{available: true, agentCount: 1}` unconditionally; upgrade notes inline)
- **SDK**: `https://media.twiliocdn.com/sdk/js/webchat-v3/releases/3.3.0/webchat.min.js`
- **Deployment Key**: `CVed9f73a4605bdc4e2d18d54070df52d9` (now set in Amplify as `NEXT_PUBLIC_WEBCHAT_DEPLOYMENT_KEY`)
- **Availability URL**: `https://connie.one/api/chat/availability` (set in Amplify as `NEXT_PUBLIC_WEBCHAT_AVAILABILITY_URL`)
- **Studio Flow**: `FWfbdfef030d0914e59afd774588fbf050` (Connie.one Sales Webchat Flow)

### Features
- Custom pre-engagement form (name, email, company, phone, query)
- Availability check (currently always-available; swap `/api/chat/availability` to a real TaskRouter query when warranted)
- Auto-open on button click (`appStatus: 'open'`)
- "We're Currently Away" modal **only if** `/api/chat/availability` ever returns `{available: false}` — with the current implementation this never fires
- Tasks route to "Connie.one Sales" queue

### Critical Configuration (DO NOT CHANGE)
- Studio Flow Send to Flex channel: `TCbea5653bb870058ae31bc02690f35f63` (hardcoded, not variable)
- Workflow: `WWaddd2eada498f68d578b0144d207c522`
- Task Queue: `WQ22cad65afd5e3f2e8649e4d88e0de49b` (requires `sales` skill)

### Documentation
Full implementation details: `/Users/cjberno/projects/connie/rtc/notes/Webchat-Implementation@ConnieCareTeam.md`

---

## Contact Page Implementation (Dec 2025) - ENHANCED

### Status: DEPLOYED TO PRODUCTION

### Overview
Professional contact hub at /contact with four communication channels:
- Contact form with Resend email + Flex task creation
- Calendly scheduling (placeholder)
- Live chat (placeholder - see WebchatWidget for actual chat)
- Click-to-dial phone: +1 (877) 606-4520

### Technical Details
- **Form Submission**: API route at /api/contact using Resend
- **Email Recipients**:
  - `admin@connie.direct` (notification)
  - `careteam@connie.support` (creates Flex task)
- **Reply-To**: Customer's email (for agent responses)
- **From Domain**: `contact@connie.one` (verified in Resend)
- **Email Template**: emails/templates/connie-contact-submission.tsx
- **Components**: Modular structure in src/app/(frontend)/contact/components/
- **Styling**: Slate gradient matching existing aesthetic
- **Accessibility**: WCAG 2.1 AA compliant, keyboard navigable

### Environment Variables
- RESEND_API_KEY: Required for email delivery (configured in Amplify)

### Future Integrations (Next Sprint)
- LiveChatCard: Connect to actual availability check (currently hardcoded as unavailable)
- ScheduleCard: Calendly embed

---

## Notes
- Project has test setup with Playwright and Vitest
- Footer enhancements ready for production deployment
- CMS content (footer columns) must be added separately on production after deployment
- **CRITICAL**: Deployment is fragile - previous attempts took hours. Review deployment section carefully!