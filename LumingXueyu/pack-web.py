"""Package the self-contained browser client only. Never ship server or user data."""
from hashlib import sha256
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / 'assets'
OUT = ROOT / 'releases'
START = """<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="refresh" content="0;url=assets/index.html">
<title>鹿鸣学语 · 情境课堂 · 离线体验</title>
<style>body{margin:8vh auto;padding:20px;max-width:32em;font:18px/1.65 system-ui;color:#15404a;background:#eaf7f3}
a{display:inline-block;background:#006b60;color:#fff;padding:12px 22px;border-radius:15px;text-decoration:none}</style>
<h1>鹿鸣学语</h1><p>请先完整解压，保留本页旁边的 assets 文件夹。</p>
<a href="assets/index.html">进入离线体验</a></html>
"""
GUIDE = """鹿鸣学语 · 情境课堂 · 离线体验
英语和西班牙语  |  本地开发版  |  仅供内部体验

一、请先完整解压，再用电脑上的 Chrome 或 Edge 打开“打开鹿鸣学语.html”。
    如果没有跳转，请打开 assets 文件夹中的 index.html。请勿直接在压缩包里运行。
    本包内含学习页面和音视频。游客练习可离线使用，无需账号和服务器。
    账号、家庭班级、云端服务和需授权的录音功能另有使用条件。

二、先试两次车站改点
    在“英语 → 成人实用 → 生活阅读”里打开“火车改点通知”。先看车票，再听变更。
    试着告诉朋友新的时间和站台。可自己说、拼词块，或打字写整句。
    回顾页点“再听一条 · 火车又换站台了”。听到的是又一次变更。先记时间，再把时间和站台说给朋友。
    练习不会真的给别人发消息。打字后可以逐处对照修改、撤销，或收起示范再试。
    想单独练一句，点“遮住短语，听原句填空”。收藏的表达也可以到“实战 → 词汇本”查。

三、日常练习
    “全部课程”里可以搜“车票”“会议室”“运费”等关键词，也可以点“课前热身 · 练三句”。
    有到期项目时，在“实战”里点“自选复习”，可以只练某个主题或上次需要帮助的项目。
    练习记录保存在本机。新功能包括 66 份生活阅读、66 条留言、222 组对比例句和 132 张新词卡。

四、想练点餐，可以进入“实战 → 临场应对 → 点一份合适的晚餐”。
    先问面里有什么，或先问有没有不含肉的盖饭。两个开场会听到不同的答复。
    可点选，也可点“自己写”隐藏选项。先试着写 What do the noodles come with?
    接着写 No beef, no chili, just mushrooms. 最后写 To go, please. 每次等对方答完再回复。
    遇到误会可以改口。听不清可用慢速、看原文或看中文。
    改口或用过提示的句子，结束后可单独练。其余句子从明天起复习。这次不看选项，自己试着接话。
    在首页“选实用目标”或“实战”里，可练词、演角色、换个场景说和练听力。
    在“我的进度 → 实战足迹”点选日期，查看未来七天的复习安排。逾期项目会归到今天。
    要试西班牙语，可以在首次进入时选择，也可以从右上方的学习档案切换。

五、出门在外，点“实战 → 查一句”。可以搜“买单”“说慢点”“空调坏了”或“运费”。
    点“出示”放大字给对方看。点标题看三句对话，先听两句，试着自己接一句。
    这里查的是 60 组预先写好的用语。可切换英西语或收藏，不会改变课程。搜索词不会写入档案。

六、游客记录和实战进度保存在本机浏览器。建议固定解压目录和浏览器，避免使用无痕窗口。
    换目录、换浏览器、清理数据或更新前，点右上角头像，再点“我的学习档案 → 导出本机游客档案”。
    勾选实战记录可带上完成情况、复习安排、实用目标和收藏，不包含进行中的练习、输入草稿或跟读录音。
    以后可用“迁入或切换游客档案”读取 JSON，核对后另存为游客副本。妥善保管未加密的档案文件。

七、在临场应对里，对方会根据你的选择给出事先写好的回复。英文和西语示范由本机语音模型合成。
    打字只核对已收录的表达。口语由本人对照示范，不提供自动发音评级。
    内容和语音仍需教研听审。包内前端可直接读取，请勿公开分发。
"""


def inputs():
    if ASSETS.resolve() != ASSETS:
        raise ValueError('Linked client directory')
    index = (ASSETS / 'index.html').read_text(encoding='utf-8')
    linked = re.findall(r'(?:src|href)="([^"]+)"', index)
    if len(linked) != len(set(linked)) or any(not (ASSETS / name).is_file() for name in linked):
        raise ValueError('Missing or duplicate client reference')
    known = set(linked) | {'index.html', 'film-tracks.json'}
    for path in sorted(ASSETS.iterdir()):
        if path.name == '.DS_Store':
            continue
        if path.resolve() != path or not path.is_file() or not re.fullmatch(r'[A-Za-z0-9_-]+\.[a-z0-9]+', path.name):
            raise ValueError('Unexpected client path ' + path.name)
        if path.suffix not in {'.m4a', '.mp4', '.svg', '.png'} and path.name not in known:
            raise ValueError('Unlisted client file ' + path.name)
        if path.suffix not in {'.js', '.css', '.html', '.json', '.m4a', '.mp4', '.svg', '.png'}:
            raise ValueError('Unexpected client type ' + path.name)
        yield 'assets/' + path.name, path.read_bytes()
    yield '打开鹿鸣学语.html', START.encode()
    yield '使用说明.txt', GUIDE.replace('\n', '\r\n').encode('utf-8-sig')


def build(destination=OUT):
    destination.mkdir(exist_ok=True)
    if destination.resolve() != destination:
        raise ValueError('Linked output directory')
    path = destination / '鹿鸣学语-情境课堂-离线体验.zip'
    fingerprints = {name: sha256(data).digest() for name, data in inputs()}
    if not path.exists():
        with ZipFile(path, 'x') as archive:
            for name, data in inputs():
                entry = ZipInfo(name)
                entry.external_attr = 0o100644 << 16
                codec = ZIP_STORED if name.endswith(('.mp4', '.m4a')) else ZIP_DEFLATED
                archive.writestr(entry, data, compress_type=codec)
    # Never replace a previous build by accident. Verify even on a second run.
    if not path.is_file() or path.resolve() != path:
        raise ValueError('Unexpected output path')
    with ZipFile(path) as archive:
        if archive.namelist() != list(fingerprints):
            raise ValueError('File list differs. Preserve the previous build under a new name before rebuilding.')
        for name, checksum in fingerprints.items():
            if sha256(archive.read(name)).digest() != checksum:
                raise ValueError('Content differs for ' + name + '. Preserve the previous build before rebuilding.')
    print('Verified', len(fingerprints), 'files,', path.stat().st_size, 'bytes')
    print(path)


if __name__ == '__main__':
    build()
