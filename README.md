Here’s a clean, professional **README.md** written specifically for your **MCQ Test Portal Frontend (Next.js + TypeScript)** project — it’s formatted like a real open-source project README on GitHub:

---

# 🧠 MCQ Test Portal – Frontend

This is the **frontend** for the **AI-powered MCQ Test Portal**, designed to handle thousands of simultaneous test takers with secure, rule-enforced environments.
It is built using **Next.js (TypeScript)**, **Tailwind CSS**, and integrates seamlessly with the backend (Node.js or Django) and PostgreSQL database.

---

## 🚀 Features

### 🎓 Test Experience

* Take **multiple-choice tests** with multiple correct answers.
* Enforced **rules & restrictions** for online integrity:

  * Tab-switch and refresh detection
  * Full-screen enforcement / popup test window
  * Violation warnings and auto-submit after repeated rule breaks
  * Timer and attempt-limit per test

### 🧭 Modular Pages

* **Assignment page** – test start & instructions
* **Quiz page** – question rendering, timer, and rule tracking
* **Result page** – score summary with review option
* **Privacy Policy, How-This-Test-Works, Device-Not-Supported** pages
* **Not-Found (404)** page with clean fallback UI

### ⚙️ Core Hooks & Modules

* Centralized **rule hooks** (`/src/app/hooks`) for browser restrictions
* Configurable **rule system** via `rules.config.ts`
* Reusable **test window handler** to open maximized, non-resizable windows
* Local progress auto-save via **Web Workers** for offline protection

---

## 🧩 Tech Stack

| Layer            | Technology                                       |
| ---------------- | ------------------------------------------------ |
| Framework        | **Next.js 14 (App Router)**                      |
| Language         | **TypeScript**                                   |
| Styling          | **Tailwind CSS**                                 |
| State Management | Redux                                            |
| API Integration  | REST (fetch/axios)                               | 
| Build Tool       | Docker compatible                                |
| Package Manager  | npm                                              |

---

## 📁 Project Structure

```
src/
  ├── app/
  │   ├── assignment/             # Test assignment page
  │   ├── quiz/                   # Main test page
  │   ├── result/                 # Results & score summary
  │   ├── how-this-test-works/    # Rules and instructions
  │   ├── privacy-policy/         # Privacy page
  │   ├── not-found/              # 404 page
  │   ├── device-not-supported/   # Device check page
  │   ├── hooks/                  # Custom rule hooks
  │   ├── workers/                # Background web workers
  │   ├── page.tsx                # Entry point
  │   └── layout.tsx              # Global layout
  └── public/
      └── autoSaveWorker.js
```

---

## ⚡️ Getting Started

### 1️⃣ Clone the Repository

```bash
git clone git@github.com:swapthakre/crack-that-test.git
cd mcq-frontend
```

### 2️⃣ Install Dependencies

```bash
npm install
```

### 3️⃣ Run Development Server

```bash
npm run dev
```

Visit **[http://localhost:3000](http://localhost:3000)**

---

## 🔐 Environment Variables

Create a `.env.local` file in the root directory:

```
NEXT_PUBLIC_API_BASE_URL=https://api.example.com
NEXT_PUBLIC_APP_NAME=MCQ Test Portal
```

---

## 🧰 Scripts

| Command         | Description                    |
| --------------- | ------------------------------ |
| `npm run dev`   | Start local development server |
| `npm run build` | Build production bundle        |
| `npm run start` | Run built production app       |
| `npm run lint`  | Run ESLint checks              |

---

## 🧱 Deployment

You can deploy on:

* **Vercel** (recommended for Next.js)
* **Docker** (via your `docker-compose.dev.yml`)
* Any **Linux server** with Node.js 18+

---

## 🧠 Future Enhancements

* Integrate AI-based **cheating detection**
* Add **company dashboards** for test analytics
* Enable **Excel/CSV upload** for question banks
* Support **real-time proctoring** via webcam/mic AI

---

## 👨‍💻 Author

**Swapnil Thakre**
🧠 Passionate about AI, education, and automation.


