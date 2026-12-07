"""Bounded read-only Mach-O metadata parsing; never executes the installed binary.

Follows Apple's mach-o/fat.h, loader.h: 64-bit main executable slices,
CPU_TYPE_ARM64/X86_64 and exactly one LC_BUILD_VERSION PLATFORM_IOSSIMULATOR=7.
The earlier exact e48 static inspector used the same CPU/platform layout;
this reader additionally handles both endian fat32/fat64 and validates bounds.
"""
import hashlib,mmap,os,re,stat,struct
from pathlib import Path

MAX_FILE_BYTES=256*1024*1024
MAX_SLICES=8
MAX_COMMANDS=8192
MAX_LOAD_BYTES=16*1024*1024
MAX_BUILD_TOOLS=128
CPUS={0x01000007:'x86_64',0x0100000c:'arm64'}
FAT={b'\xca\xfe\xba\xbe':('>',False),b'\xbe\xba\xfe\xca':('<',False),
     b'\xca\xfe\xba\xbf':('>',True),b'\xbf\xba\xfe\xca':('<',True)}
THIN64={b'\xcf\xfa\xed\xfe':'<',b'\xfe\xed\xfa\xcf':'>'}

class InstalledMachOError(ValueError):
    pass

def need(condition,code):
    if not condition:raise InstalledMachOError(code)

def thin_slice(data,offset,length,expected_cpu=None,expected_subtype=None):
    need(length>=32 and 0<=offset<=len(data)-length,'installed_macho_slice_bounds')
    endian=THIN64.get(bytes(data[offset:offset+4]))
    need(endian is not None,'installed_macho_thin64_required')
    magic,cpu,subtype,filetype,ncmds,load_bytes,flags,reserved=struct.unpack_from(endian+'8I',data,offset)
    need(cpu in CPUS,'installed_macho_unsupported_cpu')
    need((expected_cpu is None or cpu==expected_cpu)and(expected_subtype is None or subtype==expected_subtype),
         'installed_macho_fat_thin_cpu_mismatch')
    need(filetype==2 and reserved==0,'installed_macho_main_executable_required')
    need(1<=ncmds<=MAX_COMMANDS and 8*ncmds<=load_bytes<=MAX_LOAD_BYTES
         and 32+load_bytes<=length,'installed_macho_load_command_bounds')
    cursor,end=offset+32,offset+32+load_bytes
    platforms=[]
    for _ in range(ncmds):
        need(cursor+8<=end,'installed_macho_load_command_truncated')
        command,size=struct.unpack_from(endian+'2I',data,cursor)
        need(size>=8 and size%8==0 and size<=end-cursor,'installed_macho_load_command_size')
        if command==0x32:
            need(size>=24,'installed_macho_build_version_truncated')
            platform,minimum,sdk,tools=struct.unpack_from(endian+'4I',data,cursor+8)
            need(tools<=MAX_BUILD_TOOLS and size==24+8*tools,'installed_macho_build_tool_bounds')
            platforms.append(platform)
        cursor+=size
    need(cursor==end,'installed_macho_load_command_end_mismatch')
    need(platforms==[7],'installed_macho_simulator_platform7_required')
    return {'architecture':CPUS[cpu],'platform':7}

def inspect_macho(data,expected_architecture):
    need(expected_architecture in CPUS.values(),'installed_host_architecture_unsupported')
    total=len(data)
    need(32<=total<=MAX_FILE_BYTES,'installed_macho_file_size_bound')
    magic=bytes(data[:4]);fat=FAT.get(magic)
    if fat is None:
        slices=[thin_slice(data,0,total)]
    else:
        endian,wide=fat
        count=struct.unpack_from(endian+'I',data,4)[0]
        entry_size=32 if wide else 20
        table_end=8+count*entry_size
        need(1<=count<=MAX_SLICES and table_end<=total,'installed_macho_fat_table_bounds')
        entries=[];cpus=set()
        for index in range(count):
            values=struct.unpack_from(endian+('IIQQII'if wide else '5I'),data,8+index*entry_size)
            cpu,subtype,start,length,alignment=values[:5]
            need(not wide or values[5]==0,'installed_macho_fat_reserved_nonzero')
            need(cpu in CPUS and cpu not in cpus,'installed_macho_fat_cpu_ambiguous')
            cpus.add(cpu)
            need(alignment<=(63 if wide else 31)and start%(1<<alignment)==0,'installed_macho_fat_alignment')
            need(start>=table_end and length>=32 and start<=total-length,'installed_macho_fat_slice_bounds')
            entries.append((start,length,cpu,subtype))
        ordered=sorted(entries)
        need(all(a[0]+a[1]<=b[0]for a,b in zip(ordered,ordered[1:])),'installed_macho_fat_slices_overlap')
        slices=[thin_slice(data,start,length,cpu,subtype)for start,length,cpu,subtype in entries]
    architectures=sorted(item['architecture']for item in slices)
    need(expected_architecture in architectures,'installed_simulator_host_arch_missing')
    return {'architectures':architectures,'platform':7,'slices':len(slices),'binaryExecuted':False}

def inspect_installed_macho(path,expected_architecture,expected_sha256):
    need(isinstance(expected_sha256,str)and re.fullmatch('[0-9a-f]{64}',expected_sha256),'installed_executable_hash_pin_required')
    path=Path(path)
    need(not path.is_symlink(),'installed_executable_symlink_refused')
    with path.open('rb')as stream:
        before=os.fstat(stream.fileno())
        need(stat.S_ISREG(before.st_mode)and 32<=before.st_size<=MAX_FILE_BYTES,'installed_executable_invalid_file')
        with mmap.mmap(stream.fileno(),0,access=mmap.ACCESS_READ)as data:
            summary=inspect_macho(data,expected_architecture)
            need(hashlib.sha256(data).hexdigest()==expected_sha256,'installed_executable_mismatch')
            after=os.fstat(stream.fileno())
            need((before.st_dev,before.st_ino,before.st_size,before.st_mtime_ns)==
                 (after.st_dev,after.st_ino,after.st_size,after.st_mtime_ns),'installed_executable_changed_during_inspection')
    return summary
