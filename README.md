# ROUTEWISE COMMUTE
### Urban Shared-Transit Route & Fare Guide

**Course:** CS3139 – Web Technology  
**Institution:** Academic City University

---

## 1. Project Overview

RouteWise Commute is a web-based urban shared-transit route and fare guide designed to help commuters find useful information about public and shared transportation routes in Accra, Ghana.

The platform allows commuters to search for available routes, compare typical fares, view estimated travel times, save favourite routes, report traffic delays, and access safety information.

It also provides an administrator dashboard where administrators can review submitted routes, approve or reject route information, manage safety guides, monitor delay reports, and view platform analytics.

The system aims to make commuting information more accessible, organised, and reliable.

## 2. Project Objectives

The main objectives of RouteWise Commute are to:

- Help commuters find available shared-transit routes.
- Provide information about typical transport fares and estimated travel times.
- Allow registered users to submit new routes for verification.
- Allow commuters to save and manage their favourite routes.
- Enable users to report traffic delays and road conditions.
- Provide useful transportation safety guides.
- Allow administrators to manage routes, reports, and safety information.
- Improve access to organised transportation information.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| HTML | Structure of the frontend |
| CSS | Styling and responsive design |
| JavaScript | Frontend functionality and API communication |
| Node.js | Backend runtime environment |
| Express.js | Backend framework and API development |
| PostgreSQL | Relational database |
| pg | PostgreSQL database connection |
| bcrypt | Password hashing |
| JSON Web Token (JWT) | User authentication |
| dotenv | Environment variable management |
| cors | Cross-Origin Resource Sharing |
| Git and GitHub | Version control and source-code hosting |
| Render | Backend and database deployment |
| GitHub Pages | Frontend deployment |

## 4. System Architecture

RouteWise Commute follows a client-server architecture.

The frontend is developed using HTML, CSS, and JavaScript. It communicates with the backend through HTTP requests to the REST API.

The backend is developed using Node.js and Express.js. It processes requests, performs authentication and authorisation checks, and communicates with the PostgreSQL database.

PostgreSQL stores user accounts, routes, favourites, delay reports, and safety guides.

**System workflow:**

1. A commuter accesses the RouteWise Commute website.
2. The frontend sends requests to the backend API.
3. The backend processes the request and communicates with PostgreSQL.
4. The database returns the requested information.
5. The backend sends a response to the frontend.
6. The frontend displays the information to the user.

## 5. Database Design

The project uses PostgreSQL as its relational database management system.

The database consists of six tables:

### 5.1 Users Table

Stores registered user and administrator information.

- `user_id` – Primary key.
- `full_name` – User's full name.
- `email` – Unique email address.
- `password` – Hashed password.
- `home_area` – User's home area.
- `work_area` – User's work area.
- `role` – User role.
- `created_at` – Account creation date.

### 5.2 Routes Table

Stores transportation route information.

- `route_id` – Primary key.
- `origin` – Starting location.
- `destination` – Destination.
- `transport_mode` – Type of transportation.
- `typical_fare` – Estimated fare.
- `travel_time` – Estimated journey time.
- `peak_hour_note` – Traffic information.
- `status` – Route approval status.
- `submitted_by` – User who submitted the route.
- `created_at` – Date the route was created.

Routes submitted by users are initially assigned a **Pending** status. Administrators review and approve submitted routes before they become publicly available.

### 5.3 Favorites Table

Stores routes saved by users.

- `favorite_id` – Primary key.
- `user_id` – References the users table.
- `route_id` – References the routes table.
- `saved_at` – Date the route was saved.

A unique constraint prevents a user from saving the same route more than once.

### 5.4 Delay Reports Table

Stores commuter reports about traffic conditions and delays.

- `report_id` – Primary key.
- `user_id` – References the users table.
- `route_id` – References the routes table.
- `condition` – Reported traffic condition.
- `description` – Additional information.
- `status` – Report verification status.
- `reported_at` – Date the report was submitted.

