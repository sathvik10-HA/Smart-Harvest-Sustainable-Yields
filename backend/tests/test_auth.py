import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["status"] == "healthy"

def test_verify_auth_token():
    headers = {"Authorization": "Bearer mock_token"}
    response = client.get("/api/v1/auth/verify", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["userId"] == "dev_farmer_123"

def test_user_profile_crud():
    headers = {"Authorization": "Bearer mock_token"}
    
    # 1. Get profile
    res = client.get("/api/v1/users/me", headers=headers)
    assert res.status_code == 200
    
    # 2. Update language
    res_lang = client.patch("/api/v1/users/me/language", json={"preferredLanguage": "kn"}, headers=headers)
    assert res_lang.status_code == 200
    assert res_lang.json()["data"]["preferredLanguage"] == "kn"
