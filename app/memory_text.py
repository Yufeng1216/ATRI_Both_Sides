"""The part of data/memory.md about you: sections with one fact a line (her_memory.py keeps them, brain.py adds to them)."""
import re

# The memory file's layout: sections, each holding "- 类别：内容" lines in this order.
# A line in a section without a known category belongs to the section itself (written as is).
MEMORY_SECTIONS = [
    ("基本资料", ["名字", "身份", "生日", "住在", "家人朋友"]),
    ("学习与项目", ["在做", "项目", "计划"]),
    ("偏好与习惯", ["喜欢", "讨厌", "作息", "私人偏好"]),
    ("约定与边界", ["约定", "边界"]),
    ("近况与其他", ["近况", "其他"]),
]
MEMORY_CATEGORIES = [c for _, cats in MEMORY_SECTIONS for c in cats]
_SECTION_OF = {c: name for name, cats in MEMORY_SECTIONS for c in cats}
_SECTION_NAMES = [name for name, _ in MEMORY_SECTIONS]


def parse_memory(text):
    """Memory items as "类别：内容" (or "区：内容" for a line with no category), from the
    sectioned file, the older one-heading-per-category file, or plain "- 类别：内容" lines."""
    items, under = [], None
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        head = re.match(r"^#+\s*(.+?)\s*$", line)
        if head:
            under = head.group(1)
            continue
        line = re.sub(r"^[-*•]\s*", "", line).replace(":", "：")
        key = line.split("：", 1)[0].strip() if "：" in line else ""
        if key in MEMORY_CATEGORIES or (key and key in _SECTION_NAMES):
            items.append(line)
        elif under in MEMORY_CATEGORIES or under in _SECTION_NAMES:
            items.append(f"{under}：{line}")
        else:
            items.append(f"其他：{line}")
    return items


def format_memory(items):
    """The sectioned file: ## 区, then its lines, categories in a fixed order."""
    sections = {name: [] for name in _SECTION_NAMES}
    for it in items:
        cat, _, value = it.partition("：")
        cat, value = cat.strip(), value.strip()
        if cat in _SECTION_NAMES:  # a line that belongs to the section itself
            sections[cat].append((len(MEMORY_CATEGORIES), value))
        elif cat in _SECTION_OF:
            sections[_SECTION_OF[cat]].append((MEMORY_CATEGORIES.index(cat), f"{cat}：{value}"))
        else:  # a category the model made up: keep it, under 近况与其他
            sections["近况与其他"].append((len(MEMORY_CATEGORIES), f"{cat}：{value}"))
    blocks = []
    for name in _SECTION_NAMES:
        lines = [text for _, text in sorted(sections[name], key=lambda x: x[0])]
        if lines:
            blocks.append(f"## {name}\n\n" + "\n".join(f"- {t}" for t in lines))
    return "\n\n".join(blocks)
