import os
import pathlib

# Must be set before the app is imported: isolated test DB, demo mode (no API cost)
TEST_DB = pathlib.Path(__file__).parent / "test_fitgpt.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"
os.environ["OPENAI_API_KEY"] = ""
os.environ["JWT_SECRET"] = "test-secret"
os.environ["AUTH_RATE_PER_MIN"] = "1000"
os.environ["AI_RATE_PER_MIN"] = "1000"
os.environ["REVENUECAT_WEBHOOK_SECRET"] = "rc-test-secret"
os.environ["STATIC_DIR"] = str(pathlib.Path(__file__).parent / "no-static")

import pytest  # noqa: E402


@pytest.fixture(scope="session")
def client():
    from fastapi.testclient import TestClient

    from app.main import app

    TEST_DB.unlink(missing_ok=True)
    with TestClient(app) as c:
        yield c
    TEST_DB.unlink(missing_ok=True)
