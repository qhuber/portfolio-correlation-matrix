from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    tws_host: str = "127.0.0.1"
    tws_port: int = 7497  # 7497 = paper, 7496 = live
    tws_client_id: int = 2  # Different from swing dashboard (1)
    cors_origins: list[str] = ["http://localhost:5174"]

    class Config:
        env_file = ".env"


settings = Settings()
