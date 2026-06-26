#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
高考数据处理脚本 - 完整版
处理所有省份的高考数据，支持CSV、XLSX、XLS格式
"""

import os
import json
import re
import csv
from datetime import datetime

DATA_DIR = 'D:/高考数据'
OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'output', 'gaokao_data')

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

def clean_university_name(name):
    """清理院校名称，去除后缀"""
    if not name:
        return name
    # 去除如 "(蚌埠市)[公办]" 这样的后缀
    name = re.sub(r'\(.*?\)', '', name)
    name = re.sub(r'\[.*?\]', '', name)
    return name.strip()

def clean_province_name(province):
    """清理省份名称，将自治区等全称简化为常用名称"""
    if not province:
        return province
    # 去除"省"、"市"后缀
    province = province.replace('省', '').replace('市', '')
    # 简化自治区名称
    province = province.replace('内蒙古自治区', '内蒙古')
    province = province.replace('宁夏回族自治区', '宁夏')
    province = province.replace('广西壮族自治区', '广西')
    province = province.replace('新疆维吾尔自治区', '新疆')
    province = province.replace('西藏自治区', '西藏')
    return province.strip()

def parse_csv(file_path):
    encoding = detect_encoding(file_path)
    results = []
    with open(file_path, 'r', encoding=encoding, errors='replace') as f:
        reader = csv.DictReader(f)
        for row in reader:
            cleaned = {}
            for k, v in row.items():
                if k:
                    cleaned[k.strip()] = v.strip() if v else ''
            results.append(cleaned)
    return results

def parse_xlsx(file_path, header_row=0, data_start=None):
    """解析xlsx文件，header_row是列名所在行，data_start是数据起始行"""
    import openpyxl
    wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    wb.close()
    
    if not rows:
        return []
    
    # 获取列名
    headers = [str(h).strip() if h is not None else '' for h in rows[header_row]]
    
    # 数据从指定行开始
    if data_start is None:
        data_start = header_row + 1
    
    results = []
    for row in rows[data_start:]:
        item = {}
        for i, val in enumerate(row):
            if i < len(headers) and headers[i]:
                item[headers[i]] = str(val).strip() if val is not None else ''
        if any(v for v in item.values()):
            results.append(item)
    
    return results

def parse_xls(file_path, header_row=0, data_start=None):
    """解析xls文件"""
    import xlrd
    wb = xlrd.open_workbook(file_path)
    ws = wb.sheet_by_index(0)
    
    headers = [str(ws.cell_value(header_row, c)).strip() for c in range(ws.ncols)]
    
    if data_start is None:
        data_start = header_row + 1
    
    results = []
    for i in range(data_start, ws.nrows):
        item = {}
        for c in range(ws.ncols):
            if headers[c]:
                item[headers[c]] = str(ws.cell_value(i, c)).strip()
        if any(v for v in item.values()):
            results.append(item)
    
    return results

# ========== 各省份专用解析器 ==========

def process_zhejiang(file_path):
    """浙江CSV: 院校名称,专业名称,省份,年份,最低分,最高分,平均分,最低位次,批次,选科要求"""
    raw = parse_csv(file_path)
    results = []
    for row in raw:
        try:
            results.append({
                'university': row.get('院校名称', ''),
                'major': row.get('专业名称', ''),
                'province': '浙江',
                'year': int(float(row.get('year', row.get('年份', 0)))),
                'minScore': float(row.get('最低分', 0) or 0),
                'maxScore': float(row.get('最高分', 0) or 0),
                'avgScore': float(row.get('平均分', 0) or 0),
                'minRank': int(float(row.get('最低位次', 0) or 0)),
                'batch': row.get('批次', ''),
                'subjectRequirement': row.get('选科要求', ''),
                'dataSource': '浙江省教育考试院',
                'updateTime': datetime.now().strftime('%Y-%m-%d')
            })
        except:
            continue
    return results

def process_anhui(file_path):
    """安徽CSV"""
    raw = parse_csv(file_path)
    results = []
    for row in raw:
        try:
            results.append({
                'university': row.get('院校名称', ''),
                'major': row.get('专业名称', ''),
                'province': '安徽',
                'year': int(float(row.get('年份', 0))),
                'minScore': float(row.get('最低分', 0) or 0),
                'maxScore': float(row.get('最高分', 0) or 0),
                'avgScore': float(row.get('平均分', 0) or 0),
                'minRank': int(float(row.get('最低位次', 0) or 0)),
                'batch': row.get('批次', ''),
                'subjectRequirement': row.get('选科要求', ''),
                'dataSource': '安徽省教育考试院',
                'updateTime': datetime.now().strftime('%Y-%m-%d')
            })
        except:
            continue
    return results

def process_hebei(file_path, year, subject_type):
    """河北xlsx: Row2=header, Row5+=data. Cols: 院校代号(0), 院校名称(1), 专业代号(2), 专业名称(3), 投档最低分(4)"""
    import openpyxl
    wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    wb.close()
    
    results = []
    for row in rows[5:]:  # 数据从第5行开始
        vals = [str(v).strip() if v is not None else '' for v in row]
        if len(vals) < 5 or not vals[1] or not vals[3]:
            continue
        try:
            score = float(vals[4]) if vals[4] else 0
        except:
            continue
        
        results.append({
            'university': clean_university_name(vals[1]),
            'major': vals[3],
            'province': '河北',
            'year': year,
            'minScore': score,
            'maxScore': 0,
            'avgScore': 0,
            'minRank': 0,
            'batch': '本科批',
            'subjectRequirement': subject_type,
            'dataSource': '河北省教育考试院',
            'updateTime': datetime.now().strftime('%Y-%m-%d')
        })
    
    return results

def process_liaoning(file_path, year, subject_type):
    """辽宁xlsx: Row2=header(院校编号,招生院校,专业编号,招生专业,投档最低分), Row5+=data"""
    import openpyxl
    wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    wb.close()
    
    # 辽宁格式: Row0=标题, Row1=说明, Row2=列头, Row3-4=子列头, Row5+=数据
    # 列: 院校编号(0), 招生院校(1), 专业编号(2), 招生专业(3), 投档最低分(4)
    results = []
    for row in rows[5:]:
        vals = [str(v).strip() if v is not None else '' for v in row]
        if len(vals) < 5:
            continue
        
        univ = vals[1]
        major = vals[3]
        score_str = vals[4]
        
        if not univ or not major or not score_str:
            continue
        
        try:
            score = float(score_str)
        except:
            continue
        
        results.append({
            'university': clean_university_name(univ),
            'major': major,
            'province': '辽宁',
            'year': year,
            'minScore': score,
            'maxScore': 0,
            'avgScore': 0,
            'minRank': 0,
            'batch': '本科批',
            'subjectRequirement': subject_type,
            'dataSource': '辽宁省教育考试院',
            'updateTime': datetime.now().strftime('%Y-%m-%d')
        })
    
    return results

def process_shandong(file_path, year):
    """山东xls: Row0=title, Row1=header, Row2+=data
    2023/2024格式: 专业(1), 院校(2), 投档计划数(3), 投档最低位次(4)
    2025格式: 专业代号及名称(0), 院校代号及名称(1), 投档计划数(2), 最低位次(3)
    院校名格式如: "A001北京大学", 专业格式如: "17文科试验班类(不限选考科目类专业)"
    """
    import xlrd
    wb = xlrd.open_workbook(file_path)
    ws = wb.sheet_by_index(0)
    
    # 检测列结构：看第1行的header，找到各列的实际位置
    header_vals = [str(ws.cell_value(1, c)).strip() for c in range(ws.ncols)]
    
    # 动态查找列位置
    major_col = univ_col = rank_col = -1
    for c, h in enumerate(header_vals):
        if '专业' in h:
            major_col = c
        elif '院校' in h:
            univ_col = c
        elif '位次' in h:
            rank_col = c
    
    # 如果没找到，用默认值
    if major_col < 0: major_col = 1
    if univ_col < 0: univ_col = 2
    if rank_col < 0: rank_col = 4
    
    results = []
    for i in range(2, ws.nrows):
        vals = [str(ws.cell_value(i, c)).strip() for c in range(ws.ncols)]
        if len(vals) <= max(major_col, univ_col, rank_col):
            continue
        
        univ_raw = vals[univ_col]
        major_raw = vals[major_col]
        rank_str = vals[rank_col]
        
        if not univ_raw or not major_raw:
            continue
        
        # 清理院校名: "A001北京大学" -> "北京大学"
        univ_name = re.sub(r'^[A-Z0-9]+', '', univ_raw)
        
        # 清理专业名: "17文科试验班类(不限选考科目类专业)" -> "文科试验班类"
        major_name = re.sub(r'^\d+', '', major_raw)
        # 保留括号内的选科要求信息
        subject_match = re.search(r'\((.+?)\)', major_name)
        subject_req = subject_match.group(1) if subject_match else ''
        
        try:
            rank = int(float(rank_str)) if rank_str else 0
        except:
            rank = 0
        
        results.append({
            'university': clean_university_name(univ_name),
            'major': major_name,
            'province': '山东',
            'year': year,
            'minScore': 0,
            'maxScore': 0,
            'avgScore': 0,
            'minRank': rank,
            'batch': '普通类常规批',
            'subjectRequirement': subject_req,
            'dataSource': '山东省教育招生考试院',
            'updateTime': datetime.now().strftime('%Y-%m-%d')
        })
    
    return results

def process_jiangsu(file_path, year, subject_type):
    """江苏xls: Row2=header, Row5+=data. Cols: 院校代号(0), 院校专业组(1), 投档最低分(2)"""
    import xlrd
    wb = xlrd.open_workbook(file_path)
    ws = wb.sheet_by_index(0)
    
    results = []
    for i in range(5, ws.nrows):  # 数据从第5行开始
        vals = [str(ws.cell_value(i, c)).strip() for c in range(ws.ncols)]
        if len(vals) < 3:
            continue
        
        univ_group = vals[1] if len(vals) > 1 else ''
        score_str = vals[2] if len(vals) > 2 else ''
        
        if not univ_group or not score_str:
            continue
        
        try:
            score = float(score_str)
        except:
            continue
        
        # 从 "院校专业组" 中提取院校名称
        # 格式如: "河海大学01专业组(不限)"
        univ_match = re.match(r'^(.+?)(\d+专业组)', univ_group)
        univ_name = univ_match.group(1) if univ_match else univ_group
        
        # 提取选科要求
        subject_match = re.search(r'\((.+?)\)', univ_group)
        subject_req = subject_match.group(1) if subject_match else subject_type
        
        results.append({
            'university': clean_university_name(univ_name),
            'major': univ_group,  # 江苏的数据是按专业组的，不是具体专业
            'province': '江苏',
            'year': year,
            'minScore': score,
            'maxScore': 0,
            'avgScore': 0,
            'minRank': 0,
            'batch': '本科批',
            'subjectRequirement': subject_req,
            'dataSource': '江苏省教育考试院',
            'updateTime': datetime.now().strftime('%Y-%m-%d')
        })
    
    return results

def process_standard_csv(file_path, province_name):
    """处理标准化格式的CSV文件（院校名称,专业名称,省份,年份,最低分,最高分,平均分,最低位次,批次,选科要求）"""
    raw = parse_csv(file_path)
    results = []
    for row in raw:
        try:
            # 省份字段可能带"省"字，需要清理
            raw_province = row.get('省份', province_name)
            raw_province = clean_province_name(raw_province)
            
            score_str = row.get('最低分', '0')
            # 处理可能的小数分数
            score = float(score_str) if score_str else 0
            
            max_score_str = row.get('最高分', '0')
            max_score = float(max_score_str) if max_score_str else 0
            
            avg_score_str = row.get('平均分', '0')
            avg_score = float(avg_score_str) if avg_score_str else 0
            
            rank_str = row.get('最低位次', '0')
            rank = int(float(rank_str)) if rank_str else 0
            
            year_str = row.get('年份', '0')
            year = int(float(year_str)) if year_str else 0
            
            results.append({
                'university': row.get('院校名称', ''),
                'major': row.get('专业名称', ''),
                'province': raw_province,
                'year': year,
                'minScore': score,
                'maxScore': max_score,
                'avgScore': avg_score,
                'minRank': rank,
                'batch': row.get('批次', ''),
                'subjectRequirement': row.get('选科要求', ''),
                'dataSource': '{}教育考试院'.format(province_name),
                'updateTime': datetime.now().strftime('%Y-%m-%d')
            })
        except:
            continue
    return results

def process_hubei(file_path):
    """湖北CSV: 列名有科类、专业组号、备注等额外字段"""
    raw = parse_csv(file_path)
    results = []
    for row in raw:
        try:
            province = row.get('省份', '湖北')
            province = clean_province_name(province)
            
            score_str = row.get('最低分', '0')
            score = float(score_str) if score_str else 0
            
            max_score_str = row.get('最高分', '0')
            max_score = float(max_score_str) if max_score_str else 0
            
            avg_score_str = row.get('平均分', '0')
            avg_score = float(avg_score_str) if avg_score_str else 0
            
            rank_str = row.get('最低位次', '0')
            rank = int(float(rank_str)) if rank_str else 0
            
            year_str = row.get('年份', '0')
            year = int(float(year_str)) if year_str else 0
            
            # 湖北的科类信息在单独列
            subject_req = row.get('选科要求', '')
            if not subject_req:
                subject_req = row.get('科类', '')
            
            # 专业名称可能包含专业组号
            major = row.get('专业名称', '')
            group_num = row.get('专业组号', '')
            if group_num and major:
                major = '{}({})'.format(major, group_num)
            
            results.append({
                'university': row.get('院校名称', ''),
                'major': major,
                'province': province,
                'year': year,
                'minScore': score,
                'maxScore': max_score,
                'avgScore': avg_score,
                'minRank': rank,
                'batch': row.get('批次', '本科批'),
                'subjectRequirement': subject_req,
                'dataSource': '湖北省教育考试院',
                'updateTime': datetime.now().strftime('%Y-%m-%d')
            })
        except:
            continue
    return results

def main():
    print('=' * 60)
    print('高考数据处理脚本 - 完整版')
    print('=' * 60)
    
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    all_data = []
    stats = {}
    
    # ========== 浙江 ==========
    print('\n处理浙江数据...')
    zj_file = os.path.join(DATA_DIR, '浙江/浙江省2023-2025年本科批次投档分数线.csv')
    if os.path.exists(zj_file):
        data = process_zhejiang(zj_file)
        all_data.extend(data)
        stats['浙江'] = len(data)
        print(f'  浙江: {len(data)} 条')
    
    # ========== 安徽 ==========
    print('\n处理安徽数据...')
    ah_file = os.path.join(DATA_DIR, '安徽/安徽省本科批次投档线数据.csv')
    if os.path.exists(ah_file):
        data = process_anhui(ah_file)
        all_data.extend(data)
        stats['安徽'] = len(data)
        print(f'  安徽: {len(data)} 条')
    
    # ========== 河北 ==========
    print('\n处理河北数据...')
    hb_dir = os.path.join(DATA_DIR, '河北')
    hb_files = {
        ('2023_history.xlsx', 2023, '历史'): '历史',
        ('2023_physics.xlsx', 2023, '物理'): '物理',
        ('2024_history.xlsx', 2024, '历史'): '历史',
        ('2024_physics.xlsx', 2024, '物理'): '物理',
        ('2025_history.xlsx', 2025, '历史'): '历史',
        ('2025_physics.xlsx', 2025, '物理'): '物理',
    }
    hb_count = 0
    for (fname, year, subj), _ in hb_files.items():
        fpath = os.path.join(hb_dir, fname)
        if os.path.exists(fpath):
            data = process_hebei(fpath, year, subj)
            all_data.extend(data)
            hb_count += len(data)
            print(f'  {fname}: {len(data)} 条')
    stats['河北'] = hb_count
    
    # ========== 辽宁 ==========
    print('\n处理辽宁数据...')
    ln_dir = os.path.join(DATA_DIR, '辽宁')
    ln_files = [
        ('2023_history.xlsx', 2023, '历史'),
        ('2023_physics.xlsx', 2023, '物理'),
        ('2025_history_decrypted.xlsx', 2025, '历史'),
        ('2025_physics_decrypted.xlsx', 2025, '物理'),
    ]
    # 2024年的在子目录
    ln_subdir_files = [
        ('2024_history/2024年辽宁省普通高等学校招生录取普通类本科批（历史学科类）投档最低分.xlsx', 2024, '历史'),
        ('2024_physics/2024年辽宁省普通高等学校招生录取普通类本科批（物理学科类）投档最低分.xlsx', 2024, '物理'),
    ]
    ln_count = 0
    for fname, year, subj in ln_files:
        fpath = os.path.join(ln_dir, fname)
        if os.path.exists(fpath):
            data = process_liaoning(fpath, year, subj)
            all_data.extend(data)
            ln_count += len(data)
            print(f'  {fname}: {len(data)} 条')
    for fname, year, subj in ln_subdir_files:
        fpath = os.path.join(ln_dir, fname)
        if os.path.exists(fpath):
            data = process_liaoning(fpath, year, subj)
            all_data.extend(data)
            ln_count += len(data)
            print(f'  {fname}: {len(data)} 条')
    stats['辽宁'] = ln_count
    
    # ========== 山东 ==========
    print('\n处理山东数据...')
    sd_file = os.path.join(DATA_DIR, '山东/山东省本科批次投档分数线.csv')
    if os.path.exists(sd_file):
        # 山东现在是CSV格式
        raw = parse_csv(sd_file)
        sd_data = []
        for row in raw:
            try:
                province = row.get('省份', '山东')
                province = clean_province_name(province)
                
                year_str = row.get('年份', '0')
                year = int(float(year_str)) if year_str else 0
                
                score_str = row.get('最低分', '0')
                score = float(score_str) if score_str else 0
                
                max_score_str = row.get('最高分', '0')
                max_score = float(max_score_str) if max_score_str else 0
                
                avg_score_str = row.get('平均分', '0')
                avg_score = float(avg_score_str) if avg_score_str else 0
                
                rank_str = row.get('最低位次', '0')
                rank = int(float(rank_str)) if rank_str else 0
                
                sd_data.append({
                    'university': row.get('院校名称', ''),
                    'major': row.get('专业名称', ''),
                    'province': province,
                    'year': year,
                    'minScore': score,
                    'maxScore': max_score,
                    'avgScore': avg_score,
                    'minRank': rank,
                    'batch': row.get('批次', '普通类常规批'),
                    'subjectRequirement': row.get('选科要求', ''),
                    'dataSource': '山东省教育招生考试院',
                    'updateTime': datetime.now().strftime('%Y-%m-%d')
                })
            except:
                continue
        all_data.extend(sd_data)
        stats['山东'] = len(sd_data)
        print(f'  山东: {len(sd_data)} 条')
    
    # ========== 江苏 ==========
    print('\n处理江苏数据...')
    js_dir = os.path.join(DATA_DIR, '江苏')
    js_files = [
        ('2023_历史类_投档线.xls', 2023, '历史'),
        ('2023_物理类_投档线.xls', 2023, '物理'),
        ('2024_历史类_投档线.xls', 2024, '历史'),
        ('2024_物理类_投档线.xls', 2024, '物理'),
    ]
    js_count = 0
    for fname, year, subj in js_files:
        fpath = os.path.join(js_dir, fname)
        if os.path.exists(fpath):
            data = process_jiangsu(fpath, year, subj)
            all_data.extend(data)
            js_count += len(data)
            print(f'  {fname}: {len(data)} 条')
    stats['江苏'] = js_count
    
    # ========== 新增省份（标准化CSV格式） ==========
    standard_provinces = [
        ('广东', '广东省2023-2025年本科批次投档分数线.csv'),
        ('江西', '江西省本科投档线数据.csv'),
        ('河南', '河南省本科批次投档线_2023_2025_最终.csv'),
        ('海南', '海南省本科批投档线_2023_2025.csv'),
        ('湖南', '湖南省本科批投档分数线_2023_2024_2025.csv'),
        ('甘肃', '甘肃省本科批次投档线_2023_2025_最终.csv'),
        ('福建', '福建省高校专业级录取分_2023_2025.csv'),
        ('贵州', '贵州省本科批次投档线_2023_2025.csv'),
        ('陕西', '陕西省本科批次投档线_专业级_2023_2025.csv'),
        ('黑龙江', '黑龙江_本科批_投档分数线_2023_2025.csv'),
    ]
    
    for province, filename in standard_provinces:
        print('\n处理{}数据...'.format(province))
        filepath = os.path.join(DATA_DIR, province, filename)
        if os.path.exists(filepath):
            data = process_standard_csv(filepath, province)
            all_data.extend(data)
            stats[province] = len(data)
            print(f'  {province}: {len(data)} 条')
        else:
            print(f'  文件不存在: {filepath}')
    
    # ========== 湖北（特殊格式） ==========
    print('\n处理湖北数据...')
    hubei_file = os.path.join(DATA_DIR, '湖北/湖北省本科批次投档线_2023_2025.csv')
    if os.path.exists(hubei_file):
        data = process_hubei(hubei_file)
        all_data.extend(data)
        stats['湖北'] = len(data)
        print(f'  湖北: {len(data)} 条')
    
    # ========== 青海（全国高校数据，列顺序不同） ==========
    print('\n处理青海/全国数据...')
    qinghai_file = os.path.join(DATA_DIR, '青海/全国高校专业级录取分_2023_2025_最终版.csv')
    if os.path.exists(qinghai_file):
        # 这个文件的省份在第一列，需要特殊处理
        raw = parse_csv(qinghai_file)
        qh_data = []
        for row in raw:
            try:
                province = row.get('省份', '')
                province = clean_province_name(province)
                
                score_str = row.get('最低分', '0')
                score = float(score_str) if score_str else 0
                
                max_score_str = row.get('最高分', '0')
                max_score = float(max_score_str) if max_score_str else 0
                
                avg_score_str = row.get('平均分', '0')
                avg_score = float(avg_score_str) if avg_score_str else 0
                
                rank_str = row.get('最低位次', '0')
                rank = int(float(rank_str)) if rank_str else 0
                
                year_str = row.get('年份', '0')
                year = int(float(year_str)) if year_str else 0
                
                qh_data.append({
                    'university': row.get('院校名称', ''),
                    'major': row.get('专业名称', ''),
                    'province': province,
                    'year': year,
                    'minScore': score,
                    'maxScore': max_score,
                    'avgScore': avg_score,
                    'minRank': rank,
                    'batch': row.get('批次', ''),
                    'subjectRequirement': row.get('选科要求', ''),
                    'dataSource': '各省教育考试院',
                    'updateTime': datetime.now().strftime('%Y-%m-%d')
                })
            except:
                continue
        all_data.extend(qh_data)
        stats['青海/全国'] = len(qh_data)
        print(f'  青海/全国: {len(qh_data)} 条')
    
    # ========== 汇总 ==========
    print(f'\n{"=" * 60}')
    print(f'总计: {len(all_data)} 条数据')
    print(f'{"=" * 60}')
    print('\n按省份统计:')
    for province, count in stats.items():
        print(f'  {province}: {count} 条')
    
    year_stats = {}
    for item in all_data:
        y = item.get('year', 0)
        year_stats[y] = year_stats.get(y, 0) + 1
    print('\n按年份统计:')
    for y in sorted(year_stats.keys()):
        print(f'  {y}: {year_stats[y]} 条')
    
    # 保存JSON
    output_file = os.path.join(OUTPUT_DIR, 'gaokao_data.json')
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(all_data, f, ensure_ascii=False, indent=2)
    print(f'\n数据已保存到: {output_file}')
    
    # 生成云函数导入代码（分批，每批50条以适应云数据库限制）
    batch_size = 50
    batches = [all_data[i:i+batch_size] for i in range(0, len(all_data), batch_size)]
    
    import_code = f"""// 高考数据导入代码 - 自动生成
