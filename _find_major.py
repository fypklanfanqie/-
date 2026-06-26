import re

with open(r'C:\Users\Lfq06\Desktop\lanfanqie-volunteer\data\majors.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find all major names in order
names = re.findall(r"name:\s*'([^']+)'", content)

for i, n in enumerate(names):
    if '智能制造' in n:
        print(f"专业: {n}, 在majors.js中的位置: 第{i+1}个 (共{len(names)}个专业)")
