import io
import pytest
from PIL import Image
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
headers = {"Authorization": "Bearer mock_token"}

def create_synthetic_leaf_image() -> bytes:
    # Create 224x224 green image simulating foliage
    img = Image.new("RGB", (224, 224), color=(34, 139, 34))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()

def test_disease_detection_pipeline():
    img_bytes = create_synthetic_leaf_image()
    files = {"image": ("leaf.jpg", img_bytes, "image/jpeg")}
    data = {"cropType": "Tomato", "farmId": "farm_test_1"}

    res = client.post("/api/v1/disease/analyze", files=files, data=data, headers=headers)
    assert res.status_code == 200
    res_data = res.json()["data"]
    assert "prediction" in res_data
    assert "confidence" in res_data
    assert "severity" in res_data

def test_disease_history():
    res = client.get("/api/v1/disease/history", headers=headers)
    assert res.status_code == 200
    assert isinstance(res.json()["data"], list)
