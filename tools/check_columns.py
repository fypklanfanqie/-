#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""检查各省份Excel文件的列名"""

import os
import sys

def check_xlsx(file_path):
    try:
        import openpyxl
        wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
        ws = wb.active
        rows = list(ws.iter_rows(max_row=3, values_only=True))
        wb.close()
        if rows:
            headers = [str(h).strip() if h else '' for h in rows[0]]
            print(f'  列名: {headers}')
            if len(rows) > 1:
                sample = [str(v).strip() if v else '' for v in rows[1]]
                print(f'  样例: {sample}')
    except Exception as e:
        print(f'  openpyxl失败: {e}')
        try:
            import xlrd
            wb = xlrd.open_workbook(file_path)
            ws = wb.sheet_by_index(0)
            headers = [str(ws.cell_value(0, c)).strip() for c in range(ws.ncols)]
            print(f'  列名: {headers}')
            if ws.nrows > 1:
                sample = [str(ws.cell_value(1, c)).strip() for c in range(ws.ncols)]
                print(f'  样例: {sample}')
        except Exception as e2:
            print(f'  xlrd也失败: {e2}')

def check_csv(file_path):
    import csv
    encodings = ['utf-8-sig', 'utf-8', 'gbk', 'gb18030']
    for enc in encodings:
        try:
            with open(file_path, 'r', encoding=enc) as f:
                reader = csv.reader(f)
                headers = next(reader)
                sample = next(reader)
            print(f'  编码: {enc}')
            print(f'  列名: {[h.strip() for h in headers]}')
            print(f'  样例: {[s.strip() for s in sample]}')
            return
        except:
            continue

# 检查各省份的文件
data_dir = 'D:/高考数据'
for province in sorted(os.listdir(data_dir)):
    province_dir = os.path.join(data_dir, province)
    if not os.path.isdir(province_dir):
        continue
    print(f'\n=== {province} ===')
    for item in sorted(os.listdir(province_dir)):
        item_path = os.path.join(province_dir, item)
        if os.path.isfile(item_path):
            ext = os.path.splitext(item)[1].lower()
            print(f'文件: {item}')
            if ext == '.csv':
                check_csv(item_path)
            elif ext in ('.xlsx', '.xls'):
                check_xlsx(item_path)
            elif ext == '.pdf':
                print('  PDF文件，需要特殊处理')
        elif os.path.isdir(item_path):
            print(f'子目录: {item}')
            for sub_item in sorted(os.listdir(item_path)):
                sub_path = os.path.join(item_path, sub_item)
                if os.path.isfile(sub_path):
                    ext = os.path.splitext(sub_item)[1].lower()
                    print(f'  文件: {sub_item}')
                    if ext in ('.xlsx', '.xls'):
                        check_xlsx(sub_path)