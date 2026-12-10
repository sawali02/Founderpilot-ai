from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    llm_provider: str = "groq"
    groq_api_key: str = ""
    groq_model: str = ""
    ollama_host: str = "http://localhost:11434"
    ollama_model: str = ""
    search_providers: str = "tavily,serper"   # tried in order; unconfigured ones are skipped
    tavily_api_key: str = ""
    serper_api_key: str = ""
    app_db_url: str = "sqlite:///./founderpilot.db"
    checkpoint_db: str = "./checkpoints.db"

def get_settings() -> Settings:
    return Settings()
