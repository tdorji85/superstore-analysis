#!/usr/bin/env python3
import re

content = open('src/hooks/useDashboardData.ts', 'r', encoding='utf-8').read()

# Check quote characters in the file
single_quotes = content.count("'")
double_quotes = content.count('"')
print('Single quotes:', single_quotes)
print('Double quotes:', double_quotes)

# Check for curly/smart quotes
curly_single = len(re.findall(r'[\u2018\u2019]', content))
curly_double = len(re.findall(r'[\u201C\u201D]', content))
print('Curly single quotes:', curly_single)
print('Curly double quotes:', curly_double)

# Check for en-dash vs hyphen
en_dash = len(re.findall(r'\u2013', content))
em_dash = len(re.findall(r'\u2014', content))
print('En-dash:', en_dash)
print('EM-dash:', em_dash)

# Find lines with curly quotes or smart characters
for i, line in enumerate(content.split('\n'), 1):
    if re.search(r'[\u2018\u2019\u201C\u201D\u2013\u2014]', line):
        print(f'Line {i}: {line[:100]}...')