"""Simple JSON-backed persistence layer for demo data."""
from __future__ import annotations

import json
from copy import deepcopy
from pathlib import Path
from threading import RLock
from typing import Any, Dict, List, Optional

STATE_DIR = Path(__file__).resolve().parent / "backend_storage"
STATE_PATH = STATE_DIR / "state.json"

_DEFAULT_STATE: Dict[str, Any] = {
    "users": [
        {
            "identifier": "student-42",
            "password": "demo",
            "role": "student",
            "pin": "420420",
            "fullName": "Etudiant Demo",
        },
        {
            "identifier": "prof-jacob",
            "password": "demo",
            "role": "professor",
            "pin": "135135",
            "fullName": "Prof Jacob",
        },
    ],
    "sessions": [
        {
            "id": "session-math-01",
            "course_code": "MATH-402",
            "title": "Analyse & Probabilites",
            "room": "Batiment A - 201",
            "start": "2026-01-11T09:30:00Z",
            "end": "2026-01-11T10:30:00Z",
            "status": "scheduled",
        },
        {
            "id": "session-ai-12",
            "course_code": "AI-512",
            "title": "Vision par ordinateur",
            "room": "Lab XR",
            "start": "2026-01-11T13:00:00Z",
            "end": "2026-01-11T14:30:00Z",
            "status": "scheduled",
        },
        {
            "id": "session-iot-21",
            "course_code": "IOT-210",
            "title": "Edge & capteurs",
            "room": "FabLab 3",
            "start": "2026-01-12T08:15:00Z",
            "end": "2026-01-12T10:15:00Z",
            "status": "closed",
        },
    ],
    "attendance": [],
}

_state_lock = RLock()
_state: Dict[str, Any]


def _load_state() -> Dict[str, Any]:
    if STATE_PATH.exists():
        try:
            with STATE_PATH.open("r", encoding="utf-8") as handler:
                data = json.load(handler)
                if isinstance(data, dict):
                    return data
        except json.JSONDecodeError:
            pass
    return deepcopy(_DEFAULT_STATE)


def _persist_state(state: Dict[str, Any]) -> None:
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    with STATE_PATH.open("w", encoding="utf-8") as handler:
        json.dump(state, handler, indent=2, ensure_ascii=False)


_state = _load_state()


def _copy_state(value: Any) -> Any:
    return deepcopy(value)


def list_sessions() -> List[Dict[str, Any]]:
    with _state_lock:
        return _copy_state(_state.get("sessions", []))


def add_session(session: Dict[str, Any]) -> Dict[str, Any]:
    with _state_lock:
        sessions = _state.setdefault("sessions", [])
        for existing in sessions:
            if existing["id"] == session["id"]:
                return _copy_state(existing)
        sessions.append(session)
        _persist_state(_state)
        return _copy_state(session)


def update_session_status(
    session_id: str, status: str, anchor: Optional[Dict[str, float]] = None
) -> Optional[Dict[str, Any]]:
    with _state_lock:
        sessions = _state.setdefault("sessions", [])
        target: Optional[Dict[str, Any]] = None
        for session in sessions:
            if session["id"] == session_id:
                session["status"] = status
                if anchor and "latitude" in anchor and "longitude" in anchor:
                    session["anchor"] = {
                        "latitude": anchor["latitude"],
                        "longitude": anchor["longitude"],
                    }
                target = session
                break
        if target:
            _persist_state(_state)
        return _copy_state(target)


def delete_session(session_id: str) -> bool:
    with _state_lock:
        sessions = _state.setdefault("sessions", [])
        before = len(sessions)
        remaining = [session for session in sessions if session["id"] != session_id]
        if len(remaining) == before:
            return False
        _state["sessions"] = remaining
        attendance = _state.setdefault("attendance", [])
        _state["attendance"] = [record for record in attendance if record.get("sessionId") != session_id]
        _persist_state(_state)
        return True


def reschedule_session(session_id: str, start: str, end: str) -> Optional[Dict[str, Any]]:
    with _state_lock:
        sessions = _state.setdefault("sessions", [])
        for session in sessions:
            if session["id"] == session_id:
                session["start"] = start
                session["end"] = end
                _persist_state(_state)
                return _copy_state(session)
    return None


def list_attendance() -> List[Dict[str, Any]]:
    with _state_lock:
        return _copy_state(_state.get("attendance", []))


def upsert_attendance(record: Dict[str, Any]) -> Dict[str, Any]:
    with _state_lock:
        attendance = _state.setdefault("attendance", [])
        filtered = [item for item in attendance if not (
            item["sessionId"] == record["sessionId"] and item["userId"] == record["userId"]
        )]
        filtered.append(record)
        _state["attendance"] = filtered
        _persist_state(_state)
        return _copy_state(record)


def delete_attendance(session_id: str) -> int:
    with _state_lock:
        attendance = _state.setdefault("attendance", [])
        before = len(attendance)
        _state["attendance"] = [item for item in attendance if item["sessionId"] != session_id]
        removed = before - len(_state["attendance"])
        if removed:
            _persist_state(_state)
        return removed


def list_users() -> List[Dict[str, Any]]:
    with _state_lock:
        return _copy_state(_state.get("users", []))


def get_user(identifier: str) -> Optional[Dict[str, Any]]:
    normalized = identifier.strip().lower()
    with _state_lock:
        for user in _state.get("users", []):
            if user["identifier"].lower() == normalized:
                return _copy_state(user)
    return None


def add_user(record: Dict[str, Any]) -> Dict[str, Any]:
    normalized = record["identifier"].strip().lower()
    with _state_lock:
        users = _state.setdefault("users", [])
        for user in users:
            if user["identifier"].lower() == normalized:
                raise ValueError("Utilisateur deja existant")
        payload = {
            "identifier": normalized,
            "password": record["password"],
            "role": record.get("role", "student"),
            "fullName": record.get("fullName"),
            "pin": record.get("pin") or generate_pin(normalized),
            "center": record.get("center"),
            "group": record.get("group"),
            "branch": record.get("branch"),
        }
        users.append(payload)
        _persist_state(_state)
        return _copy_state(payload)


def generate_pin(seed: str) -> str:
    hash_value = 0
    for char in seed:
        hash_value = (hash_value << 5) - hash_value + ord(char)
        hash_value &= 0xFFFFFFFF
    value = abs(hash_value) % 1_000_000
    return f"{value:06d}"