// 数据来源: D:/高考数据
// 生成时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
// 总记录数: {len(all_data)} 条, 分 {len(batches)} 批次

const cloud = require('wx-server-sdk')
cloud.init({{ env: cloud.DYNAMIC_CURRENT_ENV }})
const db = cloud.database()
const _ = db.command

async function importBatch(data, batchNum) {{
  let ok = 0, fail = 0
  for (const d of data) {{
    try {{
      const r = await db.collection('admission_scores')
        .where({{ university: d.university, major: d.major, province: d.province, year: d.year }})
        .get()
      if (r.data.length > 0) {{
        await db.collection('admission_scores').doc(r.data[0]._id).update({{ data: {{ ...d, updatedAt: db.serverDate() }} }})
      }} else {{
        await db.collection('admission_scores').add({{ data: {{ ...d, createdAt: db.serverDate(), updatedAt: db.serverDate() }} }})
      }}
      ok++
    }} catch (e) {{
      fail++
    }}
  }}
  return {{ ok, fail }}
}}

exports.main = async (event, context) => {{
  const {{ batchIndex }} = event
  
  // 如果指定了批次索引，只导入该批次
  if (batchIndex !== undefined) {{
    const batches = {json.dumps([json.dumps(b, ensure_ascii=False) for b in batches], ensure_ascii=False)}
    if (batchIndex < 0 || batchIndex >= batches.length) {{
      return {{ code: -1, message: '批次索引无效', total: batches.length }}
    }}
    const data = JSON.parse(batches[batchIndex])
    const result = await importBatch(data, batchIndex)
    return {{ code: 0, batch: batchIndex, ...result }}
  }}
  
  // 默认导入所有批次（注意：云函数有超时限制，可能需要分多次调用）
  const batches = {json.dumps([json.dumps(b, ensure_ascii=False) for b in batches], ensure_ascii=False)}
  let totalOk = 0, totalFail = 0
  for (let i = 0; i < batches.length; i++) {{
    const data = JSON.parse(batches[i])
    const r = await importBatch(data, i)
    totalOk += r.ok
    totalFail += r.fail
    console.log(`批次 ${{i+1}}/${{batches.length}}: 成功${{r.ok}}, 失败${{r.fail}}`)
  }}
  return {{ code: 0, total: {len(all_data)}, success: totalOk, fail: totalFail, batches: {len(batches)} }}
}}
"""
    
    import_file = os.path.join(OUTPUT_DIR, 'import_gaokao_data.js')
    with open(import_file, 'w', encoding='utf-8') as f:
        f.write(import_code)
    print(f'导入代码已保存到: {import_file}')
    
    # 生成分批JSON文件（用于直接上传到云数据库控制台）
    for i, batch in enumerate(batches):
        batch_file = os.path.join(OUTPUT_DIR, f'batch_{i:03d}.json')
        with open(batch_file, 'w', encoding='utf-8') as f:
            json.dump(batch, f, ensure_ascii=False)
    print(f'已生成 {len(batches)} 个批次JSON文件')

if __name__ == '__main__':
    main()