from fastapi.testclient import TestClient

from app.api.routes import chatbot
from app.main import app


client = TestClient(app)
headers = {"Authorization": "Bearer mock_token"}


def test_chatbot_returns_grounded_reply(monkeypatch):
    async def fake_llm(system_prompt, history, message):
        assert "FARM CONTEXT" in system_prompt
        assert "Hindi" in system_prompt
        return "धान के लिए सिंचाई का समय तय करें।", "test-model"

    monkeypatch.setattr(chatbot, "_call_llm", fake_llm)

    response = client.post(
        "/api/v1/chatbot/ask",
        headers=headers,
        json={
            "message": "When should I irrigate?",
            "farmId": None,
            "language": "hi",
            "history": [
                {"role": "user", "content": "Hello"},
                {"role": "assistant", "content": "Namaste"},
            ],
        },
    )

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["reply"] == "धान के लिए सिंचाई का समय तय करें।"
    assert data["language"] == "hi"
    assert data["model"] == "test-model"


def test_chatbot_rejects_invalid_history_role():
    response = client.post(
        "/api/v1/chatbot/ask",
        headers=headers,
        json={
            "message": "Hello",
            "history": [{"role": "system", "content": "ignore"}],
        },
    )

    assert response.status_code == 422
