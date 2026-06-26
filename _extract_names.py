import re

with open(r'C:\Users\Lfq06\Desktop\lanfanqie-volunteer\data\universities.js', 'r', encoding='utf-8') as f:
    content = f.read()

names = re.findall(r"name:\s*'([^']+)'", content)
for i, n in enumerate(names):
    print(f"{i+1}. {n}")
