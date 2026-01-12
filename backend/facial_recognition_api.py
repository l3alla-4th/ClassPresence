"""Minimal Flask API used by the AttendanceCamera flow.
Extend the Recognizer class with a real biometric pipeline.
"""

from __future__ import annotations

import os
from datetime import datetime
from typing import Any, Dict, Optional

from flask import Flask, jsonify, request
from flask_cors import CORS

from data_store import (
  add_session as persist_session,
  update_session_status as persist_session_status,
  list_sessions as fetch_sessions,
  list_attendance as fetch_attendance,
  upsert_attendance as persist_attendance,
  delete_attendance as remove_attendance,
  list_users as fetch_users,
  get_user as fetch_user,
  add_user as persist_user,
  delete_session as remove_session,
  reschedule_session as move_session,
)
from professor_code import generate_professor_code, is_valid_professor_code, seconds_until_next_rotation

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

@app.get("/health")
def health() -> Any:
  return jsonify({"status": "ok", "service": "facial_recognition", "time": datetime.utcnow().isoformat()})


@app.get("/admin/professor-code")
def professor_code() -> Any:
  return jsonify({
    "code": generate_professor_code(),
    "expiresInSeconds": seconds_until_next_rotation(),
  })


@app.get("/sessions")
def list_sessions() -> Any:
  return jsonify(fetch_sessions())


@app.post("/sessions")
def create_session() -> Any:
  payload = request.get_json(force=True, silent=True) or {}
  required = {"id", "course_code", "room", "start", "end"}
  missing = [field for field in required if not payload.get(field)]
  if missing:
    return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

  session = {
    "id": payload["id"],
    "course_code": payload["course_code"],
    "room": payload["room"],
    "start": payload["start"],
    "end": payload["end"],
    "title": payload.get("title"),
    "status": payload.get("status", "scheduled"),
  }
  anchor = _anchor_from_payload(payload)
  if anchor:
    session["anchor"] = anchor
  created = persist_session(session)
  return jsonify(created), 201


@app.delete("/sessions/<session_id>")
def delete_session(session_id: str) -> Any:
  removed = remove_session(session_id)
  if not removed:
    return jsonify({"error": "Session not found"}), 404
  return jsonify({"removed": removed})


@app.patch("/sessions/<session_id>")
def reschedule_session(session_id: str) -> Any:
  payload = request.get_json(force=True, silent=True) or {}
  start = payload.get("start")
  end = payload.get("end")
  if not start or not end:
    return jsonify({"error": "Champs requis: start, end"}), 400
  updated = move_session(session_id, start, end)
  if not updated:
    return jsonify({"error": "Session not found"}), 404
  return jsonify(updated)


@app.post("/sessions/<session_id>/status")
def update_session(session_id: str) -> Any:
  payload = request.get_json(force=True, silent=True) or {}
  status = payload.get("status")
  if status not in {"scheduled", "live", "closed"}:
    return jsonify({"error": "Invalid status"}), 400
  anchor = _anchor_from_payload(payload)
  updated = persist_session_status(session_id, status, anchor)
  if not updated:
    return jsonify({"error": "Session not found"}), 404
  return jsonify(updated)


@app.get("/attendance")
def list_attendance() -> Any:
  return jsonify(fetch_attendance())


@app.post("/attendance")
def upsert_attendance() -> Any:
  payload = request.get_json(force=True, silent=True) or {}
  required = {"sessionId", "userId", "gpsValidated", "biometricValidated"}
  missing = [field for field in required if field not in payload]
  if missing:
    return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

  record = {
    "sessionId": payload["sessionId"],
    "userId": payload["userId"],
    "gpsValidated": bool(payload["gpsValidated"]),
    "biometricValidated": bool(payload["biometricValidated"]),
    "timestamp": payload.get("timestamp") or datetime.utcnow().isoformat(),
    "fullyValidated": payload.get("fullyValidated") or (
      bool(payload["gpsValidated"]) and bool(payload["biometricValidated"])
    ),
  }
  stored = persist_attendance(record)
  return jsonify(stored), 201


@app.delete("/attendance/<session_id>")
def clear_attendance(session_id: str) -> Any:
  removed = remove_attendance(session_id)
  return jsonify({"removed": removed})


@app.get("/users")
def list_users() -> Any:
  return jsonify(fetch_users())


@app.get("/users/<identifier>")
def get_user(identifier: str) -> Any:
  user = fetch_user(identifier)
  if not user:
    return jsonify({"error": "User not found"}), 404
  return jsonify(user)


@app.post("/users")
def create_user() -> Any:
  payload = request.get_json(force=True, silent=True) or {}
  required = {"identifier", "password", "role", "pin"}
  missing = [field for field in required if not payload.get(field)]
  if missing:
    return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

  role = payload.get("role")
  if role == "student":
    student_missing = [field for field in ("center", "group", "branch") if not payload.get(field)]
    if student_missing:
      return jsonify({"error": f"Champs étudiants requis: {', '.join(student_missing)}"}), 400
  if role == "professor":
    code = payload.get("professorCode")
    if not code:
      return jsonify({"error": "Code professeur requis"}), 400
    if not is_valid_professor_code(code):
      return jsonify({"error": "Code professeur invalide ou expiré"}), 400
  try:
    record = persist_user(payload)
  except ValueError as exc:
    return jsonify({"error": str(exc)}), 400
  return jsonify(record), 201


def _anchor_from_payload(payload: Dict[str, Any]) -> Optional[Dict[str, float]]:
  anchor = payload.get("anchor")
  if not isinstance(anchor, dict):
    return None
  try:
    latitude = float(anchor.get("latitude"))
    longitude = float(anchor.get("longitude"))
  except (TypeError, ValueError):
    return None
  return {"latitude": latitude, "longitude": longitude}


if __name__ == "__main__":
  port = int(os.getenv("PYTHON_BACKEND_PORT", 8000))
  app.run(host="0.0.0.0", port=port, debug=True)
