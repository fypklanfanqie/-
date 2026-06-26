import re

# 读取文件内容
with open('generate_data.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 使用正则表达式移除min_ranks字段
# 匹配模式：min_ranks: { ... }，可能包含换行和空格
# 注意：需要处理嵌套的大括号
pattern = r',\s*min_ranks:\s*\{[^}]*\}'
content = re.sub(pattern, '', content)

# 写入文件
with open('generate_data.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("已移除所有min_ranks字段")