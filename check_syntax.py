import ast
with open('C:\\Users\\Tshewang Dorji\\Project\\new\\app.py', 'r', encoding='utf-8') as f:
    code = f.read()
try:
    ast.parse(code)
    print("Syntax OK")
except SyntaxError as e:
    print("Syntax Error:", e)