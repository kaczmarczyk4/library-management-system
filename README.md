# Library Management System

This project is a full-stack web application developed as an engineering thesis (Django + Django REST Framework, React, PostgreSQL).  

---

## Application Screenshots

### Library Overview
![Library](screenshots/library.png)

### Book Details
![Book Details](screenshots/book-details.png)

### Books Management
![Books Management](screenshots/books-management.png)

---

## Requirements

- Python 3.10+
- Node.js 22+
- pnpm
- PostgreSQL
- Docker + Docker Compose (optional)

---

## Backend Setup and Run

```bash
# create and activate virtual environment
python -m venv .venv
source .venv/bin/activate # Linux / macOS
.venv\Scripts\Activate.ps1 # Windows

# install dependencies
pip install -r requirements.txt

# database migrations and initial data
python manage.py migrate
python manage.py seed_db

# create admin user
python manage.py createsuperuser

# run backend server
python manage.py runserver
```

The backend server will be available at:  
`http://localhost:8000`

---

## Frontend Setup and Run

```bash
# install dependencies
pnpm install

# run frontend
pnpm dev
```

The frontend application will be available at:  
`http://localhost:5173`

---

## Environment Configuration

Backend environment variables are not included in the repository.  
A sample configuration file is provided as `.env.example`.  
The file should be copied to `.env` and configured.

---

## Testing

- **Backend**: `pytest`
- **Frontend**: `pnpm test:run`