Each delay report must be associated with an existing route. Users identify the route using its unique `route_id`, ensuring that the report relates to the correct journey.

### 5.5 Safety Guides Table

Stores transportation safety information created by administrators.

- `guide_id` – Primary key.
- `title` – Safety guide title.
- `category` – Safety guide category.
- `content` – Safety information.
- `created_by` – Administrator who created the guide.
- `created_at` – Creation date.
- `updated_at` – Last update date.

### 5.6 Safety Guide Favorites Table

Stores safety guides bookmarked by users.

- `favorite_id` – Primary key.
- `user_id` – References the users table.
- `guide_id` – References the safety guides table.
- `saved_at` – Date the guide was bookmarked.

## 6. Main System Features

### 6.1 User Registration and Login

- Users can create accounts using their details.
- Passwords are hashed using bcrypt before being stored.
- Registered users can log in using their email and password.
- JSON Web Tokens (JWT) are used to authenticate users.
- Users can update their profile information.
- Users can log out of the application.

### 6.2 Route Search

- Users can search for transportation routes.
- Routes can be filtered by origin, destination, and transport mode.
- Users can filter routes using minimum and maximum fares.
- Route information includes typical fares, estimated travel times, and peak-hour notes.
- Only administrator-approved routes are displayed publicly.

**Note:** Routes are not automatically displayed when the website first opens. Users must select the **Search Routes** button to retrieve available routes. The frontend then sends a request to the backend to retrieve approved routes.

### 6.3 Route Submission and Management

- Authenticated users can submit new transportation routes.
- Submitted routes are assigned a Pending status.
- Administrators can view pending route submissions.
- Administrators can approve, edit, and delete routes.
- Approved routes become available to commuters through the public route search feature.

### 6.4 Favourite Routes

- Registered users can save routes as favourites.
- Users can view their saved routes.
- Users can remove routes from their favourites.

### 6.5 Traffic Delay Reporting

- Registered users can submit traffic delay reports.
- Each report must reference an existing route using its `route_id`.
- Users can provide the traffic condition and an additional description.
- Reports are initially assigned an Unverified status.
- Administrators can review and flag reports.

### 6.6 Safety Guides

- Commuters can view available transportation safety guides.
- Administrators can create, edit, and delete safety guides.
- Registered users can bookmark safety guides.
- Users can view and remove their bookmarked guides.

### 6.7 Administrator Dashboard

The administrator dashboard provides access to administrative functions, including:

- Viewing pending route submissions.
- Approving submitted routes.
- Editing and deleting routes.
- Reviewing and flagging delay reports.
- Creating, editing, and deleting safety guides.
- Viewing platform analytics.

### 6.8 Authentication and Authorisation

The system uses JWT authentication to protect restricted endpoints.

Passwords are hashed using bcrypt instead of being stored as plain text.

The system uses role-based access control to distinguish between ordinary users and administrators.

- Public visitors can browse approved routes and view safety guides.
- Registered users can submit routes, save favourites, update their profiles, and report delays.
- Administrators have access to protected management functions.

Public registration assigns the ordinary user role. Administrator accounts are created separately using the `createadmin.js` script.

## 7. Administrator Login Details

The following administrator credentials are provided for the lecturer to access the administrator dashboard during project assessment.

- **Email/Username:** adeolaalameen77@gmail.com
- **Password:** Password123!

The administrator account provides access to restricted features, including route approval, route management, delay-report management, safety-guide management, and platform analytics.

## 8. Project Folder Structure

```text
Web Technology Final Exam/
│
├── .github/
│   └── workflows/
│       └── deploy.yml
│
├── backend/
│   ├── index.js
│   ├── db.js
│   ├── createadmin.js
│   ├── package.json
│   ├── package-lock.json
│   └── .gitignore
│
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── script.js
│
└── .gitignore
```

