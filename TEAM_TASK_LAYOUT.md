# My Bank Team Task Layout

This layout separates independent implementation areas so team members can work with minimal merge conflicts.

## Suggested team allocation

### 1. Backend foundation and authentication

Primary files:

- `backend/src/app.js`
- `backend/src/server.js`
- `backend/src/container.js`
- `backend/src/config/`
- `backend/src/middleware/`
- `backend/src/errors/`
- `backend/src/routes/authRoutes.js`

Owns:

- Express setup
- Environment and database startup
- Logging
- Security middleware
- Authentication route wiring
- Health endpoint

### 2. Backend authentication domain

Primary files:

- `backend/src/models/Customer.js`
- `backend/src/repositories/authRepository.js`
- `backend/src/services/authService.js`
- `backend/src/controllers/authController.js`
- `backend/src/validators/authValidator.js`
- `backend/src/seeds/customerSeed.js`

Owns:

- Customer model
- Password verification
- JWT creation and validation
- Login, logout, and current-user behavior
- Development seed data

### 3. Frontend application shell

Primary files:

- `frontend/src/App.jsx`
- `frontend/src/main.jsx`
- `frontend/src/app/store.js`
- `frontend/src/routes/`
- `frontend/src/layouts/`
- `frontend/src/components/`

Owns:

- Application bootstrap
- Redux provider
- Routing
- Protected-route behavior
- Header, sidebar, main layout
- Shared UI components

### 4. Frontend authentication

Primary files:

- `frontend/src/features/auth/`
- `frontend/src/api/axiosInstance.js`

Owns:

- Login form
- Session restoration
- Logout
- Authentication Redux state
- API error normalization

### 5. Account, beneficiary, and transfer feature teams

Primary files:

- `frontend/src/features/accounts/`
- `frontend/src/features/beneficiaries/`
- `frontend/src/features/transfers/`

Backend counterparts should use separate route, validator, controller, service, repository, and model files.

## Current implementation boundary

The current application has a complete authentication foundation and placeholders for:

- Account Summary
- Account Details
- Beneficiaries
- Fund Transfer

No team member should implement another feature inside an existing placeholder component. Create the feature folder and backend request flow first, then connect it to the placeholder route.

## Branch layout

- `main` — reviewed and integrated implementation
- `feature/backend-foundation`
- `feature/backend-auth`
- `feature/frontend-shell`
- `feature/frontend-auth`
- `feature/accounts`
- `feature/beneficiaries`
- `feature/transfers`

## Integration order

1. Backend foundation team completes startup and middleware.
2. Authentication domain team completes customer and auth APIs.
3. Frontend shell team completes routing and layout.
4. Frontend authentication team connects login and session restoration.
5. Feature teams integrate independently after authentication contracts are stable.

## Merge ownership rule

Prefer one primary owner per file. Shared files require review from both the frontend shell and affected feature owners:

- `frontend/src/app/store.js`
- `frontend/src/routes/AppRoutes.jsx`
- `frontend/src/layouts/MainLayout.jsx`
- `backend/src/app.js`
- `backend/src/container.js`

## API contract change rule

Before changing a route, response shape, cookie behavior, or Redux state shape, document the change in the relevant team handoff and coordinate the frontend and backend owners.
