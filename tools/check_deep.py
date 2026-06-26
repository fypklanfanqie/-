#!/usr/bin/env python3
"""深度检查Excel文件结构"""
import openpyxl
import xlrd

def check_xlsx_deep(path, max_rows=10):
    try:
        wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
        ws = wb.active
        for i, row in enumerate(ws.iter_rows(max_row=max_rows, values_only=True)):
            vals = [str(v).strip() if v is not None else '' for v in row]
            # 只打印有内容的列
            filtered = [(j, v) for j, v in enumerate(vals) if v]
            if filtered:
                print(f'  Row {i}: {filtered}')
        wb.close()
    except Exception as e:
        print(f'  openpyxl失败: {e}')

def check_xls_deep(path, max_rows=10):
    try:
        wb = xlrd.open_workbook(path)
        ws = wb.sheet_by_index(0)
        for i in range(min(max_rows, ws.nrows)):
            vals = [str(ws.cell_value(i, c)).strip() for c in range(ws.ncols)]
            filtered = [(j, v) for j, v in enumerate(vals) if v]
            if filtered:
                print(f'  Row {i}: {filtered}')
    except Exception as e:
        print(f'  xlrd失败: {e}')

# 河北
print('=== 河北 2023_history.xlsx ===')
check_xlsx_deep('D:/高考数据/河北/2023_history.xlsx')

print('\n=== 河北 2023_physics.xlsx ===')
check_xlsx_deep('D:/高考数据/河北/2023_physics.xlsx')

# 辽宁
print('\n=== 辽宁 2023_history.xlsx ===')
check_xlsx_deep('D:/高考数据/辽宁/2023_history.xlsx')

# 山东
print('\n=== 山东 2023.xls ===')
check_xls_deep('D:/高考数据/山东/2023.xls')

print('\n=== 山东 2025.xls ===')
check_xls_deep('D:/高考数据/山东/2025.xls')

# 江苏
print('\n=== 江苏 2023_历史类_投档线.xls ===')
check_xls_deep('D:/高考数据/江苏/2023_历史类_投档线.xls', 15)

print('\n=== 江苏 2024_物理类_投档线.xls ===')
check_xls_deep('D:/高考数据/江苏/2024_物理类_投档线.xls', 15)