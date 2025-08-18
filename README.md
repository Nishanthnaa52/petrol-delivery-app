# Petrol Delivery App

This is a full-stack web application for a real-time petrol delivery service. Customers can request petrol delivery to their current location, and service providers can view and accept these requests. The application uses WebSockets for real-time communication between customers and providers.

## Features

-   **User Authentication:** Secure registration and login for customers and service providers.
-   **Real-time Order Tracking:** Customers and providers can see order status updates in real-time.
-   **Geolocation:** Uses the browser's geolocation to pinpoint the customer's location for delivery.
-   **Role-based Dashboards:** Separate dashboards for customers and service providers.
-   **Order Management:** Customers can place and cancel orders. Providers can accept and fulfill orders.

## Tech Stack

-   **Frontend:** React, Vite, Tailwind CSS, Leaflet (for maps), Socket.IO Client
-   **Backend:** Node.js, Express.js, Sequelize (MySQL), Socket.IO
-   **Database:** MySQL

## Prerequisites

-   [Node.js](https://nodejs.org/) (v14 or later)
-   [MySQL](https://www.mysql.com/)

## Getting Started

### 1. Clone the repository

```bash
git clone [<your-repository-url>](https://github.com/Nishanthnaa52/petrol-delivery-app.git)
cd petrol-delivery-app
```

### 2. Backend Setup

1.  **Navigate to the backend directory:**
    ```bash
    cd backend
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Set up the database:**
    -   Make sure you have MySQL installed and running.
    -   Create a new database for the application.

4.  **Create the environment file:**
    -   Create a `.env` file in the `backend` directory.
    -   Add the following environment variables, replacing the placeholder values with your actual database credentials:

    ```env
    DB_HOST=localhost
    DB_USER=your_mysql_user
    DB_PASSWORD=your_mysql_password
    DB_NAME=your_database_name
    JWT_SECRET=your_jwt_secret_key
    PORT=5000
    FRONTEND_URL=http://localhost:5173
    ```

5.  **Start the backend server:**
    ```bash
    node server.js
    ```
    The backend server will be running on `http://localhost:5000`.

### 3. Frontend Setup

1.  **Navigate to the frontend directory (from the root):**
    ```bash
    cd frontend
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Create the environment file:**
    -   Create a `.env` file in the `frontend` directory.
    -   Add the following environment variable:

    ```env
    VITE_API_URL=http://localhost:5000
    ```

4.  **Start the frontend development server:**
    ```bash
    npm run dev
    ```
    The frontend application will be running on `http://localhost:5173`.

### 4. Usage

-   Open your browser and navigate to `http://localhost:5173`.
-   Register a new account as either a "Customer" or a "Service Provider".
-   Log in to access the respective dashboards.
-   **Customers:** Can place new orders and see the status of their existing orders.
-   **Service Providers:** Can see pending orders, accept them, and mark them as delivered.

## Project Structure

```
petrol-delivery-app/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── orderController.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── Order.js
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.js
│   │   └── order.js
│   ├── .env
│   ├── package.json
│   └── server.js
└── frontend/
    ├── public/
    │   └── vite.svg
    ├── src/
    │   ├── assets/
    │   │   └── react.svg
    │   ├── pages/
    │   │   ├── CustomerDashboard.jsx
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   └── ServiceProviderDashboard.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env
    ├── index.html
    └── package.json
```
