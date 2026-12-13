from __future__ import annotations

import os
import shutil
import sqlite3
import subprocess
import tempfile
import time
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="InterviewX Isolated Code Sandbox", version="1.0.0")

MAX_OUTPUT_CHARS = 8000
TIMEOUT_SECONDS = 5


class TestCaseIn(BaseModel):
    input: str = ""
    expected_output: str = ""


class ExecuteRequest(BaseModel):
    language: str = Field(pattern="^(python|javascript|java|cpp|sql)$")
    code: str = Field(min_length=1, max_length=50000)
    stdin: str = ""
    test_cases: list[TestCaseIn] = Field(default_factory=list)


class TestCaseResult(BaseModel):
    index: int
    passed: bool
    input: str
    expected: str
    actual: str
    error: str | None = None


class ExecuteResponse(BaseModel):
    language: str
    stdout: str
    stderr: str
    exit_code: int
    execution_ms: int
    test_results: list[TestCaseResult] = Field(default_factory=list)
    passed_count: int = 0
    total_tests: int = 0


def _run_subprocess(cmd: list[str], cwd: Path, stdin_data: str) -> tuple[str, str, int, int]:
    start = time.perf_counter()
    env = {
        "PATH": os.environ.get("PATH", ""),
        "TEMP": str(cwd),
        "TMP": str(cwd),
        "TMPDIR": str(cwd),
    }
    try:
        proc = subprocess.run(
            cmd,
            input=stdin_data,
            text=True,
            capture_output=True,
            cwd=str(cwd),
            timeout=TIMEOUT_SECONDS,
            env=env,
        )
        elapsed = int((time.perf_counter() - start) * 1000)
        return (
            proc.stdout[:MAX_OUTPUT_CHARS],
            proc.stderr[:MAX_OUTPUT_CHARS],
            proc.returncode,
            elapsed,
        )
    except subprocess.TimeoutExpired:
        elapsed = int((time.perf_counter() - start) * 1000)
        return ("", f"Execution timed out after {TIMEOUT_SECONDS}s.", 124, elapsed)
    except FileNotFoundError as exc:
        elapsed = int((time.perf_counter() - start) * 1000)
        return ("", f"Runtime not available in sandbox environment: {exc.filename}", 127, elapsed)


def _execute_sql(code: str) -> tuple[str, str, int, int]:
    start = time.perf_counter()
    conn = sqlite3.connect(":memory:")
    try:
        conn.executescript(
            """
            CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT, department TEXT, salary INTEGER);
            INSERT INTO employees VALUES
              (1, 'Alice', 'Engineering', 135000),
              (2, 'Bob', 'Engineering', 120000),
              (3, 'Carol', 'Product', 115000),
              (4, 'David', 'Data', 128000);
            """
        )
        cur = conn.cursor()
        statements = [s.strip() for s in code.split(";") if s.strip()]
        outputs: list[str] = []
        for stmt in statements:
            cur.execute(stmt)
            if cur.description:
                cols = [d[0] for d in cur.description]
                rows = cur.fetchall()
                outputs.append(" | ".join(cols))
                for r in rows[:50]:
                    outputs.append(" | ".join(str(x) for x in r))
        conn.commit()
        elapsed = int((time.perf_counter() - start) * 1000)
        return ("\n".join(outputs)[:MAX_OUTPUT_CHARS], "", 0, elapsed)
    except sqlite3.Error as exc:
        elapsed = int((time.perf_counter() - start) * 1000)
        return ("", f"SQL Error: {exc}", 1, elapsed)
    finally:
        conn.close()


def _prepare_and_run(language: str, code: str, stdin_data: str) -> tuple[str, str, int, int]:
    if language == "sql":
        return _execute_sql(code)

    with tempfile.TemporaryDirectory(prefix="interviewx_sandbox_") as tmp:
        workdir = Path(tmp)
        if language == "python":
            script = workdir / "solution.py"
            script.write_text(code, encoding="utf-8")
            py_bin = shutil.which("python") or shutil.which("python3") or "python"
            return _run_subprocess([py_bin, "-I", str(script)], workdir, stdin_data)

        if language == "javascript":
            script = workdir / "solution.js"
            script.write_text(code, encoding="utf-8")
            node_bin = shutil.which("node") or "node"
            return _run_subprocess([node_bin, str(script)], workdir, stdin_data)

        if language == "cpp":
            src = workdir / "solution.cpp"
            exe = workdir / ("solution.exe" if os.name == "nt" else "solution")
            src.write_text(code, encoding="utf-8")
            gpp = shutil.which("g++")
            if not gpp:
                return ("", "C++ compiler (g++) is not installed in this sandbox host.", 127, 0)
            _, comp_err, comp_rc, t1 = _run_subprocess([gpp, "-O2", str(src), "-o", str(exe)], workdir, "")
            if comp_rc != 0:
                return ("", comp_err, comp_rc, t1)
            out, err, rc, t2 = _run_subprocess([str(exe)], workdir, stdin_data)
            return (out, err, rc, t1 + t2)

        if language == "java":
            src = workdir / "Main.java"
            src.write_text(code, encoding="utf-8")
            javac = shutil.which("javac")
            java_bin = shutil.which("java")
            if not javac or not java_bin:
                return ("", "Java JDK (javac/java) is not installed in this sandbox host.", 127, 0)
            _, comp_err, comp_rc, t1 = _run_subprocess([javac, str(src)], workdir, "")
            if comp_rc != 0:
                return ("", comp_err, comp_rc, t1)
            out, err, rc, t2 = _run_subprocess([java_bin, "-cp", str(workdir), "Main"], workdir, stdin_data)
            return (out, err, rc, t1 + t2)

    return ("", f"Unsupported language: {language}", 1, 0)


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "code-sandbox",
        "runtimes": {
            "python": bool(shutil.which("python") or shutil.which("python3")),
            "javascript": bool(shutil.which("node")),
            "cpp": bool(shutil.which("g++")),
            "java": bool(shutil.which("javac") and shutil.which("java")),
            "sql": True,
        },
    }


@app.post("/execute", response_model=ExecuteResponse)
def execute_code(req: ExecuteRequest):
    stdout, stderr, exit_code, elapsed = _prepare_and_run(req.language, req.code, req.stdin)
    results: list[TestCaseResult] = []
    passed = 0
    for idx, tc in enumerate(req.test_cases):
        t_out, t_err, t_rc, _ = _prepare_and_run(req.language, req.code, tc.input)
        actual = t_out.strip()
        expected = tc.expected_output.strip()
        ok = t_rc == 0 and actual == expected
        if ok:
            passed += 1
        results.append(
            TestCaseResult(
                index=idx + 1,
                passed=ok,
                input=tc.input,
                expected=expected,
                actual=actual,
                error=t_err or None,
            )
        )

    return ExecuteResponse(
        language=req.language,
        stdout=stdout,
        stderr=stderr,
        exit_code=exit_code,
        execution_ms=elapsed,
        test_results=results,
        passed_count=passed,
        total_tests=len(req.test_cases),
    )
