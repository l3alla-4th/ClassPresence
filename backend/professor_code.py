from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone

WINDOW_MINUTES = int(os.getenv('PROFESSOR_CODE_WINDOW_MINUTES', '30'))
SECRET = os.getenv('PROFESSOR_CODE_SECRET', 'CLASS_PRESENCE_ROTATION_KEY')
WINDOW_SECONDS = WINDOW_MINUTES * 60


def _window_index(moment: datetime) -> int:
  timestamp = moment.timestamp()
  return int(timestamp // WINDOW_SECONDS)


def _compute_code_for_window(window_index: int) -> str:
  value = 0
  seed = f"{SECRET}-{window_index}"
  for char in seed:
    value = (value * 31 + ord(char)) % 1_000_000
  return f"{value:06d}"


def generate_professor_code(moment: datetime | None = None) -> str:
  moment = moment or datetime.now(timezone.utc)
  return _compute_code_for_window(_window_index(moment))


def is_valid_professor_code(code: str | None, moment: datetime | None = None) -> bool:
  if not code:
    return False
  normalized = code.strip()
  moment = moment or datetime.now(timezone.utc)
  if normalized == generate_professor_code(moment):
    return True
  previous_window = moment - timedelta(minutes=WINDOW_MINUTES)
  return normalized == generate_professor_code(previous_window)


def seconds_until_next_rotation(moment: datetime | None = None) -> int:
  moment = moment or datetime.now(timezone.utc)
  elapsed = moment.timestamp() % WINDOW_SECONDS
  remaining = WINDOW_SECONDS - elapsed
  return int(remaining)
