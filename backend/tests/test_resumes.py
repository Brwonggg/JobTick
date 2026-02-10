"""
Test suite for resume endpoints: create, upload, create-from-form, and tailor.
Uses mocks for AI services so tests run without OpenAI API key.
"""
import pytest
from unittest.mock import patch, AsyncMock
from io import BytesIO

# Sample parsed resume data used across tests
SAMPLE_PARSED_DATA = {
    "personal_info": {"name": "Jane Doe", "email": "jane@example.com", "phone": "555-0100", "location": "NYC"},
    "education": [{"institution": "MIT", "degree": "BS", "field": "CS", "dates": "2018-2022", "achievements": ["Dean's List"]}],
    "experience": [{"company": "Acme", "title": "SWE", "dates": "2022-Present", "description": "Software engineer", "achievements": ["Built REST API serving 1M requests/day", "Reduced latency by 40%"]}],
    "projects": [{"name": "ChatBot", "description": "AI chatbot", "technologies": ["Python", "GPT"], "achievements": ["Handled 500 concurrent users", "Achieved 95% accuracy"]}],
    "skills": {"technical": ["Python", "FastAPI"], "soft": ["Leadership"], "certifications": ["AWS"]}
}


# ── Create Resume (POST /resumes/) ──────────────────────────────────

class TestCreateResume:
    def test_create_basic_resume(self, auth_client):
        client, headers = auth_client
        resp = client.post("/api/v1/resumes/", json={"title": "My Resume", "is_master": True}, headers=headers)
        assert resp.status_code == 201
        data = resp.json()
        assert data["title"] == "My Resume"
        assert data["is_master"] is True
        assert data["parsed_data"] == {}

    def test_create_resume_unauthenticated(self, client):
        resp = client.post("/api/v1/resumes/", json={"title": "Anon"})
        assert resp.status_code == 401

    def test_list_own_resumes(self, auth_client):
        client, headers = auth_client
        client.post("/api/v1/resumes/", json={"title": "R1"}, headers=headers)
        client.post("/api/v1/resumes/", json={"title": "R2"}, headers=headers)
        resp = client.get("/api/v1/resumes/", headers=headers)
        assert resp.status_code == 200
        assert len(resp.json()) == 2


# ── Upload Resume (POST /resumes/upload) ────────────────────────────

