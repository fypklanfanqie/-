#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""检查新增省份CSV文件的列结构"""

import csv
import os

files = [
    'D:/高考数据/广东/广东省2023-2025年本科批次投档分数线.csv',
    'D:/高考数据/江西/江西省本科投档线数据.csv',
    'D:/高考数据/河南/河南省本科批次投档线_2023_2025_最终.csv',
    'D:/高考数据/海南/海南省本科批投档线_2023_2025.csv',
    'D:/高考数据/湖北/湖北省本科批次投档线_2023_2025.csv',
    'D:/高考数据/湖南/湖南省本科批投档分数线_2023_2024_2025.csv',
    'D:/高考数据/甘肃/甘肃省本科批次投档线_2023_2025_最终.csv',
    'D:/高考数据/福建/福建省高校专业级录取分_2023_2025.csv',
    'D:/高考数据/贵州/贵州省本科批次投档线_2023_2025.csv',
    'D:/高考数据/陕西/陕西省本科批次投档线_专业级_2023_2025.csv',
    'D:/高考数据/青海/全国高校专业级录取分_2023_2025_最终版.csv',
    'D:/高考数据/黑龙江/黑龙江_本科批_投档分数线_2023_2025.csv',
]

for f in files:
    print('\n=== {} ==='.format(os.path.basename(f)))
    try:
        with open(f, 'r', encoding='utf-8-sig') as fp:
            reader = csv.DictReader(fp)
            headers = reader.fieldnames
            print('列名: {}'.format(headers))
            row1 = next(reader, None)
            if row1:
                print('第一行: {}'.format(dict(list(row1.items())[:6])))
    except Exception as e:
        print('错误: {}'.format(e))
