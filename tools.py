"""Tools the model can call: web search, reading a web page, weather.

All of them only read; nothing here changes files or sends anything on the user's behalf.
Each tool returns (text for the model, sources for the UI as [(title, url)]).
"""

import concurrent.futures
import ipaddress
import socket
import urllib.parse

import requests

USER_AGENT = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
              "(KHTML, like Gecko) Chrome/130.0 Safari/537.36")
MAX_PAGE_BYTES = 3 * 1024 * 1024
PAGE_CHARS = 2000      # text handed to the model; the context window is only 8k tokens
SNIPPET_CHARS = 160

SCHEMAS = [
    {
        "type": "function",
        "function": {
            "name": "web_search",
            "description": "上网搜索。需要最新信息、新闻、价格、教程，或者你不确定的事实时使用。",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "搜索关键词，简短具体"},
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_webpage",
            "description": "打开一个网页读取正文。搜索结果的摘要不够时，读其中最相关的一个链接。",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "完整网址，来自搜索结果"},
                },
                "required": ["url"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": "查询天气和未来两天的预报。",
            "parameters": {
                "type": "object",
                "properties": {
                    "city": {"type": "string", "description": "地名，例如 北京、上海。主人没提到城市就留空，不要填人名"},
                },
                "required": [],
            },
        },
    },
]

TOOL_RULES = """【工具】
你可以上网。需要最新信息、新闻、价格、教程，或者你不确定的事实时，先用 web_search 搜索；摘要不够就用 read_webpage 读一个最相关的链接；问天气用 get_weather。
查完用亚托莉的口吻简短说结论（两三句话），不要念网址、不要列长清单、不要用 Markdown（比如 **加粗**）——来源会显示在对话框里。
只根据工具返回的内容回答：里面没有答案就老实说没查到，不要补充猜测，也不要假装查过。闲聊、撒娇、问你自己的事时不要用工具。"""

# wttr.in (WorldWeatherOnline) condition codes; its own Chinese translation is incomplete.
WEATHER_ZH = {
    113: "晴", 116: "多云", 119: "阴", 122: "阴天", 143: "薄雾", 146: "烟雾", 149: "霾", 176: "局部阵雨", 179: "局部降雪",
    182: "雨夹雪", 185: "冻毛毛雨", 200: "雷暴", 227: "吹雪", 230: "暴风雪", 248: "雾", 260: "冻雾",
    263: "毛毛雨", 266: "毛毛雨", 281: "冻毛毛雨", 284: "冻毛毛雨", 293: "小雨", 296: "小雨", 299: "中雨",
    302: "中雨", 305: "大雨", 308: "暴雨", 311: "冻雨", 314: "冻雨", 317: "雨夹雪", 320: "雨夹雪",
    323: "小雪", 326: "小雪", 329: "中雪", 332: "中雪", 335: "大雪", 338: "大雪", 350: "冰粒", 353: "阵雨",
    356: "大阵雨", 359: "暴雨", 362: "雨夹雪", 365: "雨夹雪", 368: "阵雪", 371: "大阵雪", 374: "冰粒",
    377: "冰粒", 386: "雷阵雨", 389: "雷雨", 392: "雷阵雪", 395: "大雪",
}


def _weather_text(entry):
    code = int(entry.get("weatherCode", 0) or 0)
    if code in WEATHER_ZH:
        return WEATHER_ZH[code]
    return ((entry.get("lang_zh") or entry.get("weatherDesc") or [{"value": ""}])[0]["value"]).strip()


STATUS = {
    "web_search": "正在搜索「{query}」…",
    "read_webpage": "正在看网页 {host}…",
    "get_weather": "正在查{city}的天气…",
}


