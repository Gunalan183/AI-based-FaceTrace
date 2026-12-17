# MASTER DEVELOPMENT PROMPT
# FACETRACE – INTELLIGENT MISSING PERSON IDENTIFICATION AND FALSE MATCH ANALYSIS USING DEEP LEARNING

## PROJECT INSTRUCTIONS

Act as a Senior Full-Stack Developer, AI Engineer, Deep Learning Engineer, UI/UX Designer, and Software Architect.

Build a complete, professional, secure, responsive, web-based application named **FaceTrace**.

The application must help families register missing persons and allow authorised volunteers to upload photographs of found persons. The system must use Deep Learning-based facial recognition to identify potential matches and notify the registered family for verification.

The system must also include a False Match History and Feedback Analysis module to analyse rejected matching results and identify possible reasons for incorrect matches.

IMPORTANT:
- Develop the project phase by phase.
- Do not skip any development phase.
- Do not generate the entire application in one step.
- First analyse the requirements and create the project structure.
- Complete one phase at a time.
- Test the implementation before proceeding.
- Maintain consistent architecture, naming conventions, UI design, and database structure throughout development.
- Do not create dummy buttons or non-functional pages.
- All frontend components must connect to the actual backend wherever functionality is required.
- Use free and open-source technologies wherever possible.
- Do not use paid APIs or services as mandatory dependencies.

---

# 1. PROJECT DETAILS

Project Name: FaceTrace

Full Project Title:

Intelligent Missing Person Identification and False Match Analysis Using Deep Learning

Project Category:
Artificial Intelligence, Deep Learning, Computer Vision, Full-Stack Web Development.

Project Type:
Web-Based Software Application.

Project Objective:

Develop an intelligent missing-person identification system using MTCNN and FaceNet.

Family members or caretakers can register missing persons with their photographs and basic information.

Authorised volunteers can log in using OTP verification and upload photographs of found persons.

The system detects faces using MTCNN, extracts facial embeddings using FaceNet, and compares them against registered missing-person embeddings using Cosine Similarity.

When a potential match is found, the registered family receives a notification.

The family can approve or reject the potential match.

Personal details must only be shared with the authorised volunteer after the family's approval and applicable access checks.

The system must also maintain rejected match records and perform False Match Feedback Analysis.

---

# 2. TECHNOLOGY STACK

Use the following technology stack.

## Frontend

- React.js
- Vite
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React
- Axios
- React Router DOM

## Backend

- Python
- FastAPI
- Uvicorn
- Pydantic
- REST API

## Deep Learning and Computer Vision

- PyTorch
- MTCNN – Face Detection
- FaceNet – Facial Feature Extraction
- OpenCV – Image Processing
- NumPy – Numerical Computation
- Scikit-learn – Model Evaluation

## Face Matching Algorithms

- Face Embedding Extraction
- Cosine Similarity
- Euclidean Distance
- Threshold-Based Matching
- False Positive Analysis
- Confusion Matrix

## Database

- SQLite
- SQLAlchemy
- Alembic for database migrations

## Authentication and Security

- JWT Authentication
- OTP Verification
- Role-Based Access Control
- Password Hashing
- Secure Session Management

## Notification

- SMTP
- Python Email Libraries
- Email Notifications

## Development Tools

- VS Code
- Python
- Node.js
- Git
- GitHub
- Postman

---

# 3. USER ROLES

Develop three primary user roles.

## A. FAMILY MEMBER

Family members or caretakers must be able to:

1. Register an account.
2. Login securely.
3. Manage their profile.
4. Register missing persons.
5. Upload missing-person photographs.
6. View registered missing-person records.
7. Receive potential match notifications.
8. View matching results.
9. Approve potential matches.
10. Reject potential matches.
11. View previous verification history.
12. Receive updates about verification status.

Family members must only access their own records and associated reports.

## B. AUTHORISED VOLUNTEER

Volunteers must be able to:

1. Register or receive an invitation from an administrator.
2. Login using OTP verification.
3. Access the volunteer dashboard.
4. Upload found-person photographs.
5. Enter basic found-person information.
6. Start AI face matching.
7. View potential matching results.
8. View match status.
9. Receive family verification updates.
10. Access permitted information only after family approval.

Volunteers must not access private family information or full missing-person records before approval.