class TestUploadResume:
    @patch("app.api.v1.endpoints.resumes.parse_resume_file", new_callable=AsyncMock)
    def test_upload_pdf_creates_resume(self, mock_parse, auth_client):
        mock_parse.return_value = {"file_path": "/uploads/test.pdf", "parsed_data": SAMPLE_PARSED_DATA}
        client, headers = auth_client

        fake_pdf = BytesIO(b"%PDF-1.4 fake content")
        resp = client.post(
            "/api/v1/resumes/upload",
            files={"file": ("resume.pdf", fake_pdf, "application/pdf")},
            data={"title": "Uploaded Resume", "is_master": "true"},
            headers=headers,
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["title"] == "Uploaded Resume"
        assert data["parsed_data"]["personal_info"]["name"] == "Jane Doe"
        assert len(data["parsed_data"]["experience"][0]["achievements"]) == 2
        assert len(data["parsed_data"]["projects"][0]["achievements"]) == 2

    @patch("app.api.v1.endpoints.resumes.parse_resume_file", new_callable=AsyncMock)
    def test_upload_preserves_form_title(self, mock_parse, auth_client):
        """Title sent via Form should be saved, not the default."""
        mock_parse.return_value = {"file_path": "/uploads/t.pdf", "parsed_data": SAMPLE_PARSED_DATA}
        client, headers = auth_client

        resp = client.post(
            "/api/v1/resumes/upload",
            files={"file": ("r.pdf", BytesIO(b"fake"), "application/pdf")},
            data={"title": "Custom Title"},
            headers=headers,
        )
        assert resp.status_code == 201
        assert resp.json()["title"] == "Custom Title"

    def test_upload_unauthenticated(self, client):
        resp = client.post(
            "/api/v1/resumes/upload",
            files={"file": ("r.pdf", BytesIO(b"fake"), "application/pdf")},
        )
        assert resp.status_code == 401


# ── Create From Form (POST /resumes/create-from-form) ───────────────

class TestCreateFromForm:
    @patch("app.api.v1.endpoints.resumes.create_resume_from_form", new_callable=AsyncMock)
    def test_create_from_form_success(self, mock_create, auth_client):
        mock_create.return_value = SAMPLE_PARSED_DATA
        client, headers = auth_client

        resp = client.post("/api/v1/resumes/create-from-form", json={
            "education": "MIT BS CS 2018-2022",
            "experience": "Acme SWE 2022-Present\n- Built REST API",
            "projects": "ChatBot - AI chatbot",
            "skills": "Python, FastAPI",
            "title": "Form Resume",
        }, headers=headers)
        assert resp.status_code == 201
        data = resp.json()
        assert data["title"] == "Form Resume"
        assert data["is_master"] is True
        assert data["parsed_data"]["skills"]["technical"] == ["Python", "FastAPI"]

    def test_create_from_form_empty_rejected(self, auth_client):
        """All fields empty should return 400."""
        client, headers = auth_client
        resp = client.post("/api/v1/resumes/create-from-form", json={
            "education": "",
            "experience": "",
            "projects": "",
            "skills": "",
        }, headers=headers)
        assert resp.status_code == 400
        assert "at least one section" in resp.json()["detail"].lower()

    def test_create_from_form_unauthenticated(self, client):
        resp = client.post("/api/v1/resumes/create-from-form", json={
            "experience": "some experience"
        })
        assert resp.status_code == 401


# ── Tailor Resume (POST /resumes/tailor) ─────────────────────────────

class TestTailorResume:
    def _create_resume_with_data(self, client, headers):
        """Helper: create a resume then PATCH parsed_data onto it."""
        resp = client.post("/api/v1/resumes/", json={"title": "Master", "is_master": True}, headers=headers)
        resume_id = resp.json()["id"]
        client.patch(f"/api/v1/resumes/{resume_id}", json={"parsed_data": SAMPLE_PARSED_DATA}, headers=headers)
        return resume_id

    @patch("app.api.v1.endpoints.resumes.tailor_resume", new_callable=AsyncMock)
    def test_tailor_returns_result(self, mock_tailor, auth_client):
        mock_tailor.return_value = {
            "tailored_resume": SAMPLE_PARSED_DATA,
            "changes_summary": "Optimized keywords for SWE role",
        }
        client, headers = auth_client
        resume_id = self._create_resume_with_data(client, headers)

        resp = client.post("/api/v1/resumes/tailor", json={
            "resume_id": resume_id,
            "job_description": "Looking for a Python backend engineer with FastAPI experience",
            "tailoring_level": "rewrite",
            "save_version": False,
        }, headers=headers)
        assert resp.status_code == 200
        data = resp.json()
        assert "tailored_resume" in data

    @patch("app.api.v1.endpoints.resumes.tailor_resume", new_callable=AsyncMock)
    def test_tailor_saves_version(self, mock_tailor, auth_client):
        mock_tailor.return_value = {
            "tailored_resume": SAMPLE_PARSED_DATA,
            "changes_summary": "Optimized",
        }
        client, headers = auth_client
        resume_id = self._create_resume_with_data(client, headers)

        resp = client.post("/api/v1/resumes/tailor", json={
            "resume_id": resume_id,
            "job_description": "Python dev needed",
            "tailoring_level": "rewrite",
            "save_version": True,
        }, headers=headers)
        assert resp.status_code == 200
        assert "saved_resume_id" in resp.json()

        # Should now have 2 resumes (original + tailored)
        list_resp = client.get("/api/v1/resumes/", headers=headers)
        assert len(list_resp.json()) == 2

    def test_tailor_missing_resume_404(self, auth_client):
        client, headers = auth_client
        resp = client.post("/api/v1/resumes/tailor", json={
            "resume_id": "00000000-0000-0000-0000-000000000000",
            "job_description": "test",
        }, headers=headers)
        assert resp.status_code == 404

    def test_tailor_no_parsed_data_400(self, auth_client):
        """Resume with empty parsed_data should return 400."""
        client, headers = auth_client
        resp = client.post("/api/v1/resumes/", json={"title": "Empty"}, headers=headers)
        resume_id = resp.json()["id"]

        resp = client.post("/api/v1/resumes/tailor", json={
            "resume_id": resume_id,
            "job_description": "test",
        }, headers=headers)
        assert resp.status_code == 400

    def test_tailor_unauthenticated(self, client):
        resp = client.post("/api/v1/resumes/tailor", json={
            "resume_id": "00000000-0000-0000-0000-000000000000",
            "job_description": "test",
        })
        assert resp.status_code == 401


# ── Delete & Update ──────────────────────────────────────────────────

class TestResumeOperations:
    def test_delete_resume(self, auth_client):
        client, headers = auth_client
        resp = client.post("/api/v1/resumes/", json={"title": "Delete Me"}, headers=headers)
        resume_id = resp.json()["id"]

        del_resp = client.delete(f"/api/v1/resumes/{resume_id}", headers=headers)
        assert del_resp.status_code == 204

        get_resp = client.get(f"/api/v1/resumes/{resume_id}", headers=headers)
        assert get_resp.status_code == 404

    def test_update_resume_title(self, auth_client):
        client, headers = auth_client
        resp = client.post("/api/v1/resumes/", json={"title": "Old Title"}, headers=headers)
        resume_id = resp.json()["id"]

        patch_resp = client.patch(f"/api/v1/resumes/{resume_id}", json={"title": "New Title"}, headers=headers)
        assert patch_resp.status_code == 200
        assert patch_resp.json()["title"] == "New Title"

    def test_update_resume_parsed_data(self, auth_client):
        client, headers = auth_client
        resp = client.post("/api/v1/resumes/", json={"title": "Test"}, headers=headers)
        resume_id = resp.json()["id"]

        patch_resp = client.patch(f"/api/v1/resumes/{resume_id}", json={"parsed_data": SAMPLE_PARSED_DATA}, headers=headers)
        assert patch_resp.status_code == 200
        assert patch_resp.json()["parsed_data"]["personal_info"]["name"] == "Jane Doe"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
