from __future__ import annotations

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.interviewer_engine import generate_ai_turn
from app.core.config import get_settings
from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.entities import CodingSubmission, InterviewSession, User

router = APIRouter(prefix="/coding", tags=["Live Coding Studio"])

CODING_PROBLEMS = [
    {
        "slug": "two-sum-stream",
        "title": "Two Sum Indices",
        "difficulty": "beginner",
        "description": (
            "Read a JSON or space-separated line of integers `nums` on line 1 and integer `target` on line 2. "
            "Print the two 0-based indices `i j` (with i < j) whose values sum to target."
        ),
        "starter_code": {
            "python": "import sys\nnums = list(map(int, sys.stdin.readline().split()))\ntarget = int(sys.stdin.readline())\nseen = {}\nfor i, x in enumerate(nums):\n    if target - x in seen:\n        print(seen[target - x], i)\n        break\n    seen[x] = i\n",
            "javascript": "const fs = require('fs');\nconst lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);\nconst nums = lines[0].split(' ').map(Number);\nconst target = Number(lines[1]);\nconst seen = new Map();\nfor (let i = 0; i < nums.length; i++) {\n  const comp = target - nums[i];\n  if (seen.has(comp)) { console.log(seen.get(comp), i); break; }\n  seen.set(nums[i], i);\n}\n",
            "cpp": "#include <iostream>\n#include <unordered_map>\n#include <sstream>\nusing namespace std;\nint main() {\n  string line; getline(cin, line);\n  stringstream ss(line); int x; int target;\n  cin >> target;\n  unordered_map<int,int> seen;\n  int idx = 0;\n  while (ss >> x) {\n    if (seen.count(target - x)) { cout << seen[target - x] << \" \" << idx << endl; return 0; }\n    seen[x] = idx++;\n  }\n}\n",
            "java": "import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String[] parts = sc.nextLine().trim().split(\" \");\n    int target = Integer.parseInt(sc.nextLine().trim());\n    Map<Integer, Integer> seen = new HashMap<>();\n    for (int i = 0; i < parts.length; i++) {\n      int v = Integer.parseInt(parts[i]);\n      if (seen.containsKey(target - v)) { System.out.println(seen.get(target - v) + \" \" + i); return; }\n      seen.put(v, i);\n    }\n  }\n}\n",
            "sql": "SELECT department, MAX(salary) AS top_salary FROM employees GROUP BY department ORDER BY top_salary DESC;",
        },
        "test_cases": [
            {"input": "2 7 11 15\n9\n", "expected_output": "0 1"},
            {"input": "3 2 4\n6\n", "expected_output": "1 2"},
        ],
    },
    {
        "slug": "valid-parentheses",
        "title": "Balanced Brackets Validator",
        "difficulty": "intermediate",
        "description": "Given a string containing (), {}, [], print `true` if valid and balanced, otherwise `false`.",
        "starter_code": {
            "python": "import sys\ns = sys.stdin.read().strip()\nstack = []\npairs = {')': '(', ']': '[', '}': '{'}\nfor ch in s:\n    if ch in pairs.values():\n        stack.append(ch)\n    elif ch in pairs:\n        if not stack or stack.pop() != pairs[ch]:\n            print('false')\n            sys.exit(0)\nprint('true' if not stack else 'false')\n",
            "javascript": "const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\nconst stack = [];\nconst pairs = { ')': '(', ']': '[', '}': '{' };\nfor (const ch of s) {\n  if ('([{'.includes(ch)) stack.push(ch);\n  else if (pairs[ch] && stack.pop() !== pairs[ch]) { console.log('false'); process.exit(0); }\n}\nconsole.log(stack.length === 0 ? 'true' : 'false');\n",
            "cpp": "#include <iostream>\n#include <stack>\nusing namespace std;\nint main(){ string s; cin >> s; stack<char> st; for(char c:s){ if(c=='('||c=='['||c=='{') st.push(c); else { if(st.empty()){cout<<\"false\";return 0;} char t=st.top(); st.pop(); if((c==')'&&t!='(')||(c==']'&&t!='[')||(c=='}'&&t!='{')){cout<<\"false\";return 0;} } } cout<<(st.empty()?\"true\":\"false\"); }\n",
            "java": "import java.util.*;\npublic class Main { public static void main(String[] args){ Scanner sc=new Scanner(System.in); String s=sc.nextLine().trim(); Deque<Character> st=new ArrayDeque<>(); for(char c:s.toCharArray()){ if(c=='('||c=='['||c=='{') st.push(c); else { if(st.isEmpty()){System.out.println(\"false\");return;} char t=st.pop(); if((c==')'&&t!='(')||(c==']'&&t!='[')||(c=='}'&&t!='{')){System.out.println(\"false\");return;} } } System.out.println(st.isEmpty()?\"true\":\"false\"); } }\n",
            "sql": "SELECT name, salary FROM employees WHERE salary > 120000 ORDER BY salary DESC;",
        },
        "test_cases": [
            {"input": "({[]})\n", "expected_output": "true"},
            {"input": "([)]\n", "expected_output": "false"},
        ],
    },
]


