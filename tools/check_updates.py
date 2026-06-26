#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""检查更新后的数据文件结构"""
import csv
import os

DATA_DIR = 'D:/高考数据'

def detect_encoding(file_path):
    encodings = ['utf-8-sig', 'utf-8', 'gbk', 'gb2312', 'gb18030', 'latin-1']
    for enc in encodings:
        try:
            with open(file_path, 'r', encoding=enc) as f:
                f.read(1024)
            return enc
        except:
            continue
    return 'utf-8'

def check_csv(file_path):
    encoding = detect_encoding(file_path)
    with open(file_path, 'r', encoding=encoding, errors='replace') as f:
        reader = csv.DictReader(f)
        headers = reader.fieldnames
        print(f'  列名: {headers}')
        count = 1
        for row in reader:
            count += 1
        print(f'  总行数: {count}')
    return headers, count

# 检查山西
print('=== 山西 ===')
for f in os.listdir(os.path.join(DATA_DIR, '山西')):
    if f.endswith('.csv'):
        fp = os.path.join(DATA_DIR, '山西', f)
        size = os.path.getsize(fp)
        print(f'\n文件: {f} ({size} bytes)')
        check_csv(fp)

# 检查海南的两个文件
print('\n=== 海南 ===')
for f in os.listdir(os.path.join(DATA_DIR, '海南')):
    if f.endswith('.csv'):
        fp = os.path.join(DATA_DIR, '海南', f)
        size = os.path.getsize(fp)
        print(f'\n文件: {f} ({size} bytes)')
        check_csv(fp)

# 检查广东多个文件中哪个是最新清理的
print('\n=== 广东 ===')
for f in sorted(os.listdir(os.path.join(DATA_DIR, '广东'))):
    if f.endswith('.csv'):
        fp = os.path.join(DATA_DIR, '广东', f)
        size = os.path.getsize(fp)
        print(f'\n文件: {f} ({size} bytes)')
        check_csv(fp)

# 检查湖北
print('\n=== 湖北 ===')
for f in sorted(os.listdir(os.path.join(DATA_DIR, '湖北'))):
    if f.endswith('.csv'):
        fp = os.path.join(DATA_DIR, '湖北', f)
        size = os.path.getsize(fp)
        print(f'\n文件: {f} ({size} bytes)')
        headers, count = check_csv(fp)

# 检查江西
print('\n=== 江西 ===')
for f in os.listdir(os.path.join(DATA_DIR, '江西')):
    if f.endswith('.csv'):
        fp = os.path.join(DATA_DIR, '江西', f)
        size = os.path.getsize(fp)
        print(f'\n文件: {f} ({size} bytes)')
        check_csv(fp)

# 检查所有省份的CSV文件行数统计
print('\n\n========== 所有省份文件行数统计 ==========')
for province in sorted(os.listdir(DATA_DIR)):
    prov_dir = os.path.join(DATA_DIR, province)
    if os.path.isdir(prov_dir):
        csv_files = []
        for f in os.listdir(prov_dir):
            if f.endswith('.csv'):
                fp = os.path.join(prov_dir, f)
                size = os.path.getsize(fp)
                csv_files.append((f, size))
        if csv_files:
            print(f'\n{province}:')
            for f, size in csv_files:
                print(f'  {f} ({size:,} bytes)')
