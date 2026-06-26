#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
将大数据按省份分割成小文件，便于上传到云存储
"""
import os
import json

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'output', 'gaokao_data')
SPLIT_DIR = os.path.join(OUTPUT_DIR, 'split')

os.makedirs(SPLIT_DIR, exist_ok=True)

# 读取完整数据
with open(os.path.join(OUTPUT_DIR, 'gaokao_data.json'), 'r', encoding='utf-8') as f:
    all_data = json.load(f)

print(f'总数据量: {len(all_data)} 条')

# 按省份分割
province_data = {}
for item in all_data:
    province = item.get('province', '未知')
    if province not in province_data:
        province_data[province] = []
    province_data[province].append(item)

# 保存每个省份的数据
for province, data in province_data.items():
    # 按年份再分割
    year_data = {}
    for item in data:
        year = item.get('year', 0)
        if year not in year_data:
            year_data[year] = []
        year_data[year].append(item)
    
    for year, year_items in year_data.items():
        filename = f'{province}_{year}.json'
        filepath = os.path.join(SPLIT_DIR, filename)
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(year_items, f, ensure_ascii=False)
        print(f'  {filename}: {len(year_items)} 条')

print(f'\n分割完成，文件保存在: {SPLIT_DIR}')

# 生成文件清单
manifest = {
    'total': len(all_data),
    'provinces': {},
    'files': []
}

for province, data in province_data.items():
    manifest['provinces'][province] = len(data)
    for item in data:
        year = item.get('year', 0)
        filename = f'{province}_{year}.json'
        if filename not in manifest['files']:
            manifest['files'].append(filename)

manifest['files'].sort()

with open(os.path.join(SPLIT_DIR, 'manifest.json'), 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

print(f'文件清单已保存')