## C. ADMINISTRATOR

Administrators must be able to:

1. Login securely.
2. View system dashboard.
3. Manage family accounts.
4. Manage volunteer accounts.
5. Verify and authorise volunteers.
6. View missing-person registrations.
7. View found-person reports.
8. Monitor AI matching activity.
9. View possible matches.
10. Monitor rejected matches.
11. View False Match Analysis.
12. Generate reports.
13. Manage notifications.
14. View system activity logs.
15. Manage application settings.

Administrators must not automatically declare an identity confirmed based only on an AI similarity score.

---

# 4. UI/UX DESIGN REQUIREMENTS

Create a modern, premium, professional SaaS dashboard.

Use the following design direction:

Design Name: FaceTrace AI Dashboard

Primary Colour: Blue (#2563EB)

Secondary Colour: Dark Navy (#0F172A)

Background: Light Grey (#F8FAFC)

Card Background: White (#FFFFFF)

Success Colour: Green

Warning Colour: Orange

Danger Colour: Red

Typography:
- Inter
- Poppins

Design Style:
- Modern SaaS Dashboard
- Clean and Minimal
- Professional
- Responsive
- Rounded Cards
- Subtle Shadows
- Smooth Transitions
- Consistent Spacing
- Professional Charts
- Clear Status Badges

## Common Dashboard Layout

Create:

1. Dark navy left sidebar.
2. FaceTrace logo and application name.
3. Top navigation bar.
4. Search bar.
5. Notification icon.
6. User profile dropdown.
7. Main content section.
8. Responsive sidebar.
9. Dashboard cards.
10. Charts and data tables.

Use Lucide React icons.

Use Recharts for charts.

Use reusable React components.

IMPORTANT UI REQUIREMENTS:

- Maintain the same visual design throughout the application.
- Avoid inconsistent page layouts.
- Create loading states.
- Create empty states.
- Create error messages.
- Create success notifications.
- Create confirmation dialogs.
- Make all forms responsive.
- Make the interface suitable for desktop, tablet, and mobile.

---

# 5. APPLICATION PAGES

Create the following pages.

## Public Pages

1. Landing Page
2. About FaceTrace
3. How It Works
4. Contact Page
5. Family Registration
6. Volunteer Registration
7. Login Page
8. Forgot Password
9. OTP Verification

## Family Dashboard

1. Family Dashboard
2. My Profile
3. Register Missing Person
4. Missing Person Records
5. Missing Person Details
6. Potential Matches
7. Match Verification
8. Notifications
9. Verification History
10. Account Settings

## Volunteer Dashboard

1. Volunteer Dashboard
2. Volunteer Profile
3. Upload Found Person
4. Found Person Reports
5. AI Matching Results
6. Match Status
7. Notifications
8. Account Settings

## Admin Dashboard

1. Admin Dashboard
2. User Management
3. Family Management
4. Volunteer Management
5. Missing Person Management
6. Found Person Reports
7. AI Match Monitoring
8. False Match History
9. Feedback Analysis
10. Analytics and Reports
11. Notifications Management
12. System Settings
13. Activity Logs

---

# 6. PHASE-BY-PHASE DEVELOPMENT

IMPORTANT:

Implement the following phases in the exact order.

Do not move to the next phase until the current phase is implemented and tested.

## PHASE 1 – PROJECT INITIALISATION AND STRUCTURE

First create the complete project directory structure.

Use separate frontend and backend folders.

Expected structure:

FaceTrace/
│
├── frontend/
│
├── backend/
│
├── dataset/
│
├── documentation/
│
├── README.md
│
└── .gitignore

Frontend structure:

frontend/
├── src/
│   ├── assets/
│   ├── components/
│   ├── layouts/
│   ├── pages/
│   ├── routes/
│   ├── services/
│   ├── hooks/
│   ├── contexts/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   └── main.tsx
│
├── public/
├── package.json
└── vite.config.ts

Backend structure:

backend/
├── app/
│   ├── api/
│   ├── core/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   ├── ml/
│   ├── utils/
│   ├── middleware/
│   ├── database/
│   └── main.py
│
├── uploads/
├── tests/
├── requirements.txt
└── .env.example

Tasks:

1. Initialise React with Vite and TypeScript.
2. Install frontend dependencies.
3. Create the FastAPI backend.
4. Install Python dependencies.
5. Configure Tailwind CSS using a compatible version and setup.
6. Configure Axios.
7. Configure React Router.
8. Configure FastAPI CORS.
9. Create environment configuration.
10. Create a health-check endpoint.
11. Test frontend and backend independently.

Deliverables:

- Working frontend server.
- Working backend server.
- Proper folder structure.
- README with installation instructions.

## PHASE 2 – COMPLETE FRONTEND UI DEVELOPMENT

Build the complete FaceTrace UI.

Start with the landing page.

Landing Page:

- FaceTrace logo.
- Navigation bar.
- Hero section.
- Project introduction.
- How It Works section.
- Features section.
- Security section.
- Contact section.
- Footer.
- Login and registration buttons.

Create separate login and registration pages.

Create dashboard layouts for:

1. Family Member.
2. Volunteer.
3. Administrator.

Create all pages listed in Section 5.

Use reusable components:

- Sidebar
- Navbar
- DashboardCard
- DataTable
- SearchBar
- NotificationDropdown
- ProfileDropdown
- ImageUploader
- StatusBadge
- ConfirmationModal
- LoadingSpinner
- EmptyState
- Pagination

Dashboard design:

Admin Dashboard:
- Total Missing Persons.
- Total Found Reports.
- Potential Matches.
- Pending Verification.
- Rejected Matches.
- Matching Activity Chart.
- Recent Activities.
- Matching Statistics.

Family Dashboard:
- Registered Missing Persons.
- Potential Matches.
- Pending Verification.
- Approved Matches.
- Rejected Matches.
- Recent Notifications.

Volunteer Dashboard:
- Total Uploaded Reports.
- Processing Images.
- Potential Matches.
- Pending Family Verification.
- Completed Reports.

Use realistic sample data only for UI development.

Clearly separate sample data from actual backend data.

Do not implement fake matching logic in this phase.

Deliverables:

- Complete responsive frontend.
- All navigation working.
- All pages created.
- Consistent UI design.

## PHASE 3 – DATABASE DESIGN AND BACKEND DEVELOPMENT

Use SQLite and SQLAlchemy.

Create database models for:

1. User
2. FamilyProfile
3. VolunteerProfile
4. MissingPerson
5. FoundPersonReport
6. FaceEmbedding
7. MatchResult
8. FamilyVerification
9. FalseMatchHistory
10. Feedback
11. Notification
12. ActivityLog

Important database relationships:

- One family account can register multiple missing persons.
- One volunteer can upload multiple found-person reports.
- One missing person can have multiple potential matches.
- One found-person report can generate multiple candidate matches.
- Each match must have a verification status.
- Each rejection can generate a feedback record.
- Each user must have a role.

Suggested match statuses:

- Processing
- Potential Match
- Pending Verification
- Approved
- Rejected
- No Match
- Under Review

Create:

- SQLAlchemy models.
- Pydantic schemas.
- Database connection.
- Database initialisation.
- Database migration setup.
- CRUD operations.

Create REST API endpoints.

Authentication:
POST /api/auth/register
POST /api/auth/login
POST /api/auth/verify-otp
POST /api/auth/refresh
POST /api/auth/logout

Family:
GET /api/family/profile
PUT /api/family/profile
POST /api/family/missing-persons
GET /api/family/missing-persons
GET /api/family/missing-persons/{id}
PUT /api/family/missing-persons/{id}
DELETE /api/family/missing-persons/{id}

Volunteer:
GET /api/volunteer/profile
POST /api/volunteer/found-reports
GET /api/volunteer/found-reports

Matching:
POST /api/matching/process/{report_id}
GET /api/matching/results
GET /api/matching/results/{id}

Verification:
POST /api/verification/{match_id}/approve
POST /api/verification/{match_id}/reject

False Match:
GET /api/false-matches
GET /api/false-matches/analytics
POST /api/false-matches/feedback

Admin:
GET /api/admin/dashboard
GET /api/admin/users
GET /api/admin/missing-persons
GET /api/admin/found-reports
GET /api/admin/matches
GET /api/admin/analytics
GET /api/admin/activity-logs

Implement proper validation and role-based authorisation on every protected endpoint.

Deliverables:

- Working database.
- Database relationships.
- Functional APIs.
- API documentation through FastAPI Swagger UI.

## PHASE 4 – AUTHENTICATION AND OTP VERIFICATION

Implement secure authentication.

Requirements:

1. Family registration with email and password.
2. Volunteer account registration or invitation.
3. Admin login.
4. Password hashing using Argon2 or bcrypt.
5. JWT access tokens.
6. Secure refresh-token handling.
7. Email OTP verification for volunteers.
8. OTP expiration.
9. OTP resend restrictions.
10. Login validation.
11. Role-based dashboard redirection.
12. Protected routes.
13. Logout functionality.

OTP workflow:

Volunteer enters email.

System generates a secure random OTP.

System sends OTP through SMTP.

Volunteer enters OTP.

Backend verifies OTP and expiry.

If valid, activate the authenticated session.

Never store OTPs in plaintext.

Use environment variables for email credentials.

Create .env.example.

Do not hardcode SMTP credentials.

## PHASE 5 – MISSING PERSON REGISTRATION AND IMAGE MANAGEMENT

Create the missing-person registration workflow.

Required fields:

- Full Name
- Age
- Gender
- Last Seen Location
- Missing Date
- Height (optional)
- Identifying Marks (optional)
- Description
- Contact Information
- Photograph

Requirements:

1. Create registration form.
2. Validate mandatory fields.
3. Upload photograph.
4. Preview photograph.
5. Store image securely.
6. Save personal information in SQLite.
7. Generate a unique missing-person ID.
8. Generate facial embedding.
9. Save embedding associated with the missing-person record.
10. Display registered records.
11. Support editing and authorised deletion.

Image requirements:

- Accept JPEG, JPG and PNG.
- Validate MIME type and actual file contents.
- Apply file-size limits.
- Reject unsupported formats.
- Validate face presence.
- Handle multiple-face photographs safely.
- Do not create embeddings if face detection fails.
- Do not expose uploaded images through unrestricted public URLs.

Only process photographs with appropriate consent or lawful authority.

## PHASE 6 – MTCNN FACE DETECTION

Now implement MTCNN.

Create:

backend/app/ml/face_detection.py

Requirements:

1. Load MTCNN.
2. Accept an image path.
3. Read image using OpenCV or PIL.
4. Convert image into the correct colour format.
5. Detect faces.
6. Extract face bounding boxes.
7. Extract facial landmarks if available.
8. Crop detected faces.
9. Resize and align faces.
10. Return face detection information.

Implement error handling for:

- No face detected.
- Multiple faces detected.
- Blurred images.
- Low-resolution images.
- Invalid photographs.
- Poor-quality images.

Create an image-quality assessment module.

Assess:

- Blur.
- Brightness.
- Resolution.
- Face angle, where reliable estimation is available.
- Face detection confidence.

Do not claim that poor image quality can always be detected accurately.

Create API:

POST /api/face/detect

Return:

- Detection status.
- Number of faces.
- Bounding box.
- Image-quality warnings.

Deliverables:

Working MTCNN face detection integrated with FastAPI.

## PHASE 7 – FACENET FEATURE EXTRACTION

Implement FaceNet for facial feature extraction.

Create:

backend/app/ml/face_embedding.py

Requirements:

1. Load a suitable pretrained FaceNet model.
2. Use a documented, compatible model implementation.
3. Use model weights from a legitimate source.
4. Document the model's licence and provenance.
5. Apply the required face preprocessing.
6. Resize and normalise detected faces according to model requirements.
7. Extract facial embeddings.
8. Convert embeddings into numerical arrays.
9. Normalise embeddings where required.
10. Save embeddings in the database.
11. Associate each embedding with the corresponding person or report.

Use PyTorch.

Do not train a deep learning model from scratch unless explicitly required.

Use inference mode for prediction.

Handle unavailable model weights and model-loading failures properly.

Create:

POST /api/face/extract-embedding

The API should return:

- Processing status.
- Embedding dimension.
- Quality status.
- Error information if extraction fails.

Do not expose raw embeddings to unauthorised users.

## PHASE 8 – INTELLIGENT FACE MATCHING

Implement the actual facial matching engine.

Create:

backend/app/ml/face_matching.py

Workflow:

1. Receive found-person report ID.
2. Retrieve the processed facial embedding.
3. Retrieve eligible missing-person embeddings.
4. Compare the embeddings.
5. Calculate Cosine Similarity.
6. Calculate Euclidean Distance where useful.
7. Apply a validated matching threshold.
8. Rank candidate matches.
9. Save candidate results.
10. Return the possible matches.

Cosine Similarity formula:

similarity = dot(A, B) / (norm(A) * norm(B))

Requirements:

- Compare only valid embeddings.
- Avoid duplicate match records.
- Support multiple candidate matches.
- Sort potential matches by similarity.
- Handle no-match situations.
- Store model version and threshold used.
- Maintain a configurable threshold.
- Do not treat similarity scores as identity probabilities.

Use a validation dataset to select a suitable operating threshold.

Do not arbitrarily assume that 80%, 90%, or 95% means a confirmed identity.

Create:

POST /api/matching/process/{report_id}

GET /api/matching/results/{report_id}

Return:

- Candidate ID.
- Similarity score.
- Matching status.
- Quality warnings.
- Processing status.

The volunteer must not receive private family details at this stage.

IMPORTANT:

A facial similarity result must always be labelled as a potential match, never as confirmed identity.

## PHASE 9 – FAMILY VERIFICATION SYSTEM

Implement family verification.

When the AI finds a potential match:

1. Create a match record.
2. Notify the relevant family account.
3. Display the candidate result in the family dashboard.
4. Show the uploaded photograph and the registered missing-person photograph with appropriate access controls.
5. Display similarity score and image-quality warnings.
6. Allow the family to approve or reject the potential match.

Family actions:

APPROVE MATCH:

- Verify that the family is authorised to review the record.
- Update verification status.
- Save approval timestamp.
- Notify the authorised volunteer.
- Release only the explicitly permitted contact and coordination information.
- Record the access event.

REJECT MATCH:

- Update verification status.
- Save rejection timestamp.
- Record rejection feedback.
- Notify the volunteer that the candidate was rejected.
- Add the event to False Match History.

Do not automatically release private information when a match is generated.

Implement audit logging for all verification actions.

## PHASE 10 – NOTIFICATION SYSTEM

Implement email notifications.

Notification events:

1. New potential match found.
2. Family verification required.
3. Match approved.
4. Match rejected.
5. New volunteer report received.
6. Volunteer account approved.
7. OTP verification.
8. Important account updates.

Use SMTP.

Create reusable notification services.

Requirements:

- Email templates.
- Proper subject lines.
- Error handling.
- Notification status tracking.
- Notification history.
- Retry handling for temporary failures.

Never include unnecessary sensitive personal information in notification emails.

Use secure in-app links requiring authentication.

## PHASE 11 – FALSE MATCH HISTORY AND FEEDBACK ANALYSIS

This is one of the most important modules of the project.

Create:

backend/app/services/false_match_service.py

Create the False Match History page.

Store:

- Match ID.
- Found Report ID.
- Candidate ID.
- Similarity Score.
- Verification Status.
- Rejection Reason.
- Image Quality.
- Timestamp.
- Feedback.

Suggested rejection and review reasons:

1. Poor Lighting.
2. Blurred Image.
3. Face Angle Variation.
4. Low Resolution.
5. Different Facial Appearance.
6. Multiple Faces.
7. Incorrect Candidate.
8. Other.

Create a feedback analysis dashboard.

Display:

- Total Potential Matches.
- Approved Matches.
- Rejected Candidates.
- Pending Verification.
- Rejection Reason Distribution.
- Image Quality Issues.
- Monthly Matching Trends.
- Similarity Score Distribution.

Use Recharts.

Create:

1. Bar Chart – Rejected Matches by Reason.
2. Pie Chart – Feedback Distribution.
3. Line Chart – Monthly Matching Activity.
4. Bar Chart – Match Approval and Rejection Trends.

IMPORTANT:

A family-rejected match must be recorded as a rejected candidate. Do not automatically classify it as a confirmed false positive.

Where independently labelled ground-truth data is available, calculate:

- True Positive.
- False Positive.
- True Negative.
- False Negative.
- Precision.
- Recall.
- F1 Score.
- False Acceptance Rate.
- False Rejection Rate.

Use these metrics to evaluate model performance.

Feedback analysis should identify possible patterns and support future model evaluation. Do not automatically retrain the model using unverified family feedback.

## PHASE 12 – ADMIN DASHBOARD AND ANALYTICS

Complete the admin dashboard.

Dashboard cards:

- Total Registered Families.
- Total Authorised Volunteers.
- Total Missing Persons.
- Total Found Reports.
- Potential Matches.
- Approved Matches.
- Rejected Candidates.
- Pending Verification.

Charts:

- Monthly Missing Person Registrations.
- Found Person Reports.
- Matching Activity.
- Approved vs Rejected Candidates.
- False Match Feedback Distribution.
- Image Quality Issue Distribution.

Admin tables:

- Recent Missing Persons.
- Recent Found Reports.
- Recent Matching Results.
- Recent Volunteer Registrations.
- Recent Rejected Matches.

Implement:

- Search.
- Filters.
- Pagination.
- Date range filtering.
- Status filtering.
- CSV report export.

All statistics must come from actual database records.

## PHASE 13 – SECURITY AND PRIVACY

Implement complete application security.

Requirements:

1. Password hashing.
2. JWT authentication.
3. OTP verification.
4. Role-based access control.
5. Input validation.
6. Secure image uploads.
7. File type validation.
8. File size restrictions.
9. Secure image storage.
10. Rate limiting.
11. CORS configuration.
12. SQL injection protection.
13. Access-control checks.
14. Audit logging.
15. Secure error responses.
16. Environment variable management.
17. Data retention policies.
18. Account deletion workflow.
19. Consent and lawful processing records.

Protect biometric data as sensitive personal information.

Restrict access to face embeddings.

Do not expose private records through frontend state, public API responses, or predictable image URLs.

Ensure volunteers can only access the minimum information needed for their assigned reports.

Implement a retention and deletion policy for found-person images and associated embeddings.

## PHASE 14 – FRONTEND AND BACKEND INTEGRATION

Connect all frontend pages with actual backend APIs.

Requirements:

- Axios API configuration.
- Authentication context.
- Protected routes.
- Role-based navigation.
- Form submissions.
- Image uploads.
- API error handling.
- Loading indicators.
- Toast notifications.
- Dashboard data integration.
- Notification integration.
- Match status updates.
- Family verification integration.
- False match analytics integration.

Remove all temporary mock data from functional pages.

Make sure that every button performs its intended action.

Test all three user roles independently.

## PHASE 15 – TESTING AND BUG FIXING

Perform complete testing.

Frontend testing:

- Login.
- Registration.
- Navigation.
- Forms.
- Image uploads.
- Dashboard rendering.
- Responsive layouts.
- Role-based access.

Backend testing:

- API endpoints.
- Database operations.
- Authentication.
- OTP verification.
- Image validation.
- Face detection.
- Embedding extraction.
- Similarity matching.
- Family approval.
- Family rejection.
- Notifications.
- Feedback storage.

Deep Learning testing:

- Face detection accuracy.
- Face embedding consistency.
- Matching performance.
- Threshold evaluation.
- False acceptance analysis.
- False rejection analysis.
- Poor-quality image handling.

Security testing:

- Unauthorised API access.
- Invalid JWT.
- Expired OTP.
- Wrong user role.
- Access to another family's records.
- Unauthorised image access.
- Unauthorised personal information access.

Fix all errors before completing the project.

## PHASE 16 – FINAL PROJECT COMPLETION

Complete the application.

Requirements:

1. Finalise frontend.
2. Finalise backend.
3. Finalise database.
4. Verify AI integration.
5. Verify notifications.
6. Verify all user roles.
7. Verify all workflows.
8. Remove unnecessary code.
9. Remove unused dependencies.
10. Create README.md.
11. Create installation instructions.
12. Create environment variable documentation.
13. Create API documentation.
14. Create database schema documentation.
15. Create project architecture documentation.

Create a final project report containing:

- Abstract.
- Introduction.
- Problem Statement.
- Existing System.
- Proposed System.
- Objectives.
- Literature Review.
- System Architecture.
- Module Description.
- Technology Stack.
- Algorithms.
- Database Design.
- Implementation.
- Testing.
- Results.
- Limitations.
- Future Enhancements.
- Conclusion.
- References.

---

# 7. IMPORTANT FUNCTIONAL REQUIREMENTS

The complete system must follow these workflows.

WORKFLOW 1: FAMILY REGISTRATION

Family Registration
→ Login
→ Register Missing Person
→ Upload Photograph
→ MTCNN Face Detection
→ FaceNet Embedding Extraction
→ Save Missing Person Record

WORKFLOW 2: VOLUNTEER IDENTIFICATION

Volunteer Login
→ OTP Verification
→ Volunteer Dashboard
→ Upload Found Person Photograph
→ MTCNN Face Detection
→ FaceNet Feature Extraction
→ Cosine Similarity
→ Potential Match Results
→ Notify Family

WORKFLOW 3: FAMILY VERIFICATION

Family Notification
→ Family Login
→ View Potential Match
→ Review Photographs
→ Approve or Reject
→ Update Match Status
→ Notify Volunteer
→ Release Permitted Information Only After Approval

WORKFLOW 4: FALSE MATCH ANALYSIS

Rejected Candidate
→ Store Match Record
→ Collect Rejection Feedback
→ Store Possible Reason
→ Update False Match History
→ Analyse Feedback
→ Generate Dashboard Charts
→ Evaluate Model Performance Using Verified Labels

---

# 8. DEVELOPMENT RULES FOR THE AI IDE

Follow these rules throughout the project.

RULE 1:

Before writing code, inspect the complete project directory.

RULE 2:

Never overwrite existing working files without checking their contents.

RULE 3:

Do not skip phases.

RULE 4:

Do not implement all phases simultaneously.

RULE 5:

Use clean, reusable, maintainable code.

RULE 6:

Use proper folder structures.

RULE 7:

Do not hardcode API URLs, passwords, OTPs, or SMTP credentials.

RULE 8:

Use .env files for sensitive configuration.

RULE 9:

Create reusable frontend components.

RULE 10:

Use proper Python exception handling.

RULE 11:

Use TypeScript types and interfaces.

RULE 12:

Connect the frontend and backend properly.

RULE 13:

Do not use random facial similarity scores or simulated AI results in the final working application.

RULE 14:

If the Deep Learning model cannot load, show an appropriate error instead of generating fake matching results.

RULE 15:

Do not automatically confirm someone's identity.

RULE 16:

Keep all private information protected until the required family verification and authorisation checks are completed.

RULE 17:

After every phase, run the relevant tests and report the results.

RULE 18:

If a dependency or model implementation is incompatible, explain the issue and select a compatible alternative without changing the overall architecture unnecessarily.

RULE 19:

Do not proceed if a critical test fails.

RULE 20:

Maintain a DEVELOPMENT_PROGRESS.md file and update completed phases, outstanding tasks, test results, and known limitations.

---

# 9. EXPECTED FINAL OUTPUT

At the end of development, I expect a complete working application with:

- Professional FaceTrace landing page.
- Family registration and login.
- Volunteer registration and OTP authentication.
- Admin dashboard.
- Missing-person registration.
- Found-person image upload.
- MTCNN face detection.
- FaceNet feature extraction.
- Actual facial embedding comparison.
- Cosine similarity matching.
- Potential match notifications.
- Family approval and rejection.
- Controlled information sharing.
- False Match History.
- Feedback Analysis.
- Analytics dashboard.
- Secure database.
- Role-based access control.
- Complete frontend/backend integration.
- Testing and documentation.

The application must be functional, responsive, and suitable for a final-year academic project demonstration.

---

# 10. START DEVELOPMENT NOW

Start with PHASE 1 only.

First:

1. Analyse all project requirements.
2. Create the project directory structure.
3. Initialise the frontend.
4. Initialise the backend.
5. Install the required dependencies.
6. Configure frontend and backend communication.
7. Create the initial README.md.
8. Run both development servers.
9. Test the health-check endpoint.

After completing Phase 1:

- List all files created.
- Explain the implementation.
- Show the commands required to run the project.
- Report test results.
- Mention any issues.

Then STOP and wait for my instruction:

"PROCEED TO PHASE 2"

Continue in the same manner for every subsequent phase.

Do not skip ahead.

**Final instruction: Build FaceTrace as a real, functional, privacy-focused AI-powered missing-person identification application, not merely a frontend demo or static dashboard.**