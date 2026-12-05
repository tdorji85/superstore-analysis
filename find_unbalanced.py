#!/usr/bin/env python3
import re

content = open('src/hooks/useDashboardData.ts', 'r', encoding='utf-8').read()

# Track parentheses balance including strings
balance = 0
in_string = False
string_char = None
start_lines = []

for i, char in enumerate(content):
    pos_line = content[:i].count('\n') + 1
    
    if char in '"\'':
        if not in_string:
            in_string = True
            string_char = char
            start_lines.append(pos_line)
        elif char == string_char:
            in_string = False
            string_char = None
    elif not in_string:
        if char == '(':
            balance += 1
            if balance <= 1:
                start_lines.append(pos_line)
        elif char == ')':
            balance -= 1
            if balance < 0:
                print(f'Unexpected ) at line {pos_line}')
                balance = 0

print(f'Final balance: {balance}')
print(f'Lines where ( were opened: {start_lines[-5:] if len(start_lines) > 5 else start_lines}')