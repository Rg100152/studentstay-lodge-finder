import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DATABASE_PATH = os.path.join(BASE_DIR, "database", "studentstay.db")
import os
SECRET_KEY = os.environ.get("SECRET_KEY", "studentstay-secret-key-change-me")