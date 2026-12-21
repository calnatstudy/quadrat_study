# Quadrat Study Explorer — Project Documentation

Welcome to the **Quadrat Study Explorer** documentation hub. You can edit this file directly in your browser using the **✏️ Edit README** button above, or by editing `README.md` in your project folder.

## Quick Links & Documents
- [Field Survey Protocol & Methodology](https://quadrat.merritstudy.space/field_survey_guide/FieldSurveyProtocolMethodology.html)
- [Plant Species Identification Guide](https://example.com)
- [GIS & Site Map Reference Notes](plan_main.jpg)

## Survey Workflow Notes
- **Switching Survey Dates:** Select a date pill under **Survey date** to view photo availability across all quadrats.
- **Side-by-Side Comparison:** Use the **− / 100% / +** controls, mouse wheel, or **↻ 90°** buttons on each frame to align photos; scale, pan, and rotation save automatically.
- **PDF Field Report:** Click **📄 Generate PDF Report** to export an observation sheet for any date or date range.
  
## Manage Authorized Users (AUTH_USERS)

Credentials are stored exclusively in Cloudflare's encrypted secrets (never in Git). Run inside the source code directory:

npx wrangler secret put AUTH_USERS

When prompted, paste a JSON map of username/password pairs:
json

{"admin":"YourStrongPassword","collaborator":"FieldPass2026"}

## Source code repository

https://github.com/calnatstudy/quadrat_study