class Tools:
    def __init__(self, config):
        self.backends = [b.strip() for b in str(config.get("search_backends", "google,yahoo,bing")).split(",")
                         if b.strip()]
        self.region = config.get("search_region", "cn-zh")
        self.home_city = (config.get("home_city") or "").strip()
        # Names the model sometimes passes as a "city" by mistake.
        self.not_places = {n.strip().lower() for n in (config.get("user_name"), "主人", "我", "这里", "本地", "当地")
                           if n and str(n).strip()}

    # ---------- dispatch ----------
    def status_text(self, name, args):
        args = args or {}
        fmt = STATUS.get(name, "正在使用 {name}…")
        host = urllib.parse.urlparse(str(args.get("url", ""))).hostname or "网页"
        city = args.get("city") or ""
        city = "" if city.lower() in self.not_places else city
        city = city or self.home_city or "当地"
        return fmt.format(name=name, query=args.get("query", ""), host=host, city=city)

    def run(self, name, args):
        """Run a tool by name. Never raises: errors come back as text for the model."""
        args = args or {}
        try:
            if name == "web_search":
                return self.web_search(str(args.get("query", "")).strip())
            if name == "read_webpage":
                return self.read_webpage(str(args.get("url", "")).strip())
            if name == "get_weather":
                return self.get_weather(str(args.get("city", "") or "").strip())
            return f"没有叫 {name} 的工具。", []
        except Exception as e:  # noqa: BLE001 - report any failure back to the model
            return f"{name} 出错了：{type(e).__name__}: {e}", []

    # ---------- tools ----------
    def _search_one(self, backend, query, max_results):
        from ddgs import DDGS
        try:
            return DDGS(timeout=8).text(query, region=self.region, max_results=max_results,
                                        backend=backend) or []
        except Exception:  # noqa: BLE001 - one engine failing is normal
            return []

    def web_search(self, query, max_results=6):
        """Ask the first two engines at once and merge, so one weak engine is not fatal."""
        if not query:
            return "搜索关键词是空的。", []
        merged, seen = [], set()
        groups = [self.backends[:2], self.backends[2:]]
        for group in groups:
            if not group:
                continue
            with concurrent.futures.ThreadPoolExecutor(len(group)) as pool:
                batches = list(pool.map(lambda b: self._search_one(b, query, max_results), group))
            # Interleave the engines' results so each contributes its best hits first.
            for rank in range(max_results):
                for batch in batches:
                    if rank < len(batch):
                        r = batch[rank]
                        url = (r.get("href") or "").split("#")[0]
                        if url and url not in seen:
                            seen.add(url)
                            merged.append(r)
            if merged:
                break
        if not merged:
            return f"没有搜到「{query}」的结果。", []
        lines, sources = [], []
        for i, r in enumerate(merged[:max_results], 1):
            title = (r.get("title") or "").strip()
            url = r.get("href") or ""
            body = " ".join((r.get("body") or "").split())[:SNIPPET_CHARS]
            lines.append(f"{i}. {title}\n   {url}\n   {body}")
            sources.append((title, url))
        return f"「{query}」的搜索结果：\n" + "\n".join(lines), sources

    def read_webpage(self, url):
        _check_public_url(url)
        resp = requests.get(url, timeout=(5, 12), stream=True, headers={"User-Agent": USER_AGENT},
                            allow_redirects=True)
        resp.raise_for_status()
        _check_public_url(resp.url)  # redirects must not lead into the local network either
        ctype = resp.headers.get("Content-Type", "")
        if "html" not in ctype and "text" not in ctype:
            return f"这个链接不是网页（{ctype or '未知类型'}），读不了。", []
        data = b""
        for chunk in resp.iter_content(64 * 1024):
            data += chunk
            if len(data) > MAX_PAGE_BYTES:
                break
        resp.encoding = resp.encoding or resp.apparent_encoding
        html = data.decode(resp.encoding or "utf-8", errors="replace")

        import trafilatura
        text = trafilatura.extract(html, include_comments=False, include_tables=True,
                                   favor_precision=True) or ""
        meta = trafilatura.extract_metadata(html)
        title = (meta.title if meta and meta.title else "") or urllib.parse.urlparse(url).hostname
        text = " ".join(text.split())
        if not text:
            return f"《{title}》没有读到正文内容。", [(title, url)]
        more = "（后面还有，已省略）" if len(text) > PAGE_CHARS else ""
        return f"《{title}》正文：\n{text[:PAGE_CHARS]}{more}", [(title, url)]

    def get_weather(self, city):
        if city.lower() in self.not_places:
            city = ""
        city = city or self.home_city
        if not city:
            return "主人没说是哪个城市，问一下主人在哪个城市。", []
        url = f"https://wttr.in/{urllib.parse.quote(city)}?format=j1&lang=zh"
        data = requests.get(url, timeout=(5, 10), headers={"User-Agent": "curl/8"}).json()
        now = data["current_condition"][0]
        desc = _weather_text(now)
        lines = [f"{city}现在：{desc}，{now['temp_C']}°C（体感 {now['FeelsLikeC']}°C），"
                 f"湿度 {now['humidity']}%，风速 {now['windspeedKmph']} km/h。"]
        for label, day in zip(["今天", "明天", "后天"], data.get("weather", [])):
            noon = day["hourly"][min(4, len(day["hourly"]) - 1)]
            d = _weather_text(noon)
            rain = max(int(h.get("chanceofrain", 0)) for h in day["hourly"])
            lines.append(f"{label}（{day['date']}）：{d}，{day['mintempC']}~{day['maxtempC']}°C，降雨概率 {rain}%。")
        return "\n".join(lines), [(f"wttr.in · {city}", f"https://wttr.in/{urllib.parse.quote(city)}")]


def _check_public_url(url):
    """Only public http(s) pages: the model must not reach localhost or the home network."""
    parts = urllib.parse.urlparse(url)
    if parts.scheme not in ("http", "https") or not parts.hostname:
        raise ValueError("只能打开 http/https 网址")
    for info in socket.getaddrinfo(parts.hostname, parts.port or (443 if parts.scheme == "https" else 80)):
        ip = ipaddress.ip_address(info[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            raise ValueError("不能打开本机或局域网地址")
