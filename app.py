from __future__ import annotations

from typing import Any

from flask import Flask, jsonify, render_template, request, send_from_directory

app = Flask(__name__)

GRADE_POINTS = {
    "AA": 4.0,
    "BA": 3.5,
    "BB": 3.0,
    "CB": 2.5,
    "CC": 2.0,
    "DC": 1.5,
    "DD": 1.0,
    "FD": 0.5,
    "FF": 0.0,
}

GRADES = ["", "AA", "BA", "BB", "CB", "CC", "DC", "DD", "FD", "FF", "W"]

DEFAULT_SEMESTERS = [
    ("1st Semester", [
        ("soc101", 4),
        ("soc121", 4),
        ("soc131", 3),
        ("psy1010", 3),
        ("eng101", 4),
    ]),
    ("2nd Semester", [
        ("soc102", 4),
        ("soc108", 3),
        ("soc122", 4),
        ("phil108", 3),
        ("eng102", 4),
    ]),
    ("3rd Semester", [
        ("soc203", 4),
        ("soc241", 4),
        ("soc257", 4),
        ("econ210", 3),
        ("eng211", 3),
    ]),
    ("4th Semester", [
        ("soc204", 4),
        ("soc218", 4),
        ("soc222", 3),
        ("soc242", 4),
        ("Nondepartmental Elective", 0),
    ]),
    ("5th Semester", [
        ("soc305", 3),
        ("soc336", 3),
        ("soc341", 4),
        ("Nondepartmental Elective", 0),
        ("Nondepartmental Elective", 0),
    ]),
    ("6th Semester", [
        ("soc303", 4),
        ("soc314", 4),
        ("soc363", 4),
        ("Departmental Elective", 0),
        ("Nondepartmental Elective", 0),
    ]),
    ("7th Semester", [
        ("Departmental Elective", 0),
        ("Departmental Elective", 0),
        ("Departmental Elective", 0),
    ]),
    ("8th Semester", [
        ("Departmental Elective", 0),
        ("Departmental Elective", 0),
        ("Departmental Elective", 0),
    ]),
]


@app.get("/")
def index():
    semesters = [
        {
            "name": semester_name,
            "courses": [
                {"name": course_name, "credit": credit}
                for course_name, credit in courses
            ],
        }
        for semester_name, courses in DEFAULT_SEMESTERS
    ]

    return render_template(
        "index.html",
        semesters=semesters,
        grades=GRADES,
    )


@app.post("/api/calculate")
def calculate():
    payload: dict[str, Any] = request.get_json(silent=True) or {}
    courses = payload.get("courses")

    if not isinstance(courses, list):
        return jsonify({"error": "Invalid request."}), 400

    total_points = 0.0
    total_credits = 0.0

    for course in courses:
        if not isinstance(course, dict):
            continue

        grade = str(course.get("grade", "")).strip().upper()
        if grade in ("", "W"):
            continue

        course_name = str(course.get("name", "")).strip() or "Unnamed course"

        try:
            credit_raw = str(course.get("credit", "0")).replace(",", ".")
            credit = float(credit_raw)
        except (TypeError, ValueError):
            return jsonify({
                "error": f"Credit value is invalid for {course_name}."
            }), 400

        if credit < 0:
            return jsonify({"error": "Credit cannot be negative."}), 400

        if grade not in GRADE_POINTS:
            return jsonify({"error": f"Unknown grade: {grade}"}), 400

        total_points += credit * GRADE_POINTS[grade]
        total_credits += credit

    gpa = None if total_credits == 0 else total_points / total_credits

    return jsonify({
        "gpa": None if gpa is None else round(gpa, 2),
        "counted_credits": total_credits,
        "total_points": round(total_points, 2),
    })


@app.get("/service-worker.js")
def service_worker():
    response = send_from_directory(
        app.static_folder,
        "service-worker.js",
        mimetype="application/javascript",
    )
    response.headers["Service-Worker-Allowed"] = "/"
    response.headers["Cache-Control"] = "no-cache"
    return response


@app.get("/manifest.webmanifest")
def manifest():
    return send_from_directory(
        app.static_folder,
        "manifest.webmanifest",
        mimetype="application/manifest+json",
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