### Folder and File Descriptions

- **frontend/** – Contains the user interface files.
- **index.html** – Defines the structure and content of the website.
- **styles.css** – Contains the website styling and responsive layout.
- **script.js** – Handles frontend interactions and communication with the backend API.
- **backend/** – Contains the server-side application.
- **index.js** – Contains the Express server, API endpoints, authentication, and application logic.
- **db.js** – Establishes the PostgreSQL database connection.
- **createadmin.js** – Used to create the administrator account.
- **package.json** – Contains backend project dependencies and configuration.
- **.github/workflows/deploy.yml** – Automates frontend deployment to GitHub Pages.
- **.gitignore** – Prevents sensitive and unnecessary files, such as `.env` and `node_modules`, from being committed to GitHub.

## 9. API Endpoints

The backend exposes REST API endpoints for the application's functionality.

### 9.1 Authentication and Profile

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/register` | Register a new user |
| POST | `/api/login` | Authenticate a user |
| PUT | `/api/profile` | Update user profile |

### 9.2 Route Management

| HTTP Method | Endpoint | Description |
|---|---|---|
| GET | `/api/routes` | Retrieve approved routes |
| POST | `/api/routes` | Submit a new route |
| GET | `/api/admin/routes` | Retrieve pending routes |
| PUT | `/api/admin/routes/:id/approve` | Approve a route |
| PUT | `/api/admin/routes/:id` | Edit a route |
| DELETE | `/api/admin/routes/:id` | Delete a route |

### 9.3 Favourite Routes

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/favorites` | Add a route to favourites |
| GET | `/api/favorites` | Retrieve favourite routes |
| DELETE | `/api/favorites/:routeId` | Remove a favourite route |

### 9.4 Delay Reports

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/delay-reports` | Submit a delay report |
| GET | `/api/delay-reports` | Retrieve delay reports |
| PUT | `/api/admin/delay-reports/:id/flag` | Flag a delay report |

### 9.5 Safety Guides

| HTTP Method | Endpoint | Description |
|---|---|---|
| GET | `/api/safety-guides` | Retrieve safety guides |
| POST | `/api/admin/safety-guides` | Create a safety guide |
| PUT | `/api/admin/safety-guides/:id` | Update a safety guide |
| DELETE | `/api/admin/safety-guides/:id` | Delete a safety guide |

### 9.6 Safety Guide Favourites

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/safety-guides/favorites` | Bookmark a safety guide |
| GET | `/api/safety-guides/favorites` | Retrieve bookmarked guides |
| DELETE | `/api/safety-guides/favorites/:guideId` | Remove a bookmarked guide |

### 9.7 Analytics

| HTTP Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/analytics` | Retrieve administrator analytics |

**Note:** Endpoints marked with `/api/admin/` require administrator authentication. Other protected endpoints require an authenticated user.

## 10. Installation and Local Setup

To run RouteWise Commute locally, follow these steps.

### Prerequisites

Install the following:

- Node.js and npm.
- PostgreSQL.
- A code editor such as Visual Studio Code.
- A web browser.

### Step 1: Clone the Repository

```bash
git clone https://github.com/adenifie2006/RouteWise-Commute.git
```

Open the project folder in Visual Studio Code.

### Step 2: Install Backend Dependencies

Open the terminal in Visual Studio Code and navigate to the backend folder:

```bash
cd backend
```

Install the required packages:

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file inside the backend folder.

Add the following environment variables:

```env
DATABASE_URL=your_postgresql_connection_string
PORT=3003
JWT_SECRET=your_secret_key
```

Replace the example values with your actual PostgreSQL connection string and a secure JWT secret.

The `.env` file should not be uploaded to GitHub.

### Step 4: Set Up the Database

Create a PostgreSQL database and execute the SQL statements for the six tables described in the Database Design section.

Ensure that the database connection details in the `.env` file are correct.

### Step 5: Create the Administrator Account

Use the `createadmin.js` script to create the administrator account.

Ensure the environment variables are configured before running the script.

### Step 6: Start the Backend Server

From the backend directory, run:

```bash
node index.js
```

The backend server will run locally on port 3003 unless another port is configured.

### Step 7: Open the Frontend

Open `frontend/index.html` using a local development server, such as the Live Server extension in Visual Studio Code.

For local development, ensure that the API URL in `frontend/script.js` points to:

```javascript
const API_URL = 'http://localhost:3003';
```

For the deployed website, use the deployed backend URL.

## 11. Testing

The backend API endpoints were tested using Thunder Client in Visual Studio Code.

Testing covered the following areas:

- User registration and login.
- Password hashing and authentication.
- User profile updates.
- Retrieving approved routes.
- Submitting routes.
- Administrator route approval, editing, and deletion.
- Adding, retrieving, and removing favourite routes.
- Submitting and retrieving delay reports.
- Administrator delay-report management.
- Creating, retrieving, updating, and deleting safety guides.
- Adding, retrieving, and removing safety guide bookmarks.
- Retrieving administrator analytics.
- Checking access restrictions for protected endpoints.

The frontend was also tested to confirm that it communicates with the deployed backend and displays the retrieved information.

## 12. Deployment

The application is deployed using GitHub Pages and Render.

### Frontend Deployment

The frontend is hosted on GitHub Pages.

**Live Website:**  
https://adeniife2006.github.io/RouteWise-Commute/

### Backend Deployment

The backend API is hosted on Render.

**Backend URL:**  
https://routewise-commute-kgn2.onrender.com

### Database Deployment

The PostgreSQL database is hosted on Render.

The backend connects to the hosted database through the `DATABASE_URL` environment variable configured in Render.

### Automated Deployment

GitHub Actions is used to automate frontend deployment.

Whenever changes are pushed to the main branch, the workflow in `.github/workflows/deploy.yml` runs and deploys the frontend to GitHub Pages.

## 13. AI Accountability and Attribution Log

AI tools were used as supporting resources during the development of RouteWise Commute.

They assisted with:

- Understanding backend development concepts.
- Explaining Express.js routes and HTTP methods.
- Identifying and resolving programming errors.
- Understanding database relationships and SQL queries.
- Improving the organisation and documentation of the project.
- Understanding authentication and authorisation.

The project implementation, testing, debugging, and integration were carried out by the student. AI assistance was used as a learning and development aid, and generated suggestions were reviewed and tested before being incorporated into the project.

## 14. Project Reflection

Developing RouteWise Commute provided practical experience in full-stack web development.

The project helped strengthen understanding of frontend and backend communication, REST API development, database design, SQL queries, authentication, authorisation, and deployment.

One of the major challenges was connecting the Express.js backend to the PostgreSQL database and ensuring that API endpoints returned the correct responses.

Another challenge involved implementing JWT authentication and role-based access control to ensure that ordinary users and administrators had the correct permissions.

Testing the endpoints using Thunder Client helped identify errors and verify that the backend functionality worked as expected.

Deploying the frontend through GitHub Pages and the backend through Render also provided practical experience with hosting and deployment workflows.

Overall, the project improved my understanding of how different components of a web application work together to provide a functional system.

## 15. Conclusion

RouteWise Commute provides a centralised platform for accessing shared-transit route information, typical fares, estimated travel times, traffic reports, and transportation safety guides.

By combining commuter features with administrator management functionality, the system demonstrates the practical application of full-stack web development technologies.

The project also provides a foundation for future improvements, such as interactive maps, automatic fare updates, real-time traffic information, and improved route selection when submitting delay reports.

---

**Developed as part of the CS3139 Web Technology course at Academic City University.**

GitHub Repository:  
https://github.com/adeniife2006/RouteWise-Commute/settings/pages

Live Application:
https://adeniife2006.github.io/RouteWise-Commute/
