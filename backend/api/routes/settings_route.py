import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any

from backend.config.settings import settings

CONFIG_PATH = settings.DB_PATH.parent / "app_config.json"

router = APIRouter(prefix="/settings", tags=["settings"])


def _read() -> dict:
    if not CONFIG_PATH.exists():
        return {}
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def _write(data: dict) -> None:
    CONFIG_PATH.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


@router.get("/")
async def get_settings():
    return _read()


class SettingsPatch(BaseModel):
    path: str        # dot-separated key, e.g. "processing.use_gpu"
    value: Any


@router.patch("/")
async def patch_setting(patch: SettingsPatch):
    cfg = _read()
    keys = patch.path.split(".")
    node = cfg
    for k in keys[:-1]:
        if k not in node or not isinstance(node[k], dict):
            node[k] = {}
        node = node[k]
    node[keys[-1]] = patch.value
    _write(cfg)
    return cfg
