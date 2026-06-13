from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import os
import requests
import json
import re
import ast

load_dotenv(".env")
load_dotenv(dotenv_path="backend/f.env")

frontend_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend")
app = Flask(__name__, static_folder=frontend_dir, static_url_path="")
CORS(app)

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
MODEL = "openai/gpt-oss-120b:free"

def ask_ai(prompt):

    response = requests.post(
        "https://openrouter.ai/api/v1/chat/completions",
        headers={
            "Authorization": f"Bearer {OPENROUTER_API_KEY}",
            "Content-Type": "application/json"
        },
        json={
            "model": MODEL,
            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        }
    )

    data = response.json()

    return data["choices"][0]["message"]["content"]


@app.route("/solve", methods=["POST"])
def solve():

    data = request.json
    question = data["question"]
    # If no API key is configured, provide a simple local fallback for basic arithmetic
    if not OPENROUTER_API_KEY:
        expr = question.strip()
        # allow only digits, whitespace, operators and parentheses
        if re.fullmatch(r"[0-9\s+\-*/().]+", expr):
            try:
                # parse to AST to avoid names
                node = ast.parse(expr, mode='eval')
                # ensure AST contains only safe nodes
                for n in ast.walk(node):
                    if not isinstance(n, (ast.Expression, ast.BinOp, ast.UnaryOp, ast.Num, ast.Constant, ast.operator, ast.unaryop, ast.Load, ast.Expr)):
                        # disallow other nodes (calls, names, attributes, etc.)
                        raise ValueError("Unsafe expression")
                result = eval(compile(node, '<string>', 'eval'))
                answer = f"Steps:\n1) Evaluate: {expr}\n2) Result: {result}\n\nFinal Answer: {result}"
                return jsonify({"answer": answer})
            except Exception as e:
                return jsonify({"answer": f"Local solver failed: {e}. Please set OPENROUTER_API_KEY."}), 500

    prompt = f"""
Solve this math problem.

Return ONLY plain text.

Format exactly:

STEPS:
1. ...
2. ...

EXPLANATION:
...

FINAL ANSWER:
...

Do not use:
- Markdown
- **
- #
- Tables
- LaTeX
- \\(
- \\)
- \\[
- \\]
- \\boxed

Problem:
{question}
"""

    answer = ask_ai(prompt)

    return jsonify({"answer": answer})


@app.route('/', defaults={'path': 'index.html'})
@app.route('/<path:path>')
def serve_frontend(path):
    return app.send_static_file(path)


@app.route("/generate", methods=["POST"])
def generate():
        data = request.json or {}
        topic = data.get("topic", "")
        count = int(data.get("count", 5) or 5)

        if not OPENROUTER_API_KEY:
                return jsonify({"error": "Server misconfigured: missing OPENROUTER_API_KEY"}), 500

        prompt = f"""
Create {count} math practice questions about {topic}.

Requirements:
- Questions should be suitable for high school students.
- Use plain text only.
- Do NOT use LaTeX.
- Do NOT use Markdown.
- Do NOT use symbols like \\( \\) \\[ \\].
- Write fractions as 3/4.
- Write exponents as x^2.
- Each question must have a clear numeric or algebraic answer.

Return ONLY valid JSON:

{{
  "questions":[
    {{
      "question":"...",
      "answer":"..."
    }}
  ]
}}
"""

        result = ask_ai(prompt)

        # Try to parse; if the model returned extra text, attempt to extract the JSON object
        try:
                parsed = json.loads(result)
                return jsonify(parsed)
        except Exception:
                # attempt to locate the first { and last } and parse that slice
                try:
                        start = result.index('{')
                        end = result.rindex('}') + 1
                        sliced = result[start:end]
                        parsed = json.loads(sliced)
                        return jsonify(parsed)
                except Exception:
                        return jsonify({
                                "error": "AI returned invalid JSON",
                                "raw": result
                        }), 500


if __name__ == "__main__":
    app.run(host='0.0.0.0', debug=True, port=5005)