#!/usr/bin/env python3
import re

content = open('src/hooks/useDashboardData.ts', 'r', encoding='utf-8').read()

# Check for zero-width characters or other invisible chars
for i, line in enumerate(content.split('\n'), 1):
    for j, char in enumerate(line):
        code = ord(char)
        # Check for zero-width chars, control chars, etc.
        if code < 32 and code not in (9, 10, 13):  # allow tab, newline, cr
            print(f'Line {i}, col {j}: control char {code}')
        elif code == 0x200B:  # zero-width space
            print(f'Line {i}, col {j}: zero-width space')
        elif code == 0x200C:  # zero-width non-joiner
            print(f'Line {i}, col {j}: zero-width non-joiner')
        elif code == 0x200D:  # zero-width joiner
            print(f'Line {i}, col {j}: zero-width joiner')
        elif code == 0x200E:  # left-to-right mark
            print(f'Line {i}, col {j}: left-to-right mark')
        elif code == 0x200F:  # right-to-left mark
            print(f'Line {i}, col {j}: right-to-left mark')
        elif code == 0xFEFF:  # BOM
            print(f'Line {i}, col {j}: BOM')

# Also check for mismatched quotes
open_parens = 0
open_brackets = 0
open_braces = 0
in_string = False
string_char = None

for i, char in enumerate(content):
    pos_line = content[:i].count('\n') + 1
    pos_col = i - content[:i].rfind('\n') if '\n' in content[:i] else i + 1
    
    if char in '"\'':
        if not in_string:
            in_string = True
            string_char = char
        elif char == string_char:
            in_string = False
            string_char = None
    elif not in_string:
        if char == '(':
            open_parens += 1
        elif char == ')':
            open_parens -= 1
            if open_parens < 0:
                print(f'Unexpected ) at line {pos_line}, col {pos_col}')
        elif char == '[':
            open_brackets += 1
        elif char == ']':
            open_brackets -= 1
            if open_brackets < 0:
                print(f'Unexpected ] at line {pos_line}, col {pos_col}')
        elif char == '{':
            open_braces += 1
        elif char == '}':
            open_braces -= 1
            if open_braces < 0:
                print(f'Unexpected }} at line {pos_line}, col {pos_col}')

print(f'\nFinal counts: parens={open_parens}, brackets={open_brackets}, braces={open_braces}')