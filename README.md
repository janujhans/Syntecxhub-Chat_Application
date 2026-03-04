Chatty ( Chat Application) :
This project is a full-stack chat application designed for real-time communication, featuring both private and group messaging capabilities. It includes robust user authentication, media sharing, and a responsive user interface.

Key Features:

User Authentication: Secure signup, login, and logout functionalities.
Real-time Messaging: Instant private and group chats using WebSockets.
Group Management: Create and manage group conversations.
Media Uploads: Share images and other media within chats.
User Profile Management: Update profile images.
Search Functionality: Easily find conversations and users.
Theme Toggle: Switch between light and dark themes.
Technologies Used:

Backend:
Node.js
Express.js (for API routes and controllers)
MongoDB (for database management)
Socket.IO (for real-time communication)
JWT (for token-based authentication)
Frontend:
React.js
Vite (for fast development server and build)
TailwindCSS (for styling)
Zustand (for state management)

Installation and Setup
Follow these steps to set up and run the Chat App on your local machine.

Prerequisites
Before you begin, ensure you have the following installed:

Node.js: (LTS version recommended)
npm (Node Package Manager): Usually comes with Node.js
MongoDB: A running instance of MongoDB, either locally or a cloud-hosted service (e.g., MongoDB Atlas).
1. Clone the Repository
   git clone <your-repository-url>
   cd Chat-App
2. Backend Setup
Navigate to the backend directory, install dependencies, and start the server.
   cd backend
   npm install
Environment Variables:
Create a .env file in the backend directory with the following variables:
PORT=5000
MONGO_DB_URI=<Your-MongoDB-Connection-String>
JWT_SECRET=<Your-JWT-Secret-Key>
NODE_ENV=development
Run the Backend:
 npm start
3. Frontend Setup
Open a new terminal, navigate to the frontend directory, install dependencies, and start the development server.
cd ../frontend
npm install
Run the Frontend:
npm run dev
The frontend development server will start, typically on http://localhost:5173. Open your browser and navigate to this URL to access the application.

