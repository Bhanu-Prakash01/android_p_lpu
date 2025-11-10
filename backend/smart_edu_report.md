Project Report: Student Innovation App

This document outlines the complete architecture, features, and design specifications for the "Student Innovation" mobile application, a smart education platform.



1. Project Overview

Title: Student Innovation



Concept: A mobile-first platform for Smart Education, enabling flexible, efficient, and personalized learning through digital content.



Objective: To create a robust system consisting of an Android user application and a Node.js backend server.



Core Stack:



User App: Android (Kotlin)



Server: Node.js (Express.js)



Database: SQLite



2. System Architecture: MVC

The project will strictly follow the Model-View-Controller (MVC) pattern for both the client and server to ensure separation of concerns and maintainability.



2.1 Android (Client) MVC Architecture

Model: Represents the data and business logic. This includes data classes (e.g., User, Course), a Repository to fetch data from the API, and the local SQLite database cache.



View: The UI layer. This consists of XML layouts, Activities, and Fragments that display data to the user and capture user input. The View's role is passive; it only shows what the Controller tells it to.



Controller: Acts as the intermediary. It receives user input from the View (e.g., a button click), processes it (by interacting with the Model), and updates the View. In modern Android development, ViewModels often assume this role.



2.2 Node.js (Server) MVC Architecture

Model: Defines the database schema and handles all database interactions. It directly manages data logic (e.g., creating, reading, updating, deleting records in SQLite).



View: Not applicable in the traditional sense for a REST API. The "view" is the JSON data sent back as the HTTP response.



Controller: Receives API requests from the client. It calls the necessary Model functions to interact with the database and sends the formatted JSON response back to the client. The routes file will direct requests to the appropriate controller function.



3. Core Features

User Authentication: Secure user registration and login (JWT-based).



Course Catalog: Browse a list of available courses with details like title, description, and instructor.



Course Enrollment: Users can enroll in and unenroll from courses.



Learning Modules: Courses are broken down into modules containing text, embedded videos, and quizzes.



Quiz System: Simple multiple-choice quizzes at the end of modules to test understanding.



Progress Tracking: Users can view their completion status for each enrolled course.



Personalized Dashboard: Shows enrolled courses and current progress.



4. Database Schema (SQLite)

Five primary tables are required:



users



id (INTEGER, PRIMARY KEY, AUTOINCREMENT)



email (TEXT, UNIQUE, NOT NULL)



password_hash (TEXT, NOT NULL)



full_name (TEXT)



created_at (TEXT, DEFAULT CURRENT_TIMESTAMP)



courses



id (INTEGER, PRIMARY KEY, AUTOINCREMENT)



title (TEXT, NOT NULL)



description (TEXT)



instructor (TEXT)



modules



id (INTEGER, PRIMARY KEY, AUTOINCREMENT)



course_id (INTEGER, FOREIGN KEY to courses.id)



title (TEXT, NOT NULL)



content_type (TEXT, 'text' or 'video')



content_data (TEXT, holds text or video URL)



quizzes



id (INTEGER, PRIMARY KEY, AUTOINCREMENT)



module_id (INTEGER, FOREIGN KEY to modules.id)



question (TEXT, NOT NULL)



options (TEXT, JSON array of strings, e.g., ["A", "B", "C"])



correct_option (INTEGER, index of the correct option)



user_progress



id (INTEGER, PRIMARY KEY, AUTOINCREMENT)



user_id (INTEGER, FOREIGN KEY to users.id)



module_id (INTEGER, FOREIGN KEY to modules.id)



status (TEXT, 'completed', DEFAULT 'not_started')



completed_at (TEXT)



5. REST API Endpoints (Node.js)

All endpoints should be prefixed with /api. Authentication is required for all endpoints except /register and /login.



Method Endpoint Description

POST /auth/register Register a new user.

POST /auth/login Log in a user, returns a JWT.

GET /courses Get a list of all available courses.

GET /courses/:id Get details for a specific course & its modules.

POST /courses/enroll Enroll the current user in a course.

GET /users/me/courses Get courses the current user is enrolled in.

GET /modules/:id/quiz Get the quiz for a specific module.

POST /progress/modules/:id Mark a module as complete for the user.

GET /users/me/progress Get the current user's progress for all courses.



Export to Sheets

6. UI/UX Design Rules

6.1 Color Palette

Primary: #0057FF (A strong, trustworthy blue for primary actions and highlights).



Secondary: #00C49A (A vibrant green for success states and progress indicators).



Background: #F5F7FA (A very light, off-white/grey for a clean, non-distracting background).



Text (Primary): #121212 (Near-black for high readability).



Text (Secondary): #6c757d (Grey for subtitles and less important text).



Error: #D32F2F (A standard red for error messages).



6.2 Typography

Font Family: Roboto (Clean, modern, and highly legible on mobile screens).



Headings: Roboto Medium, 20sp.



Subheadings/Titles: Roboto Regular, 16sp.



Body Text: Roboto Regular, 14sp.



6.3 UI Rules

Layout: Use a card-based layout for displaying courses and modules. This provides clear visual separation.



Spacing: Maintain a consistent 8dp grid for margins and padding to ensure visual rhythm.



Icons: Use Material Design Icons for consistency and clarity.



Stateful Buttons: Buttons should have clear visual states for default, pressed, and disabled.



Simplicity: Avoid clutter. Every element on the screen should serve a purpose. Provide clear visual feedback for all user interactions.