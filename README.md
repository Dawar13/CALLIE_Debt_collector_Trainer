C.A.L.L.I.E.
Collections Agent Learning & Listening Intelligence Engine

AI-powered training simulator for debt collection agents

C.A.L.L.I.E. is a full-stack AI training platform that provides realistic borrower simulations, automatic call analysis, and personalized skill development for collection agents.
It functions like a flight simulator for debt collectors — allowing trainees to practice, improve, and receive feedback safely.

This repository contains:

A FastAPI backend for AI scoring, persona management, and transcript evaluation

A React + TypeScript frontend for the interactive training environment

Integration with VAPI voice personas, Gemini for call analysis, and Deepgram for transcription

 Features
 AI Personas

Realistic borrower personas (cooperative, angry, confused, financially struggling, etc.) designed to test empathy, compliance, de-escalation, and negotiation skills.

 Automated Call Scoring

Gemini evaluates transcripts on:

Empathy

Negotiation effectiveness

Compliance & professionalism

Call control

Opening & closing quality

Verification accuracy

Scores follow a weighted rubric (0–10 scale per category) and generate actionable coaching suggestions.

 Dashboard & Insights

The dashboard visualizes:

Session count

Average score

Compliance rate

Hours practiced

Skill trends (empathy, negotiation, compliance, call control)

Strengths & weaknesses

Progress over time

 Personalization & Roadmap

New trainees complete:

A behavioral assessment

A skill self-rating

A goals questionnaire

C.A.L.L.I.E. then generates a 14-day adaptive training plan with session difficulty progression.

 Voice & Text Simulation

Agents can practice:

Voice calls using VAPI personas

Chat sessions using persona-driven LLM behavior

Each session stores transcripts for review and scoring.

 Tech Stack
Frontend

React + TypeScript

Vite for local development

Recharts / custom SVG visualizations

Global UI theme based on Crimson-Black design system

Backend

FastAPI

Gemini API (Google Generative AI)

Deepgram for transcription (optional)

VAPI Python SDK for fetching call logs and persona management

Data Model

Persona catalog

Session logs

Transcript storage

Scoring history

Review & coaching entries

 Installation

Clone the repository:

git clone <your_repo_url>
cd callie

1. Install dependencies
make


This installs both Python and Node dependencies.

2. Start backend
make run-backend


Backend runs on http://localhost:8000

3. Start frontend
make run-frontend


Frontend runs on http://localhost:5173

 Environment Variables

Create a .env file at the project root with:

GEMINI_API_KEY=your_key_here
VAPI_PUBLIC_KEY=your_key_here
VAPI_PRIVATE_KEY=your_key_here
DEEPGRAM_API_KEY=your_key_here   # optional

 Project Structure
/
├── backend/
│   ├── api/
│   ├── models/
│   ├── services/
│   └── main.py
│
├── frontend/
│   ├── src/
│   ├── components/
│   └── pages/
│
└── README.md

 Usage Guide
1. Register as a trainee

Create an account and complete the onboarding assessment.

2. View your  training roadmap

A 14-day plan is generated based on skills, experience, and persona quiz outcomes.

3. Begin training

Choose a persona → select Voice Call or Chat Session → practice real conversations.

4. Upload or fetch transcript

After each session:

Upload a transcript manually,

or fetch it automatically from VAPI (if integrated).

5. Receive AI-generated evaluation

Gemini scores the call using the defined rubric and produces:

A detailed summary

Skill ratings

Compliance checks

Improvement suggestions

6. Track progress on the dashboard

All metrics update visually — trends, charts, strengths/weaknesses, and insights.


Pitch Deck / PPT:
https://drive.google.com/file/d/1UNrph0Wedh_y9olMwz17dQ10Wouh03Sy/view?usp=sharing

Authors & Contribution

This system was designed to modernize debt collection training using AI, simulation, and advanced analytics.

Contributions welcome — feel free to open issues or submit pull requests.