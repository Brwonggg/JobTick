"""
Initialize the database tables.
Run this script once to create all tables.
"""
from app.db.base import engine, Base
from app.models import User, Resume, Job, Application

print("Creating database tables...")
Base.metadata.create_all(bind=engine)
print("✅ Database tables created successfully!")
print("You can now run the server with: python app/main.py")
