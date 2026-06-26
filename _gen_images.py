#!/usr/bin/env python3
"""生成缺失的图片资源文件"""
import struct
import zlib
import os

def create_png(width, height, color_rgba, filepath):
    """创建一个纯色的PNG图片文件"""
    # PNG 文件头
    png_header = b'\x89PNG\r\n\x1a\n'
    
    # IHDR 块
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)  # 8bit RGBA
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data) & 0xffffffff
    ihdr_chunk = struct.pack('>I', 13) + b'IHDR' + ihdr_data + struct.pack('>I', ihdr_crc)
    
    # IDAT 块 - 图像数据
    raw_data = b''
    for y in range(height):
        raw_data += b'\x00'  # filter byte (None)
        for x in range(width):
            raw_data += bytes(color_rgba)
    
    compressed = zlib.compress(raw_data)
    idat_crc = zlib.crc32(b'IDAT' + compressed) & 0xffffffff
    idat_chunk = struct.pack('>I', len(compressed)) + b'IDAT' + compressed + struct.pack('>I', idat_crc)
    
    # IEND 块
    iend_crc = zlib.crc32(b'IEND') & 0xffffffff
    iend_chunk = struct.pack('>I', 0) + b'IEND' + struct.pack('>I', iend_crc)
    
    # 写入文件
    with open(filepath, 'wb') as f:
        f.write(png_header + ihdr_chunk + idat_chunk + iend_chunk)
    print(f'Created: {filepath}')

# 项目根目录
project_dir = os.path.dirname(os.path.abspath(__file__))

# 1. 创建 icon-search.png (32x32, 灰色搜索图标风格)
create_png(32, 32, (153, 153, 153, 255), os.path.join(project_dir, 'images', 'icon-search.png'))

# 2. 创建 default-avatar.png (64x64, 浅蓝灰色)
create_png(64, 64, (200, 210, 220, 255), os.path.join(project_dir, 'images', 'default-avatar.png'))

# 3. 创建 avatar-default.png (64x64, 浅蓝灰色)
create_png(64, 64, (200, 210, 220, 255), os.path.join(project_dir, 'images', 'avatar-default.png'))

# 4. 创建 images/schools/ 目录
schools_dir = os.path.join(project_dir, 'images', 'schools')
os.makedirs(schools_dir, exist_ok=True)
print(f'Created directory: {schools_dir}')

# 5. 创建 schools 目录下的占位图 (48x48, 浅蓝色)
create_png(48, 48, (220, 230, 240, 255), os.path.join(schools_dir, 'placeholder.png'))

print('\nAll missing image resources created successfully!')
