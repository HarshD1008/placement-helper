import json
import os
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from models import ResumeRequest

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


def build_prompt(payload: ResumeRequest) -> str:
    return f"""
You are an expert resume writer and career coach.

Create an ATS-friendly resume tailored to the target role using the user's details.
Also return concise improvement suggestions focused on:
1. stronger action verbs
2. quantifiable achievements
3. keyword optimization

Return valid JSON only with this exact shape:
{{
  "resume": {{
    "summary": "string",
    "experienceBullets": ["string"],
    "projectBullets": ["string"],
    "skills": ["string"],
    "education": "string"
  }},
  "suggestions": [
    {{ "title": "string", "text": "string" }}
  ]
}}

Constraints:
- Make the resume concise, professional, and ATS-friendly.
- Use measurable language where possible.
- Tailor the wording to the target role and job description.
- Keep suggestion titles short.
- Do not include markdown fences.

Candidate name: {payload.full_name}
Target role: {payload.target_role}
Education: {payload.education}
Experience: {payload.experience}
Skills: {payload.skills}
Projects: {payload.projects}
Achievements: {payload.achievements}
Job description: {payload.job_description}
""".strip()


def generate_resume(payload: ResumeRequest) -> dict:
    api_key = os.getenv("OPENROUTER_API_KEY")
    model = os.getenv("OPENROUTER_MODEL", "openai/gpt-4o-mini")

    if not api_key:
        raise ValueError("Missing OPENROUTER_API_KEY in backend environment.")

    request_body = {
        "model": model,
        "response_format": {"type": "json_object"},
        "messages": [
            {
                "role": "system",
                "content": "You generate ATS-friendly resumes and return strict JSON only.",
            },
            {
                "role": "user",
                "content": build_prompt(payload),
            },
        ],
    }

    request = Request(
        OPENROUTER_URL,
        data=json.dumps(request_body).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:8000",
            "X-Title": "AI Resume Builder",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=60) as response:
            raw_data = response.read().decode("utf-8")
    except HTTPError as exc:
        error_message = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(
            f"OpenRouter request failed with status {exc.code}: {error_message}"
        ) from exc
    except URLError as exc:
        raise RuntimeError(f"Unable to reach OpenRouter: {exc.reason}") from exc

    parsed = json.loads(raw_data)
    content = parsed.get("choices", [{}])[0].get("message", {}).get("content")

    if not content:
        raise RuntimeError("Empty AI response received from OpenRouter.")

    try:
        return json.loads(content)
    except json.JSONDecodeError as exc:
        raise RuntimeError("AI returned invalid JSON content.") from exc
