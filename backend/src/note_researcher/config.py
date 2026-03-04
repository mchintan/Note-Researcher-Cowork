from pathlib import Path

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    port: int = 8420
    data_dir: str = "~/.note-researcher"
    database_path: str = "~/.note-researcher/data.db"

    @property
    def resolved_data_dir(self) -> Path:
        p = Path(self.data_dir).expanduser()
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def resolved_db_path(self) -> Path:
        self.resolved_data_dir  # ensure parent exists
        return Path(self.database_path).expanduser()

    model_config = {"env_prefix": "NR_"}


settings = Settings()
