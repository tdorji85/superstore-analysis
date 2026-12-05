import ast
with open('A:\\superstore-analysis\\app.py', 'r', encoding='utf-8') as f:
    code = f.read()
try:
    ast.parse(code)
    print("Syntax OK")
except SyntaxError as e:
    print("Syntax Error:", e)