from pydantic import BaseModel, ConfigDict, Field


class ResumeRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    full_name: str = Field(alias="fullName", min_length=1)
    education: str = Field(min_length=1)
    experience: str = Field(min_length=1)
    skills: str = Field(min_length=1)
    projects: str = Field(min_length=1)
    achievements: str = Field(min_length=1)
    target_role: str = Field(alias="targetRole", min_length=1)
    job_description: str = Field(alias="jobDescription", min_length=1)
