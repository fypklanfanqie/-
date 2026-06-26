#!/usr/bin/env python3
"""调试辽宁和山东2025的数据"""
import openpyxl
import xlrd

# 辽宁 2023_history
print('=== 辽宁 2023_history.xlsx 详细 ===')
wb = openpyxl.load_workbook('D:/高考数据/辽宁/2023_history.xlsx', read_only=True, data_only=True)
ws = wb.active
for i, row in enumerate(ws.iter_rows(max_row=8, values_only=True)):
    vals = [str(v).strip() if v is not None else '' for v in row]
    print(f'  Row {i}: {vals}')
wb.close()

# 辽宁 2025_decrypted
print('\n=== 辽宁 2025_history_decrypted.xlsx 详细 ===')
wb = openpyxl.load_workbook('D:/高考数据/辽宁/2025_history_decrypted.xlsx', read_only=True, data_only=True)
ws = wb.active
for i, row in enumerate(ws.iter_rows(max_row=8, values_only=True)):
    vals = [str(v).strip() if v is not None else '' for v in row]
    print(f'  Row {i}: {vals}')
wb.close()

# 山东 2025
print('\n=== 山东 2025.xls 详细 ===')
wb = xlrd.open_workbook('D:/高考数据/山东/2025.xls')
ws = wb.sheet_by_index(0)
for i in range(min(8, ws.nrows)):
    vals = [str(ws.cell_value(i, c)).strip() for c in range(ws.ncols)]
    print(f'  Row {i}: {vals[:6]}')

# 辽宁 2024 子目录
print('\n=== 辽宁 2024_history 详细 ===')
wb = openpyxl.load_workbook('D:/高考数据/辽宁/2024_history/2024年辽宁省普通高等学校招生录取普通类本科批（历史学科类）投档最低分.xlsx', read_only=True, data_only=True)
ws = wb.active
for i, row in enumerate(ws.iter_rows(max_row=8, values_only=True)):
    vals = [str(v).strip() if v is not None else '' for v in row]
    print(f'  Row {i}: {vals}')
wb.close()