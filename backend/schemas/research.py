from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field

class Source(BaseModel):
    title: str
    url: str
    retrieved_at: datetime
    extracted_evidence: str = ""
    verification_status: Literal["fetched_verified", "fetched_no_verified_evidence", "failed"]
    error: Optional[str] = None

class Competitor(BaseModel):
    name: str
    website: Optional[str] = None          # only set if the URL appears in a fetched page
    features: list[str] = Field(default_factory=list)
    pricing: Optional[str] = None          # only set if backed by a verified quote
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)
    evidence_quote: str
    source_url: str

class Claim(BaseModel):
    claim: str
    quote: str
    source_url: str
    status: Literal["source_supported", "hypothesis"]  # hypothesis = quote not found in page

class ResearchResult(BaseModel):
    idea_id: int
    idea_title: str
    queries_used: list[str]
    iterations: int
    competitors: list[Competitor]
    claims: list[Claim]
    sources: list[Source]
    missing_information: list[str]
    failures: list[str]
    duration_seconds: float
    note: str = "Only 'source_supported' items are backed by a quote found in a fetched page. Everything else is unverified."

# Shapes the LLM is asked to return (untrusted until verified)
class XCompetitor(BaseModel):
    name: str
    quote: str
    website: Optional[str] = None
    features: list[str] = Field(default_factory=list)
    pricing: Optional[str] = None
    pricing_quote: Optional[str] = None
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)

class XClaim(BaseModel):
    claim: str
    quote: str

class XPage(BaseModel):
    competitors: list[XCompetitor] = Field(default_factory=list)
    claims: list[XClaim] = Field(default_factory=list)

class XQueries(BaseModel):
    queries: list[str] = Field(min_length=1, max_length=5)
