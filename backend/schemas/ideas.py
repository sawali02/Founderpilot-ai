from typing import Literal
from pydantic import BaseModel, Field

class Idea(BaseModel):
    title: str
    description: str
    target_audience: str
    pros: list[str] = Field(min_length=1)
    cons: list[str] = Field(min_length=1)
    complexity: Literal["low", "medium", "high"]
    assumptions: list[str] = Field(default_factory=list)

class IdeationOutput(BaseModel):
    core_problem: str
    who_experiences_it: str
    why_it_matters: str
    ideas: list[Idea] = Field(min_length=5, max_length=10)

class ProjectIn(BaseModel):
    problem_statement: str = Field(min_length=10, max_length=4000)
    industry: str = Field(min_length=2, max_length=200)
    geography: str = Field(min_length=2, max_length=200)
    budget: float = Field(ge=0)
    currency: str = Field(min_length=3, max_length=3)
    timeline: str = Field(min_length=1, max_length=100)
    team_size: int = Field(ge=1, le=1000)
    technical_expertise: str = Field(min_length=2, max_length=200)
    extra_context: str = Field(default="", max_length=4000)

class IdeaApproval(BaseModel):
    selected_ids: list[int] = Field(min_length=1, max_length=3)
    rejected_ids: list[int] = Field(default_factory=list)
    notes: str = Field(default="", max_length=4000)
