# Omnimate Rename — Human Presets Engine

A lightweight and human-friendly batch file renaming system built using Node.js, Express.js, and MongoDB.

The application allows users to upload files, choose predefined rename templates, preview renamed filenames safely, and confirm the rename operation with a single click.

---

# Project Objective

The purpose of this application is to simplify file organization using clean and readable naming formats instead of manually renaming files one by one.

This project was developed as part of the Omnimate Rename  Human Presets Engine task.



# Rename Templates

## 1. Photos Template

Automatically renames image files using current date and sequence number.

Example:

```txt
IMG_1234.png
↓
Photo_2026-05-24_001.png
```

---

## 2. Receipts Template

Automatically renames receipt or bill files.

Example:

```txt
bill.pdf
↓
Receipt_2026-05-24_001.pdf
```

---

## 3. Downloads Template

Automatically renames downloaded files using topic-based naming.

Example:

```txt
notes.pdf
↓
Download_Backend_001.pdf
```

---

# Tech Stack

## Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- Multer
- Node.js File System (fs)

## Frontend

- HTML
- CSS
- Vanilla JavaScript

---

# Project Architecture

```txt
Frontend
   ↓
API Routes
   ↓
Controllers
   ↓
Services
   ↓
MongoDB + File System
```

---


```txt
omnimate-rename-engine/
│
├── config/
│   └── db.js
│
├── controllers/
│   └── file.controller.js
│
├── middlewares/
│   ├── errorHandler.js
│   └── upload.middleware.js
│
├── models/
│   └── file.model.js
│
├── public/
│   └── index.html
│
├── routes/
│   └── file.routes.js
│
├── services/
│   └── rename.service.js
│
├── uploads/
│
├── utils/
│   ├── date.util.js
│   └── fileName.util.js
│
├── .env
├── .env.example
├── package.json
├── README.md
└── server.js
```

---

# Installation

## Clone Project

```bash
git clone <repository_url>
```

---

## Install Dependencies

```bash
npm install
```





# Run Project

## Development Mode

```bash
npm run dev
```

---



# Open Application


http://localhost:3000
```

---

# API Routes

Base URL:

```txt
/api/files
```

---


# Route Summary

| Method | Route | Description |
|---|---|---|
| GET | `/api/files/templates` | Get available templates |
| POST | `/api/files/upload` | Upload files |
| POST | `/api/files/preview` | Preview renamed filenames |
| POST | `/api/files/rename` | Confirm and rename files |
| GET | `/api/files` | Get all uploaded files |