class CodeRunRequest(BaseModel):
    session_id: str | None = None
    problem_slug: str = "two-sum-stream"
    language: str = Field(pattern="^(python|javascript|java|cpp|sql)$")
    code: str = Field(min_length=1, max_length=50000)
    stdin: str = ""
    request_ai_review: bool = False


@router.get("/problems")
def list_problems():
    return CODING_PROBLEMS


@router.get("/sandbox-health")
async def sandbox_health():
    settings = get_settings()
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            resp = await client.get(f"{settings.CODE_SANDBOX_URL}/health")
            if resp.status_code == 200:
                return {"online": True, **resp.json()}
    except httpx.HTTPError:
        pass
    return {
        "online": False,
        "message": f"Isolated code sandbox service not reachable at {settings.CODE_SANDBOX_URL}. Start infrastructure/sandbox/runner.py.",
    }


@router.post("/execute")
async def execute_submission(
    payload: CodeRunRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    problem = next((p for p in CODING_PROBLEMS if p["slug"] == payload.problem_slug), None)
    test_cases = [] if payload.language == "sql" else (problem["test_cases"] if problem else [])

    settings = get_settings()
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{settings.CODE_SANDBOX_URL}/execute",
                json={
                    "language": payload.language,
                    "code": payload.code,
                    "stdin": payload.stdin,
                    "test_cases": test_cases,
                },
            )
            if resp.status_code >= 400:
                raise HTTPException(status_code=502, detail=f"Sandbox returned {resp.status_code}")
            exec_data = resp.json()
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=503,
            detail=(
                f"Isolated code execution service is offline at {settings.CODE_SANDBOX_URL}. "
                f"For security, arbitrary code is never executed inside the main API server. ({exc})"
            ),
        ) from exc

    ai_review = None
    if payload.request_ai_review:
        review_prompt = (
            "You are a senior technical interviewer reviewing a candidate's coding submission. "
            "Briefly state the time complexity, space complexity, edge cases, and one follow-up question."
        )
        ai_res = await generate_ai_turn(
            review_prompt,
            [],
            user_message=(
                f"Problem: {payload.problem_slug}\nLanguage: {payload.language}\n"
                f"Passed tests: {exec_data['passed_count']}/{exec_data['total_tests']}\n"
                f"Code:\n{payload.code[:4000]}"
            ),
        )
        ai_review = ai_res.get("reply") or ai_res.get("error")

    if payload.session_id:
        sess = (
            db.query(InterviewSession)
            .filter(InterviewSession.id == payload.session_id, InterviewSession.user_id == current_user.id)
            .first()
        )
        if sess:
            db.add(
                CodingSubmission(
                    session_id=sess.id,
                    user_id=current_user.id,
                    problem_slug=payload.problem_slug,
                    language=payload.language,
                    code=payload.code,
                    stdout=exec_data.get("stdout", ""),
                    stderr=exec_data.get("stderr", ""),
                    passed_count=exec_data.get("passed_count", 0),
                    total_tests=exec_data.get("total_tests", 0),
                    execution_ms=exec_data.get("execution_ms", 0),
                    ai_review=ai_review,
                )
            )
            db.commit()

    return {**exec_data, "ai_review": ai_review}
