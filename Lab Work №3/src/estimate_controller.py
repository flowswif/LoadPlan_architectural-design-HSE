import json
import re
from html import escape
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

FORM = Path(__file__).with_name("client.html")
CODE = re.compile(r"[a-z][a-z0-9-]{0,39}")


class EstimateController(BaseHTTPRequestHandler):
    def __init__(self, *args, catalog, **kwargs):
        self.catalog = catalog
        super().__init__(*args, **kwargs)

    def do_GET(self):
        if urlsplit(self.path).path == "/":
            self.show_form(200)
        else:
            self.send_error(404)

    def do_POST(self):
        if urlsplit(self.path).path != "/estimates":
            self.send_error(404)
            return

        form = self.headers.get_content_type() == "application/x-www-form-urlencoded"
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 8192:
                raise ValueError("Недопустимый размер запроса")
            raw = self.rfile.read(size).decode("utf-8")
            if form:
                data = {key: values[0] for key, values in parse_qs(raw).items()}
            elif self.headers.get_content_type() == "application/json":
                data = json.loads(raw)
            else:
                self.reply(415, {"message": "Формат запроса не поддерживается"}, form)
                return
        except ValueError:
            self.reply(400, {"message": "Некорректное тело запроса"}, form)
            return

        status, result = self.create(data)
        self.reply(status, result, form)

    def create(self, data):
        if isinstance(data, dict):
            device_type = data.get("deviceType")
            condition = data.get("condition")
            if (
                isinstance(device_type, str) and CODE.fullmatch(device_type)
                and isinstance(condition, str) and CODE.fullmatch(condition)
            ):
                estimate = self.catalog.estimate(device_type, condition)
                if estimate is None:
                    return 404, {"message": "Для выбранного типа и состояния нет действующего правила"}
                return 201, {**estimate, "currency": "RUB"}
        return 400, {"message": "Укажите коды типа устройства и состояния"}

    def reply(self, status, result, form):
        if not form:
            self.send_content(status, json.dumps(result, ensure_ascii=False), "application/json")
            return

        if status == 201:
            rubles, kopecks = divmod(result["amountKopecks"], 100)
            amount = f"{rubles:,}".replace(",", " ")
            message = f"Предварительная цена — {amount},{kopecks:02d} ₽."
        else:
            message = result["message"]
        self.show_form(status, message)

    def show_form(self, status, message=""):
        html = FORM.read_text(encoding="utf-8").replace("{{result}}", escape(message))
        self.send_content(status, html, "text/html")

    def send_content(self, status, text, content_type):
        data = text.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", f"{content_type}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
